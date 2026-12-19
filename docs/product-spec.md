# Fluenture: Product Specification

Status: v0.1 (draft, source of truth for scope)
Working name: Fluenture (fluent + adventure)

## 1. Vision

Fluenture is a language-learning app with short, game-like practice sessions, built around three ideas that typical apps of this kind do not offer:

1. **Explain first, then practice.** Every lesson opens with a short explanation (what an article is, when to use present perfect, in/on/at) and only then moves to exercises.
2. **The learner chooses.** No forced path. The learner picks the language, the area (expressions, verb tenses, sentence structure, pronunciation, reading, listening, writing) and the section, and can jump anywhere at any time.
3. **Smart, challenging practice.** Every item (expression, rule, word) has its own mastery level. The app does not re-teach what is already mastered, and exercises are designed to be challenging, not obvious.

Primary goal: help one learner move from B2 to fluent spoken English. The first user is the developer himself. The app is built as a complete, production-quality product (login, sync, offline) so it can be launched later and shown as a portfolio project.

## 2. Target user

- Spanish speaker (Rioplatense), current level B2, target level C1.
- Wants to understand grammar from the ground up (articles, adverbs, word order, prepositions, when to use each tense) and to learn natural expressions, not only isolated words.
- UI language: Spanish. Learning content: English first. Italian may follow, so the language is always data, never hard-coded.

## 3. Information architecture

```
Language (English, later Italian)
  -> Area (Expressions, Verb tenses, Vocabulary, Sentence structure, Pronunciation, Reading, Listening, Writing)
     -> Section (e.g. "Greetings", "Work", "Travel"; "Present perfect"; "in / on / at")
        -> Lesson (intro in short pages + 10 to 15 exercises)
```

Rules:

- Sections have a suggested order but nothing is locked.
- Each section has a placement check ("I already know this") to skip content.
- Every lesson's intro stays available later as a note ("Apuntes") for reference.
- Every section ends with a "Situation" lesson that mixes everything in the section in a longer dialogue.
- The Review tab mixes items from all lessons, prioritising what is about to be forgotten.
- The Apuntes tab holds the notes of every lesson and My expressions.
- Bottom navigation: Home, Review, Apuntes, Progress, Profile.

### Curriculum plan (version 1)

Decided in ADR 0007. Sections in suggested order; lessons are added in batches.

**Expressions** (by situation, 2 or 3 lessons of 4 or 5 expressions each):

