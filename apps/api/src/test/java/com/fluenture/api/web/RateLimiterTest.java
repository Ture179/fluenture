package com.fluenture.api.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class RateLimiterTest {

    /** A clock the test moves by hand. */
    static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final MutableClock clock = new MutableClock();
    private final RateLimiter limiter = new RateLimiter(clock);
    private final Duration window = Duration.ofMinutes(15);

    @Test
    void allowsUpToTheLimitThenAsksToWaitUntilTheWindowEnds() {
        for (int i = 0; i < 3; i++) {
            assertThat(limiter.hit("k", 3, window)).isEmpty();
        }
        clock.advance(Duration.ofMinutes(5));
        assertThat(limiter.hit("k", 3, window)).contains(Duration.ofMinutes(10));
    }

    @Test
    void startsAgainAfterTheWindow() {
        for (int i = 0; i < 3; i++) limiter.hit("k", 3, window);
        clock.advance(window);
        assertThat(limiter.hit("k", 3, window)).isEmpty();
    }

    @Test
    void keepsKeysApart() {
        for (int i = 0; i < 3; i++) limiter.hit("a", 3, window);
        assertThat(limiter.retryAfter("a", 3)).isPresent();
        assertThat(limiter.retryAfter("b", 3)).isEmpty();
    }
}
