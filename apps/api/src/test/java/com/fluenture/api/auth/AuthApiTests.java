package com.fluenture.api.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fluenture.api.TestcontainersConfiguration;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        // Every test calls from the same address; per-address limits are covered by RateLimiterTest.
        properties = {"fluenture.rate-limit.register-per-address=1000", "fluenture.rate-limit.login-per-address=1000"})
class AuthApiTests {

    private static final String PASSWORD = "correct horse battery";

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcClient jdbc;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<String> post(String path, String json, String cookie) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));
        if (cookie != null) request.header("Cookie", cookie);
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> me(String cookie) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/me"));
        if (cookie != null) request.header("Cookie", cookie);
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String credentials(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private static String uniqueEmail() {
        return "ana-" + UUID.randomUUID() + "@example.com";
    }

    /** "fluenture_session=abc" from the Set-Cookie header. */
    private static String sessionCookie(HttpResponse<String> response) {
        String header = response.headers().firstValue("Set-Cookie").orElseThrow();
        return header.substring(0, header.indexOf(';'));
    }

    @Test
    void registersLogsInAndStoresOnlyAnArgon2idHash() throws Exception {
        String email = uniqueEmail();
        HttpResponse<String> registered = post("/api/auth/register", credentials(email, PASSWORD), null);

        assertThat(registered.statusCode()).isEqualTo(201);
        assertThat(registered.body()).contains("\"email\":\"" + email + "\"").doesNotContain("password");
        String setCookie = registered.headers().firstValue("Set-Cookie").orElseThrow();
        assertThat(setCookie)
                .startsWith("fluenture_session=")
                .contains("HttpOnly", "Secure", "SameSite=Strict", "Path=/api");

        HttpResponse<String> me = me(sessionCookie(registered));
        assertThat(me.statusCode()).isEqualTo(200);
        assertThat(me.body()).contains(email);

        String hash = jdbc.sql("SELECT password_hash FROM users WHERE email = :email")
                .param("email", email)
                .query(String.class)
                .single();
        assertThat(hash).startsWith("$argon2id$").doesNotContain(PASSWORD);
    }

    @Test
    void storesOnlyTheHashOfTheSessionToken() throws Exception {
        String cookie = sessionCookie(post("/api/auth/register", credentials(uniqueEmail(), PASSWORD), null));
        String token = cookie.substring(cookie.indexOf('=') + 1);

        Integer plain = jdbc.sql("SELECT count(*) FROM sessions WHERE token_hash = convert_to(:token, 'UTF8')")
                .param("token", token)
                .query(Integer.class)
                .single();
        assertThat(plain).isZero();
    }

    @Test
    void normalizesTheEmailAndRejectsADuplicate() throws Exception {
        String email = uniqueEmail();
        post("/api/auth/register", credentials(email, PASSWORD), null);

        HttpResponse<String> again =
                post("/api/auth/register", credentials("  " + email.toUpperCase() + " ", PASSWORD), null);

        assertThat(again.statusCode()).isEqualTo(409);
        assertThat(again.body()).isEqualTo("{\"error\":\"email_taken\"}");
    }

    @Test
    void validatesEmailAndPasswordLength() throws Exception {
        HttpResponse<String> response = post("/api/auth/register", credentials("not-an-email", "short"), null);

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body())
                .contains("\"error\":\"invalid_input\"", "\"email\":\"invalid\"", "\"password\":\"length\"");
    }

    @Test
    void rejectsFormBodies() throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/login"))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString("email=a@b.com&password=1234567890"))
                .build();

        assertThat(http.send(request, HttpResponse.BodyHandlers.ofString()).statusCode())
                .isEqualTo(415);
    }

    @Test
    void givesTheSameErrorForAWrongPasswordAndAnUnknownEmail() throws Exception {
        String email = uniqueEmail();
        post("/api/auth/register", credentials(email, PASSWORD), null);

        HttpResponse<String> wrongPassword = post("/api/auth/login", credentials(email, "wrong password!"), null);
        HttpResponse<String> unknownEmail = post("/api/auth/login", credentials(uniqueEmail(), PASSWORD), null);

        for (HttpResponse<String> response : java.util.List.of(wrongPassword, unknownEmail)) {
            assertThat(response.statusCode()).isEqualTo(401);
            assertThat(response.body()).isEqualTo("{\"error\":\"invalid_credentials\"}");
            assertThat(response.headers().firstValue("Set-Cookie")).isEmpty();
        }
    }

    @Test
    void logsInWithTheRightPassword() throws Exception {
        String email = uniqueEmail();
        post("/api/auth/register", credentials(email, PASSWORD), null);

        HttpResponse<String> login = post("/api/auth/login", credentials(email.toUpperCase(), PASSWORD), null);

        assertThat(login.statusCode()).isEqualTo(200);
        assertThat(me(sessionCookie(login)).statusCode()).isEqualTo(200);
    }

    @Test
    void asksToWaitAfterTenFailedLogins() throws Exception {
        String email = uniqueEmail();
        post("/api/auth/register", credentials(email, PASSWORD), null);
        for (int i = 0; i < 10; i++) {
            assertThat(post("/api/auth/login", credentials(email, "wrong password!"), null)
                            .statusCode())
                    .isEqualTo(401);
        }

        HttpResponse<String> blocked = post("/api/auth/login", credentials(email, PASSWORD), null);

        assertThat(blocked.statusCode()).isEqualTo(429);
        assertThat(blocked.headers().firstValue("Retry-After")).isPresent();
        assertThat(blocked.body()).isEqualTo("{\"error\":\"too_many_requests\"}");
    }

    @Test
    void logoutEndsTheSession() throws Exception {
        String cookie = sessionCookie(post("/api/auth/register", credentials(uniqueEmail(), PASSWORD), null));

        HttpResponse<String> logout = post("/api/auth/logout", "", cookie);

        assertThat(logout.statusCode()).isEqualTo(204);
        assertThat(logout.headers().firstValue("Set-Cookie").orElseThrow()).contains("Max-Age=0");
        assertThat(me(cookie).statusCode()).isEqualTo(401);
    }

    @Test
    void protectsEndpointsWithoutAValidSession() throws Exception {
        assertThat(me(null).statusCode()).isEqualTo(401);
        HttpResponse<String> forged = me("fluenture_session=not-a-real-token");
        assertThat(forged.statusCode()).isEqualTo(401);
        assertThat(forged.body()).isEqualTo("{\"error\":\"unauthenticated\"}");
    }
}
