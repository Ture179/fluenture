package com.fluenture.api.sync;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AnswerEventValidatorTest {

    private static final Instant NOW = Instant.parse("2026-12-19T12:00:00Z");
    private final AnswerEventValidator validator = new AnswerEventValidator(Clock.fixed(NOW, ZoneOffset.UTC));

    private static AnswerEvent valid() {
        return new AnswerEvent(
                UUID.randomUUID(),
                1,
                "3f6c-device",
                "en.verb-tenses.for-since.1",
                "en",
                "en.verb-tenses.for-since.1.ex-01",
                "fill-blank",
                "produce",
                List.of("en.verb-tenses.for"),
                "",
                false,
                true,
                NOW.toEpochMilli(),
                4_000);
    }

    @Test
    void acceptsARealAnswerEvenWithAnEmptyResponse() {
        assertThat(validator.isValid(valid())).isTrue();
    }

    @Test
    void rejectsUnknownVersionsPhasesAndLanguages() {
        AnswerEvent e = valid();
        assertThat(validator.isValid(new AnswerEvent(
                        e.id(),
                        2,
                        e.deviceId(),
                        e.lessonId(),
                        e.language(),
                        e.exerciseId(),
                        e.exerciseType(),
                        e.phase(),
                        e.itemIds(),
                        e.response(),
                        e.correct(),
                        e.nearMiss(),
                        e.answeredAt(),
                        e.responseTimeMs())))
                .isFalse();
        assertThat(validator.isValid(new AnswerEvent(
                        e.id(),
                        1,
                        e.deviceId(),
                        e.lessonId(),
                        "English",
                        e.exerciseId(),
                        e.exerciseType(),
                        e.phase(),
                        e.itemIds(),
                        e.response(),
                        e.correct(),
                        e.nearMiss(),
                        e.answeredAt(),
                        e.responseTimeMs())))
                .isFalse();
    }

    @Test
    void rejectsAnswersFromTheFutureAndTooManyItems() {
        AnswerEvent e = valid();
        long nextWeek = NOW.plusSeconds(7 * 86_400).toEpochMilli();
        assertThat(validator.isValid(new AnswerEvent(
                        e.id(),
                        1,
                        e.deviceId(),
                        e.lessonId(),
                        e.language(),
                        e.exerciseId(),
                        e.exerciseType(),
                        e.phase(),
                        e.itemIds(),
                        e.response(),
                        e.correct(),
                        e.nearMiss(),
                        nextWeek,
                        e.responseTimeMs())))
                .isFalse();
        assertThat(validator.isValid(new AnswerEvent(
                        e.id(),
                        1,
                        e.deviceId(),
                        e.lessonId(),
                        e.language(),
                        e.exerciseId(),
                        e.exerciseType(),
                        e.phase(),
                        Collections.nCopies(21, "en.x"),
                        e.response(),
                        e.correct(),
                        e.nearMiss(),
                        e.answeredAt(),
                        e.responseTimeMs())))
                .isFalse();
    }

    @Test
    void rejectsMissingFields() {
        AnswerEvent e = valid();
        assertThat(validator.isValid(new AnswerEvent(
                        e.id(),
                        1,
                        e.deviceId(),
                        e.lessonId(),
                        e.language(),
                        e.exerciseId(),
                        e.exerciseType(),
                        e.phase(),
                        e.itemIds(),
                        null,
                        e.correct(),
                        e.nearMiss(),
                        e.answeredAt(),
                        e.responseTimeMs())))
                .isFalse();
        assertThat(validator.isValid(null)).isFalse();
    }
}
