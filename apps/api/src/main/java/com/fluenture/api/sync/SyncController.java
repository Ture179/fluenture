package com.fluenture.api.sync;

import com.fluenture.api.auth.Account;
import com.fluenture.api.web.ApiError;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Push and pull of answer events (ADR 0011). Every call only sees the caller's events. */
@RestController
class SyncController {

    static final int MAX_PUSH = 500;
    static final int MAX_PULL = 500;

    record PushRequest(List<AnswerEvent> events) {}

    /**
     * @param accepted events stored now or before (retries); the app can drop them from its outbox
     * @param rejected ids of invalid events, so the app stops resending them
     */
    record PushResponse(List<UUID> accepted, List<UUID> rejected) {}

    record PulledEvent(long seq, AnswerEvent event) {}

    record PullResponse(List<PulledEvent> events, long cursor, boolean more) {}

    private final AnswerEventRepository events;
    private final AnswerEventValidator validator;

    SyncController(AnswerEventRepository events, AnswerEventValidator validator) {
        this.events = events;
        this.validator = validator;
    }

    @PostMapping(path = "/api/sync/events", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    ResponseEntity<?> push(@AuthenticationPrincipal Account account, @RequestBody PushRequest request) {
        if (request.events() == null || request.events().size() > MAX_PUSH) {
            return ResponseEntity.badRequest().body(ApiError.of("invalid_input"));
        }
        List<UUID> accepted = new ArrayList<>();
        List<UUID> rejected = new ArrayList<>();
        for (AnswerEvent event : request.events()) {
            if (validator.isValid(event)) {
                events.insertIfNew(account.id(), event);
                accepted.add(event.id());
            } else if (event != null && event.id() != null) {
                rejected.add(event.id());
            }
        }
        return ResponseEntity.ok(new PushResponse(accepted, rejected));
    }

    @GetMapping("/api/sync/events")
    PullResponse pull(
            @AuthenticationPrincipal Account account,
            @RequestParam(defaultValue = "0") long after,
            @RequestParam(defaultValue = "500") int limit) {
        int size = Math.clamp(limit, 1, MAX_PULL);
        // One extra row tells whether there is more after this page.
        List<AnswerEventRepository.Stored> rows = events.after(account.id(), Math.max(0, after), size + 1);
        boolean more = rows.size() > size;
        List<PulledEvent> page = rows.stream()
                .limit(size)
                .map(row -> new PulledEvent(row.seq(), row.event()))
                .toList();
        long cursor = page.isEmpty() ? Math.max(0, after) : page.getLast().seq();
        return new PullResponse(page, cursor, more);
    }
}
