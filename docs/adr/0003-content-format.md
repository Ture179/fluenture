# 0003. Content format for lessons

- Status: Accepted, partially superseded by [0005](0005-lesson-intro-format.md) (the `miniLesson` part)
- Date: 2026-12-18

## Context

Lessons and exercises live in the repository as JSON (spec section 11). They are generated with AI, so they need an automated quality gate. The format is hard to change later: the answer event log stores item and exercise ids, and a growing body of content depends on the structure.

The spec also changed during this decision: a session now has 10 to 15 exercises instead of exactly 10, and each session mixes new exercises with 2 or 3 reviews of older items (spec section 4).

## Decision

### One file per lesson, holding a pool of exercises

```
content/<language>/<area>/<section>/<lesson>.json
```

A lesson file contains:

- `schemaVersion`, `id`, `language` (being learned), `instructionLanguage` (rules and explanations), `area`, `section`, `title`.
- `miniLesson`: 2 or 3 examples, the rule in one line, an optional memory hook.
- `items`: what the lesson teaches (expression, rule or word), each with a stable id.
- `exercises`: a **pool**, not a fixed sequence. The lesson composition engine picks the exercises of each session at runtime, so session length is a runtime setting, not a content property.

The folder path must match `language`, `area` and `section`.

### Stable, global ids

Lessons, items and exercises have ids made of lowercase letters and digits separated by `.` or `-`, unique across all content. Once published, an id never changes, because answer events reference it.

### Answers stored apart from distractors

Choice exercises store `answer` and `distractors` separately, never an ordered list of options. The app shuffles the options when it shows them. Position bias is therefore impossible by construction, instead of something a test has to catch.

### Validator rules

The schema (Zod, in `packages/content-schema`) is strict: unknown fields fail, so typos do not pass silently. On top of it, the validator checks:

- Exactly one correct answer: no distractor equals the answer or an accepted alternative (ignoring case, spacing and final punctuation), and no repeated distractors.
- Fill-blank sentences contain `___` exactly once.
- Produce-phase exercises offer no options.
- Enough exercises per phase to compose a minimum session (3 recognize, 4 use, 3 produce).
- Every exercise references items of its lesson, and every item is practiced.
- The answer is strictly the longest option in at most 50% of the choice exercises of a lesson.
- Ids are unique across all content.

Every exercise needs a one-sentence `explanation`, shown after every answer.

### Exercise types grow with the app

The schema starts with `multiple-choice` and `fill-blank`. The remaining core types (spec section 5) are added in epic E2, together with the screen that renders them.

## Alternatives considered

- **Exactly 10 exercises per file, in order**: simple, but fixes the session length in content, and reviews from other lessons would not fit.
- **Options as an ordered list with a correct index**: forces a test for position bias, and AI-generated content tends to put the answer in the same place.
- **One file per section or per area**: fewer files, but large diffs and painful merges when content is regenerated.
- **YAML instead of JSON**: easier to write by hand, but content is mostly generated, and JSON needs no extra parser.
- **JSON Schema instead of Zod**: language neutral, but Zod gives TypeScript types to the web app for free and rules can be written in the same language.

## Consequences

- Content changes run through the validator in CI and cannot be merged if it fails.
- Plausibility of distractors cannot be fully checked by rules; it is covered by the planned second AI review pass and human sampling.
- Adding a field or exercise type means updating the schema and its tests. A breaking change bumps `schemaVersion`.