1. Small talk and reactions (What's up, Can't complain, I'm down, That sucks, No way, My bad)
2. University and work (Heads up, Catch up, Swamped, Pull an all-nighter)
3. Plans and going out (Grab a bite, Count me in, I'll pass, Rain check, Running late)
4. Opinions (Kind of, I guess, It's not a big deal, I'm not really into it, Makes sense)
5. Complaints, humor and slang (I can't stand, It's driving me crazy, No kidding, Cheesy, Dude)
6. Phrasal verbs (Pick up, Figure out, Run into, Show up, End up)

**Verb tenses** (from zero, one tense at a time):

1. Present simple vs. present continuous
2. Past simple
3. Irregular verbs (in groups of five)
4. Present perfect
5. For and since
6. Present perfect vs. past simple
7. Then: future forms, past continuous, past perfect, conditionals

**Vocabulary** (single words, a few per lesson):

1. Useful everyday verbs (afford, avoid, deal with, struggle, achieve)
2. Adverbs that change the meaning (actually, eventually, hardly, barely, already)
3. False friends (assist, realize, sensible, embarrassed, library)
4. Describing adjectives (awkward, reliable, overwhelming, thoughtful)

## 4. Lesson model

A lesson = an intro of a few short pages (1 to 2 minutes in total) + a session of 10 to 15 exercises.

The content of a lesson holds a pool of exercises (at least 10). The lesson composition engine picks the exercises for each session, so the session length can change without touching content.

**Lesson intro.** Before practicing, the learner gets the full context of what the lesson teaches, in short pages (format in ADR 0005):

1. **Idea:** the problem the lesson solves, in the learner's language, an optional short dialogue that shows the items together in context, and each item with its short meaning.
2. **One page per item (up to 5), all with the same structure:** what it means, how it sounds (approximate pronunciation and audio), what it goes with, 2 or 3 examples with translation and audio, and the typical mistake Spanish speakers make.
3. **Summary:** a comparison of the items, the key point they share and a common mistake.

Items in the same lesson always get the same treatment. No walls of text: each page reads in about 15 to 20 seconds.

**Exercise phases** (in order, for a 10-exercise session; longer sessions keep the same proportions):

| Exercises | Phase     | Purpose                                    |
| --------- | --------- | ------------------------------------------ |
| 1 to 3    | Recognize | Pick or identify the right answer          |
| 4 to 7    | Use       | Build or complete sentences, listen, match |
| 8 to 10   | Produce   | Type, say or correct without options       |

**Composition:** most exercises cover the new items of the lesson. 2 or 3 are spaced-repetition reviews of older items that are close to being forgotten. Items already mastered are not shown.

**The same item changes format as mastery grows:** first multiple choice, later fill-in without options, later produce it in speech or writing.

## 5. Exercise types

Core (version 1):

1. Pick the meaning (multiple choice)
2. Fill in the blank (typed or chosen, e.g. in/on/at)
3. Order the words (sentence structure)
4. Match pairs (expression to meaning)
5. Listen and type (dictation)
6. Listen and choose (comprehension)
7. Repeat out loud (pronunciation, speech recognition)
8. Find the mistake (tenses, prepositions, common errors)
9. "What would you say?" (situation to the right expression, register: formal or informal)
10. Classify (drag words into categories: noun, verb, adverb; in, on, at)

With AI, later: 11. Translate Spanish to English. 12. Free writing with correction and explanation.

**Feedback rule:** every answer, right or wrong, shows a one-sentence reason why.

## 6. Difficulty and quality of exercises

Exercises must be challenging, not obvious.

- Wrong options must be **plausible**: real errors Spanish speakers make (for/since, "I am agree", false friends such as actually or assist, "I have 21 years").
- Position and length of the correct answer are randomized. The correct answer must not systematically be the longest or sit in the same position. Content stores the answer and the distractors separately and the app shuffles them at runtime, so position bias cannot happen; length bias is checked by the content validator.
- Exactly one correct answer, unless alternatives are explicitly listed.
- Example. Bad: "She ___ to school every day: go / goes / banana". Good: "By the time we got there, the movie ___: had already started / has already started / already started / was already starting".

**Adaptive difficulty:** target an accuracy of about 70 to 80 percent. Above 90 percent on a topic, difficulty goes up (fewer options, more production, longer sentences, optional time limit). Below 60 percent, difficulty goes down and the concept is re-explained with a different approach.

Each content item can have several difficulty variants.

## 7. Levels

- **Target level:** chosen by the user (CEFR, for example B2 to C1) plus an intensity mode (Normal or Demanding).
- **Measured level:** placement test at the start, then continuously updated **per skill** (grammar, expressions, listening, reading, speaking, writing).
- The UI shows target and current level per skill.
- Until the placement test exists, the Progress tab shows progress per area (items mastered, known, learning and not started) instead of a level per skill.

## 8. Mastery and learning data

Every answer is stored as an **append-only event**: item id, exercise type, correct or not, timestamp, response time, difficulty.

Everything else is derived from this log:

- Mastery state per item: new, learning, known, mastered.
- Daily review queue (spaced repetition).
- Error log: patterns such as "confused for and since 5 times this week", which feed targeted practice.
- Progress per skill and the streak.

Because the log is append-only, offline sync between devices has no edit conflicts.

## 9. Features

**Version 1**

- Language, area, section and lesson navigation; free choice of what to study.
- Lesson intro in pages plus a 10 to 15 exercise session (core exercise types).
- My expressions: every expression seen is saved automatically with meaning, examples, section and performance; searchable.
- Notes ("Apuntes"): every lesson intro stays consultable.
- Mastery per item and lesson composition engine.
- Daily review.
- Error log.
- Progress per skill and streak (computed by local calendar day).
- Login and cross-device sync.
- Offline use (PWA).
- "Ask Claude" button: copies the exercise, the answer and the explanation to the clipboard and opens Claude for follow-up questions. No AI backend in version 1.

**Version 1.5**

- Reading: long texts with comprehension questions (multiple choice, true/false/not given, vocabulary in context, short open answer compared with a model answer).
- Listening and pronunciation areas.
- Tap-to-save: tap an unknown word or expression in a text to save it to My expressions with its sentence.
- Roleplay cards: scenarios (interview, restaurant, discussing a plan) that generate a ready-to-use prompt for a conversation with Claude; feedback can be pasted back into the error log.

**Version 2**

- In-app AI chat and roleplay through the API (rate limits and per-user cost caps required).
- Writing with AI correction.
- Italian.
- Exam mode (for example IELTS) if needed.

## 10. Out of scope (for now)

XP, leagues, hearts or lives, gems, social features, payments.

## 11. Content

- Content lives in the repository as JSON files under `content/`, separated from code.
- Content is generated with AI, then validated automatically in CI (schema, single correct answer, distractor quality rules, answer position and length distribution) and audited in a second AI pass. Human review samples each pack.
- Reading texts use timeless or fictional topics, to avoid presenting invented facts as real.
- Audio: browser speech synthesis at first. Pre-generated audio files can be added to content packs later.

## 12. Non-functional requirements

- **Offline-first PWA:** all lessons, exercises, review, progress and streak work without connection. Only AI features and likely speech recognition need internet (to be verified).
- **Privacy:** user can export and delete all their data.
- **Security:** hashed passwords (Argon2id or bcrypt), no secrets in the repo, API keys only on the backend, rate limiting.
- **Accessibility:** keyboard navigation, screen reader support, sufficient contrast; checked automatically.
- **Observability:** error tracking and backend health metrics.
- **Internationalization:** UI strings externalized; language as data.
- **UX principles:** meaning first, then examples, then the rule; immediate feedback with the reason; no punishment (no lives); one primary action per screen; a visible "I have a question" action; clear end-of-lesson summary.
- **Visual design:** professional and friendly, no emojis, one accent color per screen (the area's color), light and dark mode (ADR 0004).

## 13. Technical direction (to be confirmed in ADRs)

- Frontend: React + TypeScript (strict) + Vite, as a PWA. Local storage in IndexedDB.
- Backend: Spring Boot + PostgreSQL, Flyway migrations, OpenAPI contract.
- Content schema: Zod (or equivalent) validated in CI.
- Quality: GitHub Actions, Vitest, Testing Library, Playwright, JUnit, Testcontainers, JaCoCo, ESLint, Prettier, Spotless, SonarCloud, CodeQL, Dependabot, gitleaks, Trivy, Lighthouse CI, axe-core.
- Delivery: trunk-based development, short-lived branches, Pull Requests, squash merge, Conventional Commits.

## 14. Open questions

- ~~Spaced repetition algorithm~~: decided in ADR 0010 (Leitner-style intervals over calendar days). Still open: how it combines with adaptive difficulty.
- Speech recognition: does it work offline, and with what accuracy?
- Text-to-speech quality and whether to pre-generate audio.
- Hosting for frontend, backend and database.
- Content volume per area for version 1, and the first areas to produce (suggestion: Expressions and Verb tenses).
- Exact placement test design.

## 15. Glossary

- **Item:** a unit of knowledge (an expression, a rule, a word) that has its own mastery level.
- **Lesson intro:** the short pages shown before practice: idea, one page per item, summary.
- **Area / Section / Lesson:** see section 3.
- **Event log:** append-only record of every answer.
- **Mastery:** state of an item: new, learning, known, mastered.
