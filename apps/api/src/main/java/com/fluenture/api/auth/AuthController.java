package com.fluenture.api.auth;

import com.fluenture.api.web.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Arrays;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AuthController {

    /** Email and password, validated before anything else (spec section 12). */
    record Credentials(
            @NotBlank(message = "required") @Email(message = "invalid") @Size(max = 254, message = "length")
            String email,

            @NotBlank(message = "required") @Size(min = 10, max = 128, message = "length")
            String password) {
        /** Surrounding spaces (a common paste mistake) are not part of the email. */
        Credentials {
            email = email == null ? null : email.strip();
        }
    }

    private final AccountService accounts;
    private final SessionService sessions;

    AuthController(AccountService accounts, SessionService sessions) {
        this.accounts = accounts;
        this.sessions = sessions;
    }

    /** Sets the XSRF-TOKEN cookie, so the app can send its first POST (ADR 0011). */
    @GetMapping("/api/auth/csrf")
    ResponseEntity<Void> csrf(CsrfToken token) {
        token.getToken();
        return ResponseEntity.noContent().build();
    }

    @PostMapping(path = "/api/auth/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Account> register(@Valid @RequestBody Credentials credentials, HttpServletRequest request) {
        Account account = accounts.register(credentials.email(), credentials.password(), request.getRemoteAddr());
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, sessions.start(account.id()).toString())
                .body(account);
    }

    @PostMapping(path = "/api/auth/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Account> logIn(@Valid @RequestBody Credentials credentials, HttpServletRequest request) {
        Account account = accounts.logIn(credentials.email(), credentials.password(), request.getRemoteAddr());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, sessions.start(account.id()).toString())
                .body(account);
    }

    @PostMapping("/api/auth/logout")
    ResponseEntity<Void> logOut(HttpServletRequest request) {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, sessions.end(tokenOf(request)).toString())
                .build();
    }

    @GetMapping("/api/me")
    Account me(@AuthenticationPrincipal Account account) {
        return account;
    }

    @ExceptionHandler(AccountService.InvalidCredentialsException.class)
    ResponseEntity<ApiError> invalidCredentials() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiError.of("invalid_credentials"));
    }

    @ExceptionHandler(AccountService.EmailTakenException.class)
    ResponseEntity<ApiError> emailTaken() {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ApiError.of("email_taken"));
    }

    static Optional<String> tokenOf(HttpServletRequest request) {
        return Optional.ofNullable(request.getCookies()).stream()
                .flatMap(Arrays::stream)
                .filter(cookie -> SessionService.COOKIE.equals(cookie.getName()))
                .map(jakarta.servlet.http.Cookie::getValue)
                .filter(value -> !value.isBlank())
                .findFirst();
    }
}
