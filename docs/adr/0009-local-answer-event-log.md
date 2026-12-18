# 0009. Local answer event log

- Status: Accepted
- Date: 2026-12-18

## Context

Spec section 8: every answer is an append-only event, and mastery, the review queue, the error log, progress and the streak are derived from that log. The app is offline-first (section 12) and sync between devices comes later (epic E5). Until now answers lived only in memory and were lost when the practice screen closed.

## Decision

- Answer events are stored on the device in **IndexedDB**, through **`idb`** (a tiny typed wrapper around the native API), in the database `fluenture`, object store `answerEvents`, keyed by event id, with indexes by answer time, by item (multi-entry) and by lesson.
- **Event shape, version 1:** `id` (random UUID), `v`, `deviceId` (random, created once per device), `lessonId` (a lesson or a Situation), `language`, `exerciseId`, `exerciseType`, `phase`, `itemIds`, `response`, `correct`, `nearMiss`, `answeredAt` (epoch milliseconds), `responseTimeMs`.
- **Append-only:** the store exposes only `append` and `all`. Study flows never update or delete events. Deleting all data (privacy, spec section 12) will be a separate, explicit action.
- Practice and Situation screens record each answer when it is checked. The store reaches screens through the router context, so tests use an in-memory store with the same contract.
- If IndexedDB is unavailable, practice keeps working and nothing is saved.
- The spec's "difficulty" field is added when content has difficulty variants; until then every exercise has the same difficulty.

## Alternatives considered

- **localStorage:** simplest, but synchronous, small (around 5 MB) and string-only; a year of answers would not fit comfortably.
- **Dexie:** a richer IndexedDB library with live queries, but much larger than `idb` and not needed for an append-only log.
- **Mutable per-item state (mastery stored directly):** faster to read, but loses history, makes the algorithm impossible to change later and creates sync conflicts.
- **Server first:** would break offline use; the server becomes a sync target in E5.

## Consequences

- Derived state (mastery, schedule, error log) is computed from events and can be recomputed if the algorithm changes.
- Sync can merge device logs by event id with no conflicts.
- Event shape changes bump `v`; readers must handle older versions.
