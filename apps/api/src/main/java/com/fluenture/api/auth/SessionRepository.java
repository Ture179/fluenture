package com.fluenture.api.auth;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class SessionRepository {

    /** A live session with its account. */
    public record ActiveSession(UUID sessionId, Account account, Instant lastUsedAt) {}

    private final JdbcClient jdbc;

    SessionRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    private static OffsetDateTime utc(Instant instant) {
        return instant.atOffset(ZoneOffset.UTC);
    }

    public void create(UUID userId, byte[] tokenHash, Instant now, Instant expiresAt) {
        jdbc.sql("""
                        INSERT INTO sessions (user_id, token_hash, created_at, last_used_at, expires_at)
                        VALUES (:userId, :hash, :now, :now, :expiresAt)
                        """)
                .param("userId", userId)
                .param("hash", tokenHash)
                .param("now", utc(now))
                .param("expiresAt", utc(expiresAt))
                .update();
    }

    public Optional<ActiveSession> findActive(byte[] tokenHash, Instant now) {
        return jdbc.sql("""
                        SELECT s.id, u.id AS user_id, u.email, s.last_used_at
                        FROM sessions s JOIN users u ON u.id = s.user_id
                        WHERE s.token_hash = :hash AND s.expires_at > :now
                        """)
                .param("hash", tokenHash)
                .param("now", utc(now))
                .query((rs, row) -> new ActiveSession(
                        rs.getObject("id", UUID.class),
                        new Account(rs.getObject("user_id", UUID.class), rs.getString("email")),
                        rs.getObject("last_used_at", OffsetDateTime.class).toInstant()))
                .optional();
    }

    /** Slides the expiry forward on use. */
    public void touch(UUID sessionId, Instant now, Instant expiresAt) {
        jdbc.sql("UPDATE sessions SET last_used_at = :now, expires_at = :expiresAt WHERE id = :id")
                .param("now", utc(now))
                .param("expiresAt", utc(expiresAt))
                .param("id", sessionId)
                .update();
    }

    public void delete(byte[] tokenHash) {
        jdbc.sql("DELETE FROM sessions WHERE token_hash = :hash")
                .param("hash", tokenHash)
                .update();
    }

    public void deleteAllFor(UUID userId) {
        jdbc.sql("DELETE FROM sessions WHERE user_id = :userId")
                .param("userId", userId)
                .update();
    }
}
