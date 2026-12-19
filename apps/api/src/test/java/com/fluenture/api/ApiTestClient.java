package com.fluenture.api;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

/** Calls the running API like the app does: session cookie plus CSRF header. */
public final class ApiTestClient {

    private final String base;
    private final HttpClient http = HttpClient.newHttpClient();
    private String session = "";

    public ApiTestClient(int port) {
        this.base = "http://localhost:" + port;
    }

    /** Registers a new random account and keeps its session. */
    public ApiTestClient registerNewAccount() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@example.com";
        HttpResponse<String> response =
                post("/api/auth/register", "{\"email\":\"" + email + "\",\"password\":\"correct horse battery\"}");
        if (response.statusCode() != 201) throw new IllegalStateException("register failed: " + response.body());
        session = response.headers().allValues("Set-Cookie").stream()
                .filter(value -> value.startsWith("fluenture_session="))
                .map(value -> value.substring(0, value.indexOf(';')))
                .findFirst()
                .orElseThrow();
        return this;
    }

    private String csrfToken() throws Exception {
        HttpResponse<String> response = http.send(
                HttpRequest.newBuilder(URI.create(base + "/api/auth/csrf")).build(),
                HttpResponse.BodyHandlers.ofString());
        String header = response.headers().allValues("Set-Cookie").stream()
                .filter(value -> value.startsWith("XSRF-TOKEN="))
                .findFirst()
                .orElseThrow();
        return header.substring("XSRF-TOKEN=".length(), header.indexOf(';'));
    }

    private String cookies(String csrf) {
        String xsrf = csrf == null ? "" : "XSRF-TOKEN=" + csrf;
        return String.join(
                "; ",
                java.util.stream.Stream.of(xsrf, session)
                        .filter(part -> !part.isEmpty())
                        .toList());
    }

    public HttpResponse<String> post(String path, String json) throws Exception {
        String csrf = csrfToken();
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(base + path))
                .header("Content-Type", "application/json")
                .header("X-XSRF-TOKEN", csrf)
                .header("Cookie", cookies(csrf))
                .POST(HttpRequest.BodyPublishers.ofString(json));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    public HttpResponse<String> get(String path) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(base + path));
        String cookie = cookies(null);
        if (!cookie.isEmpty()) request.header("Cookie", cookie);
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    public HttpResponse<String> delete(String path, String json) throws Exception {
        String csrf = csrfToken();
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(base + path))
                .header("Content-Type", "application/json")
                .header("X-XSRF-TOKEN", csrf)
                .header("Cookie", cookies(csrf))
                .method("DELETE", HttpRequest.BodyPublishers.ofString(json));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
