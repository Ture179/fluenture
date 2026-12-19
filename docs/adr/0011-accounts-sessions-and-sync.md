# 0011. Accounts, sessions and sync

- Status: Accepted
- Date: 2026-12-19

## Context

Spec section 9 (v1) asks for login and cross-device sync; section 12 for hashed passwords, backend validation, rate limiting, and data export and deletion. The app is offline-first (ADR 0009: answers live in IndexedDB as an append-only log). The product owner chose **email and password** and a **required account**.

## Decision

### Accounts

- An account is an email (stored lower-cased, unique) and a password hashed with **Argon2id** (Spring Security's `Argon2PasswordEncoder`, OWASP parameters: 19 MiB, 2 iterations, parallelism 1).
- Passwords are 10 to 128 characters; emails are validated and at most 254 characters. All input is validated on the backend.
- Bad credentials always get the same generic error, and a login for an unknown email still runs a hash, so timing does not reveal which emails exist. Registering an existing email returns a conflict; that endpoint is rate limited.
- **Rate limiting** in memory (one API instance for now): per client address and action, and per email for logins. Too many attempts get `429` with `Retry-After`.

### Sessions

- Logging in creates a **server-side session**: a random 256-bit token sent in a cookie `fluenture_session` (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`). Only the SHA-256 hash of the token is stored, with the user, creation, last use and expiry.
- Sessions last 90 days and slide with use (an offline-first app must not log people out while they study offline). Logging out deletes the session; a password change deletes all of them.
- The web app and the API are served from the **same site** (in development Vite proxies `/api`; in production the same domain or a subdomain, decided with hosting). No CORS is enabled.
- CSRF: `SameSite=Strict`, JSON-only request bodies and no CORS already block cross-site requests. As a second layer, Spring Security's CSRF protection runs in SPA mode: the API sets an `XSRF-TOKEN` cookie (`GET /api/auth/csrf` gets the first one) and every unsafe request echoes it in the `X-XSRF-TOKEN` header.

### Required account, offline-first

- The app asks to sign up or log in on a device's first visit; that needs a connection.
- After that, the device remembers the account (id and email, not the token, which JavaScript cannot read), so the app opens and works offline. A `401` while online means the session ended: the app asks to log in again without deleting unsynced answers.
- On the first login on a device, the answers already stored on it are uploaded to the account.

### Sync

- The server stores each user's answer events as sent (same shape as ADR 0009), keyed by the event id, plus a server sequence number.
- **Push:** the app sends batches of events from a local outbox. The server validates each event and inserts it if its id is new (`ON CONFLICT DO NOTHING`), so retries never duplicate anything.
- **Pull:** the app asks for events after the last sequence number it has seen and merges them into IndexedDB by id.
- No conflicts are possible: events are never edited, only added (spec section 8).

## Alternatives considered

- **JWT access and refresh tokens:** stateless, but revocation (logout, password change) needs a server list anyway, and storing tokens where JavaScript can read them is riskier than an `HttpOnly` cookie.
- **Sign in with Google:** no passwords to store, but depends on an external account; can be added later next to email and password.
- **Optional account:** the most offline-friendly, but the product owner prefers one clear model where progress always belongs to an account.
- **A rate-limiting library or gateway:** more features, but a small in-memory limiter is enough for one instance and keeps dependencies down; revisit with several instances.

## Consequences

- The API gains Spring Security, validation and BouncyCastle (needed by Argon2).
- First use needs a connection; studying never does.
- Hosting must keep the app and the API on the same site for the cookie (story #79).
