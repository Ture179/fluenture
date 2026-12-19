# 0012. Hosting

- Status: Accepted
- Date: 2026-12-19

## Context

Story #79: deploy the web app, the API and PostgreSQL. The product owner chose a **free** setup and **no custom domain** for now. ADR 0011 needs the app and the API on the same site for the `SameSite=Strict` session cookie, and the API is Spring Boot (memory is the usual limit on free plans).

## Decision

- **One Docker image** (`Dockerfile` at the root) builds the PWA and puts it inside the Spring Boot jar as static files. The API serves it on the same origin: `/api/**` is the API, hashed `/assets/` are cached forever, other files are revalidated, and app routes get `index.html`.
- **Render**, free web service (512 MB, sleeps after 15 minutes without traffic, about a minute to wake), described in `render.yaml`. It deploys `main` only after GitHub checks pass. The JVM is tuned for the small instance (bounded heap, serial GC); the image uses about 190 MB at rest and runs as a non-root user.
- **Neon**, free PostgreSQL (1 GB per project, scales to zero). Flyway migrates on startup.
- Secrets live only in Render's environment variables (`SPRING_DATASOURCE_*`, `FLUENTURE_APP_URL`); the `prod` profile reads them, trusts the proxy's `X-Forwarded-*` headers (client address for rate limiting) and keeps the connection pool small.
- **No email provider** until there is a custom domain: password reset requests answer as usual but send nothing (`fluenture.email.provider=none`).
- CI builds the image and starts it against PostgreSQL on every change that could break it.

## Alternatives considered

- **Static hosting for the web app plus a separate API:** better CDN caching, but two origins need a custom domain (or a proxy) for the session cookie.
- **Paid always-on instance (about US$7 a month):** no cold starts; the same image moves there with no code changes.
- **Fly.io, Koyeb, Railway:** free terms changed several times in 2026 and some need a card; Render's free plan is the steadiest for a Docker web service.
- **Oracle Cloud always-free VM:** more resources, but we would run and patch the server ourselves.

## Consequences

- The first request after a quiet period waits for the instance to wake. The PWA opens from its cache at once, so only login and sync wait.
- Adding a custom domain later means: point it at Render, set `FLUENTURE_APP_URL`, and configure an email provider for password resets.
