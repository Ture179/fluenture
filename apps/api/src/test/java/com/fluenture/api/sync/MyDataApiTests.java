package com.fluenture.api.sync;

import static org.assertj.core.api.Assertions.assertThat;

import com.fluenture.api.ApiTestClient;
import com.fluenture.api.TestcontainersConfiguration;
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
        properties = {"fluenture.rate-limit.register-per-address=1000", "fluenture.rate-limit.login-per-address=1000"})
class MyDataApiTests {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcClient jdbc;

    private static String oneEvent(UUID id) {
        return """
                {"events":[{"id":"%s","v":1,"deviceId":"device-1","lessonId":"en.x.1","language":"en",
                 "exerciseId":"en.x.1.ex-01","exerciseType":"multiple-choice","phase":"use",
                 "itemIds":["en.x"],"response":"for","correct":true,"nearMiss":false,
                 "answeredAt":1790000000000,"responseTimeMs":800}]}
                """.formatted(id);
    }

    private int eventsOf(String userId) {
        return jdbc.sql("SELECT count(*) FROM answer_events WHERE user_id = :id::uuid")
                .param("id", userId)
                .query(Integer.class)
                .single();
    }

    private static String userId(ApiTestClient client) throws Exception {
        return client.get("/api/me").body().replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
    }

    @Test
    void exportsTheAccountAndEveryAnswerAsADownload() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();
        UUID id = UUID.randomUUID();
        client.post("/api/sync/events", oneEvent(id));

        HttpResponse<String> export = client.get("/api/me/export");

        assertThat(export.statusCode()).isEqualTo(200);
        assertThat(export.headers().firstValue("Content-Disposition").orElseThrow())
                .contains("attachment", "fluenture-data.json");
        assertThat(export.body())
                .contains("\"email\":\"user-", "\"createdAt\"", id.toString())
                .doesNotContain("password");
    }

    @Test
    void keepsTheAccountWhenThePasswordIsWrong() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();

        HttpResponse<String> response = client.delete("/api/me", "{\"password\":\"not my password\"}");

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(client.get("/api/me").statusCode()).isEqualTo(200);
    }

    @Test
    void deletesTheAccountItsSessionsAndItsAnswers() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();
        client.post("/api/sync/events", oneEvent(UUID.randomUUID()));
        String userId = userId(client);
        assertThat(eventsOf(userId)).isEqualTo(1);

        HttpResponse<String> response = client.delete("/api/me", "{\"password\":\"correct horse battery\"}");

        assertThat(response.statusCode()).isEqualTo(204);
        assertThat(client.get("/api/me").statusCode()).isEqualTo(401);
        assertThat(eventsOf(userId)).isZero();
        Integer users = jdbc.sql("SELECT count(*) FROM users WHERE id = :id::uuid")
                .param("id", userId)
                .query(Integer.class)
                .single();
        assertThat(users).isZero();
    }

    @Test
    void requiresASession() throws Exception {
        assertThat(new ApiTestClient(port).get("/api/me/export").statusCode()).isEqualTo(401);
    }
}
