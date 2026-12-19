package com.fluenture.api.sync;

import java.util.List;
import java.util.UUID;

/** One answer, in the app's event shape version 1 (ADR 0009). */
public record AnswerEvent(
        UUID id,
        Integer v,
        String deviceId,
        String lessonId,
        String language,
        String exerciseId,
        String exerciseType,
        String phase,
        List<String> itemIds,
        String response,
        Boolean correct,
        Boolean nearMiss,
        Long answeredAt,
        Integer responseTimeMs) {}
