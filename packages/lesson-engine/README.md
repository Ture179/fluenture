# @fluenture/lesson-engine

Pure, unit-tested lesson logic shared by the app (CLAUDE.md quality rules): no UI, no storage, no Zod.

- `evaluateAnswer(exercise, response)`: is a chosen option or a typed answer correct? Ignores case, spacing, final punctuation and apostrophe style, accepts `acceptedAlternatives`, and flags near misses (one letter away in words of 5 or more letters) without counting them as correct.
- `composeSession(exercises, { seed, length })`: picks 10 to 15 exercises (default 10) from a lesson's pool: phases in order with about 30 / 40 / 30 percent, every item covered when the pool allows it, no repeats, and the options of choice exercises shuffled. The same seed gives the same session; the app passes a new seed each time.
- `computeItemStates(events)` and `dueItems(states, today)`: mastery per item (new, learning, known, mastered) and the spaced-repetition schedule, derived from answer events (ADR 0010): intervals of 1, 3, 7, 14, 30 and 60 days for consecutive good days, reset on a mistake, one step per day at most.
- Answers are normalized with `normalizeAnswer` from `@fluenture/content-schema/normalize`, the same function the content validator uses.

```
pnpm --filter @fluenture/lesson-engine test
```
