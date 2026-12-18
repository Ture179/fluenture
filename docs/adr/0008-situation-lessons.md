# 0008. Situation lessons

- Status: Accepted
- Date: 2026-12-18

## Context

ADR 0007 decided that every section ends with a "Situation" lesson that mixes everything in the section in a longer conversation, the spec's "What would you say?" (section 5, type 9). Regular lessons cannot express it: they have an intro, their own items and an exercise pool, while a Situation has no intro, no items of its own, and a fixed script where the learner's answers become their lines.

## Decision

A section may have one Situation file next to its lessons:

```
content/<language>/<area>/<section>/_situation.json
```

- Fields: `schemaVersion`, `id`, `language`, `instructionLanguage`, `area`, `section`, `title`, `setting` (the scene in one or two sentences) and `steps`.
- Each step is either a **line** (`speaker`, `text`, `translation`), said by the other person, or a **turn**, the learner's move, holding an ordinary exercise (multiple choice or fill-blank). After the learner answers, the expected answer is shown as their line, so the conversation stays coherent.
- The script is fixed: turns are not shuffled or sampled, because the conversation must make sense in order.
- The Situation is always listed last in its section, and is optional: sections with a single lesson have nothing to mix yet.

Validator rules:

- 4 to 10 turns.
- Turns follow the same exercise rules as lessons: exactly one correct answer, one blank, no options in the produce phase, no answer length bias.
- Turns only reference items of the lessons in the same section, and practice at least one item of each of those lessons.
- The folder matches the file's language, area and section, the section exists, and ids are unique across all content.

## Alternatives considered

- **A lesson kind with an empty intro:** one schema, but every lesson rule would need exceptions (no items of its own, no phase coverage, fixed order).
- **Generating Situations from the lessons' exercises:** no extra content, but the result would not be a conversation, which is the point.
- **Free dialogue with AI:** the most natural, but it needs the API and is planned for version 2 (spec section 9).

## Consequences

- The web catalog lists the Situation after the lessons of its section, and the answer events of a Situation use its id as the lesson id.
- Writing a Situation means writing a short script; the validator guarantees it really mixes the section.
