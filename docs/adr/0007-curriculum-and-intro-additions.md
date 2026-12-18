# 0007. Curriculum structure and lesson intro additions

- Status: Accepted
- Date: 2026-12-18
- Amends: [0005](0005-lesson-intro-format.md) (adds optional fields and raises the focus item limit).

## Context

Before producing content, the product owner shared how they had been studying on their own: themed classes of about five everyday expressions, introduced together in a short dialogue, each with its meaning in Rioplatense Spanish, an approximate pronunciation and usage traps ("No kidding" can sound sarcastic, "dude" is not for a teacher), followed by exercises and a review of previous classes. They also asked for:

- verb tenses taught from zero, one tense at a time, and then the verbs themselves (irregular verbs);
- a place to learn single words (verbs, adverbs, adjectives) one by one;
- practice that mixes everything learned, not only the last lesson.

## Decision

### Curriculum

- **New area: Vocabulary.** Single words, a few per lesson, with the same item page as any other item. Placed after Verb tenses. Color: teal `#0F766E`.
- **Expressions** are organized by situation: each section is a theme (small talk, university and work, plans, opinions, complaints and slang, phrasal verbs), with 2 or 3 lessons of 4 or 5 expressions.
- **Verb tenses** go from zero to advanced, one tense per section, with irregular verbs as their own sections.
- **Every section ends with a "Situation" lesson** that mixes everything in the section in a longer dialogue (the spec's "What would you say?"). It needs the exercise screens, so it is built in epic E2.
- **Mixed review** of all lessons, prioritising what is about to be forgotten, lives in the Review tab. It needs the mastery and scheduling engine, so it is built in epic E3.

The planned sections are listed in the product spec, section 3.

### Lesson intro additions (to ADR 0005)

- `intro.idea.dialogue` (optional): 2 to 8 lines, each with `speaker`, `text`, `translation` and optional `highlights` (parts of the text shown highlighted). The validator checks that every highlight appears in its line.
- `pronunciation` (optional) on focus items: an approximate pronunciation for Spanish speakers, such as "CHÍ-si". It is one more optional section, so the symmetry rule applies: all focus items of a lesson have it or none does.
- Up to **5** focus items per lesson (was 4), so the intro has at most 7 pages.

## Alternatives considered

- **Vocabulary inside other areas** (adverbs under Sentence structure, verbs under Verb tenses): fewer areas, but single-word learning would be scattered and hard to find.
- **IPA instead of an approximate pronunciation:** precise, but most learners cannot read it. Audio already gives the exact sound; the approximation helps to remember it.
- **A separate "dialogue" page:** one more page per lesson; placing it on the idea page shows the items in context before explaining them one by one.
- **Situation lessons now, as intro-only pages:** possible, but without exercises they would not be practice.

## Consequences

- The area list has 8 areas; the home screen shows 8 tiles.
- The for / since section moves to position 5 of Verb tenses, after the tenses it builds on.
- New stories: Situation lessons (E2) and mixed review (E3).
