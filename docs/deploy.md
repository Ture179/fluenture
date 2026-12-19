# Deploying Fluenture

Production runs on Render (one free web service with the API and the web app) and Neon (free PostgreSQL). Why: ADR 0012. Both run in US East (Virginia): Render has no South American region, it is the closest one to the first users in the Río de la Plata, and the database must sit next to the API because every request makes several queries. After the first setup, every merge to `main` deploys by itself once CI passes.

## First setup

1. **Database (Neon)**
   1. Create an account at neon.com and a project named `fluenture` (PostgreSQL 18, the same area as Render's `virginia` region: `AWS US East 1 (N. Virginia)`).
   2. In **Connect**, choose the direct (not pooled) connection and copy the host, database, user and password.
   3. Build the JDBC URL: `jdbc:postgresql://<host>/<database>?sslmode=require`.
2. **Web service (Render)**
   1. Create an account at render.com and connect GitHub with access to this repository only.
   2. **New > Blueprint**, pick the repository; Render reads `render.yaml`.
   3. Fill in the variables it asks for:
      - `SPRING_DATASOURCE_URL`: the JDBC URL from step 1.
      - `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`: from Neon.
      - `FLUENTURE_APP_URL`: the service URL Render shows, like `https://fluenture.onrender.com`.
   4. Apply. The first build takes a few minutes; then open the URL and create your account.
3. **Phone:** open the URL in Chrome or Safari and add it to the home screen.

## Day to day

- Merge to `main`; Render deploys after the checks pass. Logs and deploys are in Render's dashboard.
- Migrations run on startup (Flyway). Never edit an applied migration; add a new one.
- Secrets are only in Render's environment variables, never in the repository.

## Later

- **Custom domain:** add it in Render, update `FLUENTURE_APP_URL`, and configure an email provider so password reset emails are sent.
- **No cold starts:** switch the Render plan to a paid instance; nothing else changes.
