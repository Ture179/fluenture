package com.fluenture.api.sync;

import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AnswerEventRepository {

    /** An event with its server sequence number. */
    public record Stored(long seq, AnswerEvent event) {}

    private final JdbcClient jdbc;

    AnswerEventRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Inserts the event unless this user already sent it. Returns whether it was new. */
    public boolean insertIfNew(UUID userId, AnswerEvent event) {
        return jdbc.sql("""
                        INSERT INTO answer_events (user_id, id, v, device_id, lesson_id, language, exercise_id,
                            exercise_type, phase, item_ids, response, correct, near_miss, answered_at, response_time_ms)
                        VALUES (:userId, :id, :v, :deviceId, :lessonId, :language, :exerciseId,
                            :exerciseType, :phase, :itemIds, :response, :correct, :nearMiss, :answeredAt, :responseTimeMs)
                        ON CONFLICT (user_id, id) DO NOTHING
                        """)
                        .param("userId", userId)
                        .param("id", event.id())
                        .param("v", event.v())
                        .param("deviceId", event.deviceId())
                        .param("lessonId", event.lessonId())
                        .param("language", event.language())
                        .param("exerciseId", event.exerciseId())
                        .param("exerciseType", event.exerciseType())
                        .param("phase", event.phase())
                        .param("itemIds", event.itemIds().toArray(String[]::new))
                        .param("response", event.response())
                        .param("correct", event.correct())
                        .param("nearMiss", event.nearMiss())
                        .param("answeredAt", event.answeredAt())
                        .param("responseTimeMs", event.responseTimeMs())
                        .update()
                == 1;
    }

    public List<Stored> after(UUID userId, long seq, int limit) {
        return jdbc.sql("""
                        SELECT * FROM answer_events
                        WHERE user_id = :userId AND seq > :seq
                        ORDER BY seq
                        LIMIT :limit
                        """)
                .param("userId", userId)
                .param("seq", seq)
                .param("limit", limit)
                .query((rs, row) -> new Stored(rs.getLong("seq"), map(rs)))
                .list();
    }

    private static AnswerEvent map(ResultSet rs) throws SQLException {
        Array items = rs.getArray("item_ids");
        return new AnswerEvent(
                rs.getObject("id", UUID.class),
                rs.getInt("v"),
                rs.getString("device_id"),
                rs.getString("lesson_id"),
                rs.getString("language"),
                rs.getString("exercise_id"),
                rs.getString("exercise_type"),
                rs.getString("phase"),
                Arrays.asList((String[]) items.getArray()),
                rs.getString("response"),
                rs.getBoolean("correct"),
                rs.getBoolean("near_miss"),
                rs.getLong("answered_at"),
                rs.getInt("response_time_ms"));
    }
}
