package com.fluenture.api.auth;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Limits for account endpoints (ADR 0011).
 *
 * @param registerPerAddress registrations per client address per window
 * @param loginPerAddress login attempts per client address per window
 * @param loginFailuresPerEmail failed logins per email per window
 * @param window length of every window
 */
@ConfigurationProperties("fluenture.rate-limit")
public record RateLimitProperties(
        @DefaultValue("10") int registerPerAddress,
        @DefaultValue("30") int loginPerAddress,
        @DefaultValue("10") int loginFailuresPerEmail,
        @DefaultValue("15m") Duration window) {}
