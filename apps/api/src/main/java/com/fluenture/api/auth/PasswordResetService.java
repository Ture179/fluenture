package com.fluenture.api.auth;

import com.fluenture.api.email.EmailSender;
import com.fluenture.api.web.RateLimiter;
import com.fluenture.api.web.TooManyRequestsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** "Olvidé mi contraseña": single-use links by email, valid for 30 minutes (story #77). */
@Service
public class PasswordResetService {

    static final Duration LINK_LIFETIME = Duration.ofMinutes(30);
    private static final int REQUESTS_PER_EMAIL = 3;

    public static class InvalidLinkException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        InvalidLinkException() {
            super("Invalid or expired reset link");
        }
    }

    private final UserRepository users;
    private final PasswordResetRepository resets;
    private final SessionService sessions;
    private final PasswordEncoder encoder;
    private final EmailSender email;
    private final RateLimiter limiter;
    private final RateLimitProperties limits;
    private final Clock clock;
    private final String appUrl;

    PasswordResetService(
            UserRepository users,
            PasswordResetRepository resets,
            SessionService sessions,
            PasswordEncoder encoder,
            EmailSender email,
            RateLimiter limiter,
            RateLimitProperties limits,
            Clock clock,
            @Value("${fluenture.app-url:http://localhost:5173}") String appUrl) {
        this.users = users;
        this.resets = resets;
        this.sessions = sessions;
        this.encoder = encoder;
        this.email = email;
        this.limiter = limiter;
        this.limits = limits;
        this.clock = clock;
        this.appUrl = appUrl;
    }

    /** Sends a link when the account exists. Callers answer the same either way. */
    public void request(String rawEmail, String clientAddress) {
        String normalized = AccountService.normalize(rawEmail);
        limiter.hit("reset-ip:" + clientAddress, limits.registerPerAddress(), limits.window())
                .or(() -> limiter.hit("reset-email:" + normalized, REQUESTS_PER_EMAIL, limits.window()))
                .ifPresent(wait -> {
                    throw new TooManyRequestsException(wait);
                });

        users.findByEmail(normalized).ifPresent(user -> {
            String token = sessions.newToken();
            Instant now = clock.instant();
            resets.create(user.id(), SessionService.hash(token), now, now.plus(LINK_LIFETIME));
            email.send(user.email(), "Elegí una contraseña nueva para Fluenture", """
                    Hola,

                    Pediste elegir una contraseña nueva. Abrí este link en los próximos 30 minutos:

                    %s/reset-password?token=%s

                    Si no lo pediste vos, ignorá este mail: tu contraseña no cambia.
                    """.formatted(appUrl, token));
        });
    }

    /** Sets the new password, ends every session and returns the account to log it in. */
    @Transactional
    public Account confirm(String token, String newPassword) {
        Instant now = clock.instant();
        UUID userId = resets.consume(SessionService.hash(token), now).orElseThrow(InvalidLinkException::new);
        users.updatePassword(userId, encoder.encode(newPassword));
        resets.invalidateAllFor(userId, now);
        sessions.endAll(userId);
        Optional<UserRepository.StoredUser> user = users.findById(userId);
        return user.map(UserRepository.StoredUser::account).orElseThrow(InvalidLinkException::new);
    }
}
