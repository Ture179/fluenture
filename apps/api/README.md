# fluenture-api

Spring Boot 4 + PostgreSQL backend, Java 21 (Gradle toolchain). See the root `CLAUDE.md` for commands.

## Local development

- Docker must be running.
- `./gradlew bootRun` starts PostgreSQL from `compose.yaml` (through `spring-boot-docker-compose`), applies Flyway migrations and serves on port 8080. Stopping the app stops the container.
- The database uses a random host port so it never clashes with a local PostgreSQL. Find it with `docker compose port postgres 5432`.
- Health check: `curl localhost:8080/actuator/health`. Only `health` is exposed, without component details.

## Configuration

Outside local development, the database is configured through environment variables. See `.env.example`.

## Migrations

Flyway migrations live in `src/main/resources/db/migration`, named `V<n>__<description>.sql`. Never edit an applied migration: add a new one.

## Not decided yet

Data access style (JPA, jOOQ or plain JDBC), OpenAPI and security arrive with epic E5, each with its ADR.
