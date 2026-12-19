package com.fluenture.api.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

/** Server-side sessions behind an opaque cookie token (ADR 0011). */
@Service
public class SessionService {

    public static final String COOKIE = "fluenture_session";
    private static final int TOKEN_BYTES = 32;
    /** Avoids a database write on every request: the expiry slides at most once an hour. */
    private static final Duration TOUCH_EVERY = Duration.ofHours(1);

    private final SessionRepository sessions;
    private final SessionProperties properties;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    SessionService(SessionRepository sessions, SessionProperties properties, Clock clock) {
        this.sessions = sessions;
        this.properties = properties;
        this.clock = clock;
    }

    /** Starts a session and returns the cookie that carries its token. */
    public ResponseCookie start(UUID userId) {
        String token = newToken();
        Instant now = clock.instant();
        sessions.create(userId, hash(token), now, now.plus(properties.timeToLive()));
        return cookie(token, properties.timeToLive());
    }

    public Optional<Account> authenticate(String token) {
        Instant now = clock.instant();
        return sessions.findActive(hash(token), now).map(session -> {
            if (session.lastUsedAt().plus(TOUCH_EVERY).isBefore(now)) {
                sessions.touch(session.sessionId(), now, now.plus(properties.timeToLive()));
            }
            return session.account();
        });
    }

    /** Ends the session of this token, if any, and returns a cookie that clears it. */
    public ResponseCookie end(Optional<String> token) {
        token.ifPresent(value -> sessions.delete(hash(value)));
        return cookie("", Duration.ZERO);
    }

    public void endAll(UUID userId) {
        sessions.deleteAllFor(userId);
    }

    private ResponseCookie cookie(String value, Duration maxAge) {
        return ResponseCookie.from(COOKIE, value)
                .httpOnly(true)
                .secure(properties.secureCookie())
                .sameSite("Strict")
                .path("/api")
                .maxAge(maxAge)
                .build();
    }

    /** A new random token, URL-safe: used for sessions and reset links. */
    String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static byte[] hash(String token) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }
}
