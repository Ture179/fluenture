-- Each account's answer events, as the app records them (ADR 0009, ADR 0011).

CREATE TABLE answer_events (
    -- Server order, the pull cursor.
    seq              bigserial   PRIMARY KEY,
    user_id          uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- Created by the app; retries of the same event are ignored.
    id               uuid        NOT NULL,
    v                smallint    NOT NULL,
    device_id        text        NOT NULL,
    lesson_id        text        NOT NULL,
    language         text        NOT NULL,
    exercise_id      text        NOT NULL,
    exercise_type    text        NOT NULL,
    phase            text        NOT NULL,
    item_ids         text[]      NOT NULL,
    response         text        NOT NULL,
    correct          boolean     NOT NULL,
    near_miss        boolean     NOT NULL,
    answered_at      bigint      NOT NULL,
    response_time_ms integer     NOT NULL,
    received_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, id)
);

CREATE INDEX answer_events_user_seq_idx ON answer_events (user_id, seq);
