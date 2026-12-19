package com.fluenture.api.sync;

import static org.assertj.core.api.Assertions.assertThat;

import com.fluenture.api.ApiTestClient;
import com.fluenture.api.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import java.util.Collections;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"fluenture.rate-limit.register-per-address=1000", "fluenture.rate-limit.login-per-address=1000"})
class SyncApiTests {

    @LocalServerPort
    private int port;

    private static final long ANSWERED_AT = 1_790_000_000_000L; // 2026-09

    private static String event(UUID id, String phase) {
        return """
                {"id":"%s","v":1,"deviceId":"device-1","lessonId":"en.verb-tenses.for-since.1","language":"en",
                 "exerciseId":"en.verb-tenses.for-since.1.ex-01","exerciseType":"multiple-choice","phase":"%s",
                 "itemIds":["en.verb-tenses.for"],"response":"since","correct":false,"nearMiss":false,
                 "answeredAt":%d,"responseTimeMs":1200}
                """.formatted(id, phase, ANSWERED_AT);
    }

    private static String batch(String... events) {
        return "{\"events\":[" + String.join(",", events) + "]}";
    }

    @Test
    void pushedEventsComeBackInOrderWithACursor() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();

        HttpResponse<String> pushed =
                client.post("/api/sync/events", batch(event(first, "recognize"), event(second, "use")));
        assertThat(pushed.statusCode()).isEqualTo(200);
        assertThat(pushed.body()).contains(first.toString(), second.toString()).contains("\"rejected\":[]");

        HttpResponse<String> pulled = client.get("/api/sync/events?after=0");
        assertThat(pulled.statusCode()).isEqualTo(200);
        assertThat(pulled.body())
                .contains("\"more\":false")
                .contains("\"response\":\"since\"", "\"itemIds\":[\"en.verb-tenses.for\"]");
        assertThat(pulled.body().indexOf(first.toString()))
                .isLessThan(pulled.body().indexOf(second.toString()));
    }

    @Test
    void retriesNeverDuplicateAnEvent() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();
        String one = event(UUID.randomUUID(), "use");

        client.post("/api/sync/events", batch(one));
        HttpResponse<String> retry = client.post("/api/sync/events", batch(one));

        assertThat(retry.statusCode()).isEqualTo(200);
        String pulled = client.get("/api/sync/events").body();
        assertThat(pulled.split("\"seq\"", -1)).hasSize(2);
    }

    @Test
    void rejectsOnlyTheInvalidEventsOfABatch() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();
        UUID good = UUID.randomUUID();
        UUID bad = UUID.randomUUID();

        HttpResponse<String> response =
                client.post("/api/sync/events", batch(event(good, "use"), event(bad, "not-a-phase")));

        assertThat(response.body()).isEqualTo("{\"accepted\":[\"" + good + "\"],\"rejected\":[\"" + bad + "\"]}");
    }

    @Test
    void keepsEachAccountsEventsApart() throws Exception {
        ApiTestClient ana = new ApiTestClient(port).registerNewAccount();
        ApiTestClient ben = new ApiTestClient(port).registerNewAccount();
        UUID shared = UUID.randomUUID();

        ana.post("/api/sync/events", batch(event(shared, "use")));
        assertThat(ben.get("/api/sync/events").body()).isEqualTo("{\"events\":[],\"cursor\":0,\"more\":false}");

        // The same id from another account is a different event.
        ben.post("/api/sync/events", batch(event(shared, "produce")));
        assertThat(ben.get("/api/sync/events").body()).contains("\"phase\":\"produce\"");
        assertThat(ana.get("/api/sync/events").body())
                .contains("\"phase\":\"use\"")
                .doesNotContain("produce");
    }

    @Test
    void pagesWithTheCursor() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();
        client.post(
                "/api/sync/events",
                batch(
                        event(UUID.randomUUID(), "use"),
                        event(UUID.randomUUID(), "use"),
                        event(UUID.randomUUID(), "use")));

        String firstPage = client.get("/api/sync/events?after=0&limit=2").body();
        assertThat(firstPage).contains("\"more\":true");
        String cursor = firstPage.replaceAll(".*\"cursor\":(\\d+).*", "$1");

        String secondPage =
                client.get("/api/sync/events?after=" + cursor + "&limit=2").body();
        assertThat(secondPage).contains("\"more\":false");
        assertThat(secondPage.split("\"seq\"", -1)).hasSize(2);
    }

    @Test
    void refusesBatchesOverTheLimit() throws Exception {
        ApiTestClient client = new ApiTestClient(port).registerNewAccount();
        String one = event(UUID.randomUUID(), "use");

        HttpResponse<String> response = client.post(
                "/api/sync/events", batch(Collections.nCopies(501, one).toArray(String[]::new)));

        assertThat(response.statusCode()).isEqualTo(400);
    }

    @Test
    void requiresASession() throws Exception {
        assertThat(new ApiTestClient(port).get("/api/sync/events").statusCode()).isEqualTo(401);
    }
}
