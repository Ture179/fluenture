package com.fluenture.api.auth;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class PasswordResetRepository {

    private final JdbcClient jdbc;

    PasswordResetRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void create(UUID userId, byte[] tokenHash, Instant now, Instant expiresAt) {
        jdbc.sql("""
                        INSERT INTO password_resets (user_id, token_hash, created_at, expires_at)
                        VALUES (:userId, :hash, :now, :expiresAt)
                        """)
                .param("userId", userId)
                .param("hash", tokenHash)
                .param("now", now.atOffset(ZoneOffset.UTC))
                .param("expiresAt", expiresAt.atOffset(ZoneOffset.UTC))
                .update();
    }

    /** Marks a valid link as used and returns its user, in one statement so it works once. */
    public Optional<UUID> consume(byte[] tokenHash, Instant now) {
        return jdbc.sql("""
                        UPDATE password_resets SET used_at = :now
                        WHERE token_hash = :hash AND used_at IS NULL AND expires_at > :now
                        RETURNING user_id
                        """)
                .param("hash", tokenHash)
                .param("now", now.atOffset(ZoneOffset.UTC))
                .query(UUID.class)
                .optional();
    }

    /** Other open links stop working once the password changed. */
    public void invalidateAllFor(UUID userId, Instant now) {
        jdbc.sql("UPDATE password_resets SET used_at = :now WHERE user_id = :userId AND used_at IS NULL")
                .param("userId", userId)
                .param("now", now.atOffset(ZoneOffset.UTC))
                .update();
    }
}
