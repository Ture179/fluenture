package com.fluenture.api.auth;

import java.util.UUID;

/** The logged-in user, as the API exposes it. Never carries the password hash. */
public record Account(UUID id, String email) {}
