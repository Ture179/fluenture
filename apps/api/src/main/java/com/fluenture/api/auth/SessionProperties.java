package com.fluenture.api.auth;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Session cookie settings (ADR 0011).
 *
 * @param secureCookie only send the cookie over HTTPS; browsers treat localhost as secure
 * @param timeToLive how long a session lives without use; it slides with every use
 */
@ConfigurationProperties("fluenture.session")
public record SessionProperties(
        @DefaultValue("true") boolean secureCookie,
        @DefaultValue("90d") Duration timeToLive) {}
