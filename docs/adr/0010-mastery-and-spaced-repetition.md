# 0010. Mastery levels and spaced repetition

- Status: Accepted
- Date: 2026-12-18
- Resolves the spec's open question "Spaced repetition algorithm (SM-2 variant vs alternatives)".

## Context

Spec section 8: mastery per item (new, learning, known, mastered) and the daily review queue are derived from the answer event log (ADR 0009). The app must not re-teach what is mastered and must bring back what is about to be forgotten. The algorithm should be easy to explain to the learner and safe to replace later.

## Decision

A Leitner-style schedule over **local calendar days**:

- Answers are grouped per item and per day. A day is **good** if every answer to that item that day was correct; any mistake (a near miss counts as a mistake) makes it a **bad** day. Several answers in one day count as one step.
- **Good days in a row** give the next review interval: **1, 3, 7, 14, 30, 60 days** (60 is the maximum). A bad day resets the streak and the item is due the next day.
- **Mastery levels:** new (never answered), learning (0 or 1 good days in a row), known (2 or 3), mastered (4 or more, that is, remembered after two weeks).
- An item is **due** when its due day is today or earlier; the most overdue come first. New items are never due: they are introduced by lessons.
- Everything is computed by pure functions in `packages/lesson-engine` (`computeItemStates`, `dueItems`), from events only.

## Alternatives considered

- **SM-2 (ease factor per item):** adapts per item, but its state depends on fine-grained grades the app does not collect, and it is harder to explain.
- **FSRS:** the most accurate modern scheduler, but it needs parameter fitting and a larger amount of review history to shine. Because state is derived from the log, the app can switch to it later and recompute every item without losing anything.
- **Counting answers instead of days:** easier, but cramming one item ten times in a row would master it in a single session.

## Consequences

- Lesson composition (skip mastered items, add due reviews) and the Review tab use these functions.
- Changing intervals or levels is a code change plus a recompute; no data migration.
- Time zones: days use the device's local calendar, like the streak (spec section 9).
