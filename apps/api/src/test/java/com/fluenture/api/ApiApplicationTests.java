package com.fluenture.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.web.client.RestClient;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiApplicationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private Flyway flyway;

    @Test
    void healthIsUpWhenDatabaseIsReachable() {
        Map<String, Object> body = RestClient.create("http://localhost:" + port)
                .get()
                .uri("/actuator/health")
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

        assertThat(body).containsEntry("status", "UP");
        // Component details (database type, versions) must not be exposed publicly.
        assertThat(body).doesNotContainKeys("components", "details");
    }

    @Test
    void flywayAppliesTheMigrationsInOrder() {
        var applied = flyway.info().applied();

        assertThat(applied).isNotEmpty();
        assertThat(applied[0].getVersion().getVersion()).isEqualTo("1");
        assertThat(applied[0].getState().isApplied()).isTrue();
    }
}
