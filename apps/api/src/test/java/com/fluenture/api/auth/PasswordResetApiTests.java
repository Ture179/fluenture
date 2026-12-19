package com.fluenture.api.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fluenture.api.ApiTestClient;
import com.fluenture.api.TestcontainersConfiguration;
import com.fluenture.api.email.EmailSender;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

@Import({TestcontainersConfiguration.class, PasswordResetApiTests.Mailbox.class})
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
            "fluenture.email.provider=test",
            "fluenture.app-url=https://app.example",
            "fluenture.rate-limit.register-per-address=1000",
            "fluenture.rate-limit.login-per-address=1000"
        })
class PasswordResetApiTests {

    record Sent(String to, String subject, String body) {}

    @TestConfiguration(proxyBeanMethods = false)
    static class Mailbox {
        static final List<Sent> SENT = new CopyOnWriteArrayList<>();

        @Bean
        EmailSender recordingEmailSender() {
            return (to, subject, body) -> SENT.add(new Sent(to, subject, body));
        }
    }

    private static final Pattern LINK =
            Pattern.compile("https://app\\.example/reset-password\\?token=([A-Za-z0-9_-]+)");

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcClient jdbc;

    private String register(ApiTestClient client) throws Exception {
        String email = "reset-" + UUID.randomUUID() + "@example.com";
        HttpResponse<String> response = client.post(
                "/api/auth/register", "{\"email\":\"" + email + "\",\"password\":\"correct horse battery\"}");
        assertThat(response.statusCode()).isEqualTo(201);
        return email;
    }

    private static String tokenSentTo(String email) {
        Sent sent = Mailbox.SENT.stream()
                .filter(mail -> mail.to().equals(email))
                .reduce((first, second) -> second)
                .orElseThrow();
        Matcher matcher = LINK.matcher(sent.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private static String confirm(String token, String password) {
        return "{\"token\":\"" + token + "\",\"password\":\"" + password + "\"}";
    }

    private static String login(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    @Test
    void answersTheSameForUnknownEmailsAndSendsNothing() throws Exception {
        int before = Mailbox.SENT.size();

        HttpResponse<String> response = new ApiTestClient(port)
                .post("/api/auth/password-reset", "{\"email\":\"nobody-" + UUID.randomUUID() + "@example.com\"}");

        assertThat(response.statusCode()).isEqualTo(204);
        assertThat(Mailbox.SENT).hasSize(before);
    }

    @Test
    void resetsThePasswordOnceAndEndsOldSessions() throws Exception {
        ApiTestClient oldDevice = new ApiTestClient(port);
        String email = register(oldDevice);
        ApiTestClient anyone = new ApiTestClient(port);

        assertThat(anyone.post("/api/auth/password-reset", "{\"email\":\"" + email.toUpperCase() + "\"}")
                        .statusCode())
                .isEqualTo(204);
        String token = tokenSentTo(email);

        HttpResponse<String> confirmed =
                anyone.post("/api/auth/password-reset/confirm", confirm(token, "a brand new passphrase"));
        assertThat(confirmed.statusCode()).isEqualTo(200);
        assertThat(confirmed.headers().allValues("Set-Cookie")).anyMatch(c -> c.startsWith("fluenture_session="));

        // The link works once, old sessions are gone, and only the new password logs in.
        assertThat(anyone.post("/api/auth/password-reset/confirm", confirm(token, "another passphrase!"))
                        .statusCode())
                .isEqualTo(410);
        assertThat(oldDevice.get("/api/me").statusCode()).isEqualTo(401);
        assertThat(anyone.post("/api/auth/login", login(email, "correct horse battery"))
                        .statusCode())
                .isEqualTo(401);
        assertThat(anyone.post("/api/auth/login", login(email, "a brand new passphrase"))
                        .statusCode())
                .isEqualTo(200);
    }

    @Test
    void rejectsExpiredLinksAndStoresOnlyTheTokenHash() throws Exception {
        ApiTestClient client = new ApiTestClient(port);
        String email = register(client);
        client.post("/api/auth/password-reset", "{\"email\":\"" + email + "\"}");
        String token = tokenSentTo(email);

        Integer plain = jdbc.sql("SELECT count(*) FROM password_resets WHERE token_hash = convert_to(:t, 'UTF8')")
                .param("t", token)
                .query(Integer.class)
                .single();
        assertThat(plain).isZero();

        jdbc.sql("UPDATE password_resets SET expires_at = now() - interval '1 minute'")
                .update();
        HttpResponse<String> response =
                client.post("/api/auth/password-reset/confirm", confirm(token, "a brand new passphrase"));

        assertThat(response.statusCode()).isEqualTo(410);
        assertThat(response.body()).isEqualTo("{\"error\":\"invalid_link\"}");
    }

    @Test
    void limitsRequestsPerEmail() throws Exception {
        ApiTestClient client = new ApiTestClient(port);
        String email = register(client);
        for (int i = 0; i < 3; i++) {
            client.post("/api/auth/password-reset", "{\"email\":\"" + email + "\"}");
        }

        assertThat(client.post("/api/auth/password-reset", "{\"email\":\"" + email + "\"}")
                        .statusCode())
                .isEqualTo(429);
    }

    @Test
    void validatesTheNewPassword() throws Exception {
        HttpResponse<String> response =
                new ApiTestClient(port).post("/api/auth/password-reset/confirm", confirm("whatever", "short"));

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("\"password\":\"length\"");
    }
}
