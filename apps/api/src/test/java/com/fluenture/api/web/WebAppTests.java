package com.fluenture.api.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.fluenture.api.ApiTestClient;
import com.fluenture.api.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

/** The web app is served next to the API (ADR 0012); test resources hold a fake build. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class WebAppTests {

    @LocalServerPort
    private int port;

    private HttpResponse<String> get(String path) throws Exception {
        return new ApiTestClient(port).get(path);
    }

    @Test
    void servesTheAppShellForAppRoutesWithoutCaching() throws Exception {
        for (String path : new String[] {"/", "/learn/en/verb-tenses", "/reset-password"}) {
            HttpResponse<String> response = get(path);
            assertThat(response.statusCode()).as(path).isEqualTo(200);
            assertThat(response.body()).contains("test shell");
            assertThat(response.headers().firstValue("Cache-Control")).contains("no-cache");
        }
    }

    @Test
    void cachesHashedAssetsForever() throws Exception {
        HttpResponse<String> response = get("/assets/app-abc123.js");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Cache-Control").orElseThrow()).contains("immutable");
    }

    @Test
    void neverAnswersMissingFilesOrApiPathsWithTheShell() throws Exception {
        assertThat(get("/assets/missing.js").statusCode()).isEqualTo(404);
        assertThat(get("/api/does-not-exist").statusCode()).isEqualTo(401);
    }
}
