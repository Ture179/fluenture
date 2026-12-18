# 0005. Lesson intro in pages, one per item

- Status: Accepted, amended by [0007](0007-curriculum-and-intro-additions.md) (dialogue, pronunciation, up to 5 focus items)
- Date: 2026-12-18
- Supersedes: the `miniLesson` part of ADR 0003. The rest of ADR 0003 (file layout, ids, exercise pool, answers apart from distractors, validator rules for exercises) still holds.

## Context

ADR 0003 defined the mini-lesson as one screen: 2 or 3 examples, a one-line rule and an optional memory hook. Reviewing mockups of the first lesson (for / since) showed three problems:

- When a lesson introduces two or more items, one screen cannot treat them equally. The rule ended up explaining one item better than the other.
- Examples came before any explanation of what each word means, so the learner had to infer it.
- Useful pieces (typical mistake, audio, what the word goes with) did not fit without a wall of text.

The goal is that the learner gets the full context of each item before practicing.

## Decision

The lesson intro is a short sequence of pages, before practice:

1. **Idea page:** the problem the lesson solves, in the learner's language ("in Spanish we say _hace_ and _desde_; in English each idea has its own word"), and each focus item with its short meaning.
2. **One page per focus item, all with the same structure:**
   - headword and short meaning ("for = cuánto dura"),
   - what it is (one or two sentences),
   - what it goes with (optional list, e.g. "three years, two weeks, ages"),
   - 2 or 3 examples with translation, highlighted keyword and audio,
   - typical mistake (optional): the wrong sentence, the right one and why.
3. **Summary page:** an optional comparison table with one column per focus item, the key point they share, and an optional typical mistake common to all of them.

### Content shape

The lesson file replaces `miniLesson` with `intro`:

- `intro.idea`: text of the idea page.
- Focus items carry their page content: `meaning`, `explanation`, optional `goesWith`, `examples` (each with `text`, `translation` and `highlight`, a substring of `text`), optional `commonMistake` (`wrong`, `right`, `why`).
- Supporting items (for example "present perfect for something that continues") get no page of their own. They are covered by `intro.summary.keyPoint`, which lists the `itemIds` it explains.
- `intro.summary`: optional `table` (`rows`, each with a `label` and one value per focus item, in item order), required `keyPoint`, optional `commonMistake`.

Audio is generated at runtime with the browser's speech synthesis from the example text, so content needs no audio field (spec section 11).

### Validator rules added

- **Symmetry:** all focus items of a lesson have the same optional sections (all have `goesWith` or none, all have `commonMistake` or none) and the same number of examples.
- Each summary table row has exactly one value per focus item.
- Every item is either a focus item (has its own page) or listed in `intro.summary.keyPoint.itemIds`.
- Each example `highlight` appears in its `text`. In a typical mistake, `wrong` and `right` differ.
- At most 4 focus items per lesson, so the intro has at most 6 pages.

## Alternatives considered

- **Keep one screen:** fastest to read, but cannot treat several items fairly and leaves no room for the typical mistake.
- **Rule first, then examples:** clear, but abstract. The chosen format explains what each item means in plain words, shows it in examples, and leaves the formal rule (the shared key point) for the summary. The spec principle "examples before rules" becomes "meaning first, then examples, then the rule".
- **A different layout per lesson (comparison columns, formula, chat):** some fit specific topics well, but one template keeps content generation and validation simple and works for every area.
- **Free-form pages defined by content:** maximum flexibility, but the app could not guarantee consistent screens and the validator could not check symmetry.

## Consequences

- The intro takes 1 to 2 minutes instead of about 30 seconds; each page stays short. The spec is updated accordingly.
- `schemaVersion` goes to 2. The for / since lesson is migrated in E1, and the schema, validator and tests change with it.
- Notes ("Apuntes", spec section 9) show the same pages, so the intro doubles as reference material.
- A visual per idea page (such as the timeline in the mockups) is not part of the format yet. It can be added later as an optional field.
