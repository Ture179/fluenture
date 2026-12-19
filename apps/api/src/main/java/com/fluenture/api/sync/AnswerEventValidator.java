package com.fluenture.api.sync;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Checks each event on its own, so one bad event never blocks the rest of a device's outbox.
 * Limits are generous for real answers and tight enough to keep junk out.
 */
@Component
public class AnswerEventValidator {

    private static final Pattern ID = Pattern.compile("[a-z0-9][a-z0-9._-]{0,199}");
    private static final Pattern LANGUAGE = Pattern.compile("[a-z]{2,3}");
    private static final Pattern EXERCISE_TYPE = Pattern.compile("[a-z][a-z-]{0,39}");
    private static final Pattern DEVICE = Pattern.compile("[A-Za-z0-9-]{1,64}");
    private static final Set<String> PHASES = Set.of("recognize", "use", "produce");
    private static final int MAX_ITEMS = 20;
    private static final int MAX_RESPONSE = 500;
    private static final int MAX_RESPONSE_TIME_MS = 3_600_000;
    /** Nothing was answered before the app existed, nor much after the server's now. */
    private static final Instant EARLIEST = Instant.parse("2026-01-01T00:00:00Z");

    private static final Duration CLOCK_SKEW = Duration.ofDays(1);

    private final Clock clock;

    AnswerEventValidator(Clock clock) {
        this.clock = clock;
    }

    public boolean isValid(AnswerEvent event) {
        return event != null
                && event.id() != null
                && Integer.valueOf(1).equals(event.v())
                && matches(DEVICE, event.deviceId())
                && matches(ID, event.lessonId())
                && matches(LANGUAGE, event.language())
                && matches(ID, event.exerciseId())
                && matches(EXERCISE_TYPE, event.exerciseType())
                && event.phase() != null
                && PHASES.contains(event.phase())
                && validItems(event.itemIds())
                && event.response() != null
                && event.response().length() <= MAX_RESPONSE
                && event.correct() != null
                && event.nearMiss() != null
                && validTime(event.answeredAt())
                && event.responseTimeMs() != null
                && event.responseTimeMs() >= 0
                && event.responseTimeMs() <= MAX_RESPONSE_TIME_MS;
    }

    private static boolean matches(Pattern pattern, String value) {
        return value != null && pattern.matcher(value).matches();
    }

    private static boolean validItems(List<String> items) {
        return items != null
                && !items.isEmpty()
                && items.size() <= MAX_ITEMS
                && items.stream().allMatch(item -> matches(ID, item));
    }

    private boolean validTime(Long answeredAt) {
        if (answeredAt == null) return false;
        Instant at = Instant.ofEpochMilli(answeredAt);
        return !at.isBefore(EARLIEST) && !at.isAfter(clock.instant().plus(CLOCK_SKEW));
    }
}
