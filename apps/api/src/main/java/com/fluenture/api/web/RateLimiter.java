package com.fluenture.api.web;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * Fixed-window counters in memory, enough for one API instance (ADR 0011). Keys combine an
 * action and a client, like {@code login-ip:203.0.113.7}.
 */
@Component
public class RateLimiter {

    /** Purge expired windows when the map grows past this size. */
    private static final int PURGE_ABOVE = 10_000;

    private record Window(Instant end, int count) {}

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final Clock clock;

    public RateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** How long to wait when the key already reached its limit; empty when it may go on. */
    public Optional<Duration> retryAfter(String key, int limit) {
        Instant now = clock.instant();
        Window window = windows.get(key);
        if (window == null || !window.end().isAfter(now) || window.count() < limit) {
            return Optional.empty();
        }
        return Optional.of(Duration.between(now, window.end()));
    }

    /** Counts one more attempt for the key. */
    public void record(String key, Duration length) {
        Instant now = clock.instant();
        windows.compute(
                key,
                (k, window) -> window == null || !window.end().isAfter(now)
                        ? new Window(now.plus(length), 1)
                        : new Window(window.end(), window.count() + 1));
        if (windows.size() > PURGE_ABOVE) {
            windows.values().removeIf(window -> !window.end().isAfter(now));
        }
    }

    /** Counts the attempt, or returns how long to wait when the limit is reached. */
    public Optional<Duration> hit(String key, int limit, Duration length) {
        Optional<Duration> wait = retryAfter(key, limit);
        if (wait.isEmpty()) record(key, length);
        return wait;
    }
}
