# @fluenture/lesson-engine

Pure, unit-tested lesson logic shared by the app (CLAUDE.md quality rules): no UI, no storage, no Zod.

- `evaluateAnswer(exercise, response)`: is a chosen option or a typed answer correct? Ignores case, spacing, final punctuation and apostrophe style, accepts `acceptedAlternatives`, and flags near misses (one letter away in words of 5 or more letters) without counting them as correct.
- Answers are normalized with `normalizeAnswer` from `@fluenture/content-schema/normalize`, the same function the content validator uses.

```
pnpm --filter @fluenture/lesson-engine test
```
