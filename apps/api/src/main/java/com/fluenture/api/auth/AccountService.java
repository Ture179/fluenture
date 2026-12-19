package com.fluenture.api.auth;

import com.fluenture.api.web.RateLimiter;
import com.fluenture.api.web.TooManyRequestsException;
import java.util.Locale;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/** Registration and credential checks (ADR 0011). */
@Service
public class AccountService {

    /** Thrown for any wrong email or password, so callers cannot tell which one failed. */
    public static class InvalidCredentialsException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        InvalidCredentialsException() {
            super("Invalid credentials");
        }
    }

    public static class EmailTakenException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        EmailTakenException() {
            super("Email already registered");
        }
    }

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final RateLimiter limiter;
    private final RateLimitProperties limits;
    /** Checked when the email is unknown, so the answer takes as long as a real check. */
    private final String timingHash;

    AccountService(UserRepository users, PasswordEncoder encoder, RateLimiter limiter, RateLimitProperties limits) {
        this.users = users;
        this.encoder = encoder;
        this.limiter = limiter;
        this.limits = limits;
        this.timingHash = encoder.encode("timing-equalizer-not-a-password");
    }

    static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public Account register(String email, String password, String clientAddress) {
        limiter.hit("register-ip:" + clientAddress, limits.registerPerAddress(), limits.window())
                .ifPresent(wait -> {
                    throw new TooManyRequestsException(wait);
                });
        return users.insert(normalize(email), encoder.encode(password)).orElseThrow(EmailTakenException::new);
    }

    /** Checks the password of a logged-in account, with the same limit as failed logins. */
    public void confirmPassword(Account account, String password) {
        String key = "confirm-user:" + account.id();
        limiter.retryAfter(key, limits.loginFailuresPerEmail()).ifPresent(wait -> {
            throw new TooManyRequestsException(wait);
        });
        boolean matches = users.findById(account.id())
                .map(user -> encoder.matches(password, user.passwordHash()))
                .orElse(false);
        if (!matches) {
            limiter.record(key, limits.window());
            throw new InvalidCredentialsException();
        }
    }

    public void delete(Account account) {
        users.delete(account.id());
    }

    public Account logIn(String email, String password, String clientAddress) {
        String normalized = normalize(email);
        String emailKey = "login-email:" + normalized;
        limiter.hit("login-ip:" + clientAddress, limits.loginPerAddress(), limits.window())
                .or(() -> limiter.retryAfter(emailKey, limits.loginFailuresPerEmail()))
                .ifPresent(wait -> {
                    throw new TooManyRequestsException(wait);
                });

        Optional<UserRepository.StoredUser> user = users.findByEmail(normalized);
        boolean matches = encoder.matches(
                password, user.map(UserRepository.StoredUser::passwordHash).orElse(timingHash));
        if (user.isEmpty() || !matches) {
            limiter.record(emailKey, limits.window());
            throw new InvalidCredentialsException();
        }
        return user.get().account();
    }
}
