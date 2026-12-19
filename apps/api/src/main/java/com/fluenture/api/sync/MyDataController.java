package com.fluenture.api.sync;

import com.fluenture.api.auth.Account;
import com.fluenture.api.auth.AccountService;
import com.fluenture.api.auth.SessionService;
import com.fluenture.api.auth.UserRepository;
import com.fluenture.api.web.ApiError;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Privacy (spec section 12): download everything, or delete everything. */
@RestController
class MyDataController {

    record Export(ExportedAccount account, List<AnswerEvent> events) {}

    record ExportedAccount(String id, String email, Instant createdAt) {}

    record DeleteRequest(
            @NotBlank(message = "required") @Size(max = 128, message = "length")
            String password) {}

    private static final int PAGE = 1000;

    private final AnswerEventRepository events;
    private final UserRepository users;
    private final AccountService accounts;
    private final SessionService sessions;

    MyDataController(
            AnswerEventRepository events, UserRepository users, AccountService accounts, SessionService sessions) {
        this.events = events;
        this.users = users;
        this.accounts = accounts;
        this.sessions = sessions;
    }

    @GetMapping("/api/me/export")
    ResponseEntity<Export> export(@AuthenticationPrincipal Account account) {
        List<AnswerEvent> all = new ArrayList<>();
        long cursor = 0;
        for (List<AnswerEventRepository.Stored> page = events.after(account.id(), cursor, PAGE);
                !page.isEmpty();
                page = events.after(account.id(), cursor, PAGE)) {
            page.forEach(row -> all.add(row.event()));
            cursor = page.getLast().seq();
        }
        Export body = new Export(
                new ExportedAccount(account.id().toString(), account.email(), users.createdAt(account.id())), all);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename("fluenture-data.json")
                                .build()
                                .toString())
                .body(body);
    }

    @DeleteMapping(path = "/api/me", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    ResponseEntity<Void> delete(@AuthenticationPrincipal Account account, @Valid @RequestBody DeleteRequest request) {
        accounts.confirmPassword(account, request.password());
        accounts.delete(account);
        return ResponseEntity.noContent()
                .header(
                        HttpHeaders.SET_COOKIE,
                        sessions.end(java.util.Optional.empty()).toString())
                .build();
    }

    @ExceptionHandler(AccountService.InvalidCredentialsException.class)
    ResponseEntity<ApiError> wrongPassword() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiError.of("invalid_credentials"));
    }
}
