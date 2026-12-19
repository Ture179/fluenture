package com.fluenture.api.auth;

import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {

    /** A user row with its password hash, only for checking credentials. */
    public record StoredUser(UUID id, String email, String passwordHash) {
        Account account() {
            return new Account(id, email);
        }
    }

    private final JdbcClient jdbc;

    UserRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<StoredUser> findByEmail(String email) {
        return jdbc.sql("SELECT id, email, password_hash FROM users WHERE email = :email")
                .param("email", email)
                .query(StoredUser.class)
                .optional();
    }

    /** Inserts a user, or returns empty when the email is already registered. */
    public Optional<Account> insert(String email, String passwordHash) {
        try {
            return Optional.of(
                    jdbc.sql("INSERT INTO users (email, password_hash) VALUES (:email, :hash) RETURNING id, email")
                            .param("email", email)
                            .param("hash", passwordHash)
                            .query(Account.class)
                            .single());
        } catch (DuplicateKeyException e) {
            return Optional.empty();
        }
    }
}
