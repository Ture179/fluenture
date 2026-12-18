import { z } from 'zod';

import { AREAS, BLANK } from './areas.ts';

export { BLANK };

/**
 * Content schema for lessons. See docs/adr/0003-content-format.md and
 * docs/adr/0005-lesson-intro-format.md.
 *
 * A lesson file holds an intro in pages, the items it teaches and a pool of exercises.
 * How many exercises a session shows (10 to 15) is decided at runtime by the
 * lesson composition engine, not by the content.
 */

export const SCHEMA_VERSION = 2;

/** At most this many items get their own intro page, so the intro has at most 7 pages. */
export const MAX_FOCUS_ITEMS = 5;

/** Stable identifiers. The answer event log references them, so they never change once published. */
export const idSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/,
    'must be lowercase letters and digits separated by "." or "-"',
  );

/** ISO 639-1 language code. Language is always data. */
export const languageCodeSchema = z.string().regex(/^[a-z]{2}$/, 'must be an ISO 639-1 code');

export const areaSchema = z.enum(AREAS);

export const phaseSchema = z.enum(['recognize', 'use', 'produce']);

const nonEmptyText = z.string().trim().min(1);

/** One-sentence reason shown after every answer, right or wrong. */
export const explanationSchema = nonEmptyText.max(240, 'must be one short sentence');

/** A typical mistake: the wrong sentence, the right one and why. */
export const mistakeSchema = z.strictObject({
  wrong: nonEmptyText,
  right: nonEmptyText,
  why: explanationSchema,
});

/** Example on an item page. `highlight` is the part of `text` shown highlighted. */
export const introExampleSchema = z.strictObject({
  text: nonEmptyText,
  translation: nonEmptyText,
  highlight: nonEmptyText,
});

/** One line of the idea page dialogue. `highlights` are parts of `text` shown highlighted. */
export const dialogueLineSchema = z.strictObject({
  speaker: nonEmptyText.max(20),
  text: nonEmptyText,
  translation: nonEmptyText,
  highlights: z.array(nonEmptyText).max(5).optional(),
});

const itemBase = {
  id: idSchema,
  kind: z.enum(['expression', 'rule', 'word']),
  /** The item in the target language, e.g. "for". */
  text: nonEmptyText,
  /** Short meaning in the instruction language, e.g. "cuánto dura". */
  meaning: nonEmptyText,
};

/** An item with its own intro page. All focus items of a lesson share the same sections. */
export const focusItemSchema = z.strictObject({
  ...itemBase,
  role: z.literal('focus'),
  /** One-line hint for the idea page, e.g. "un período: three years". */
  hint: nonEmptyText.max(80).optional(),
  /** Approximate pronunciation for Spanish speakers, e.g. "CHÍ-si" (ADR 0007). */
  pronunciation: nonEmptyText.max(60).optional(),
  /** What it is, in one or two sentences. */
  explanation: nonEmptyText.max(240),
  /** Words it usually goes with, e.g. "three years", "ages". */
  goesWith: z.array(nonEmptyText).min(1).max(6).optional(),
  examples: z.array(introExampleSchema).min(2).max(3),
  commonMistake: mistakeSchema.optional(),
});

/** An item without its own page, explained by the summary's key point. */
export const supportingItemSchema = z.strictObject({
  ...itemBase,
  role: z.literal('supporting'),
});

export const itemSchema = z.discriminatedUnion('role', [focusItemSchema, supportingItemSchema]);

export const introSchema = z.strictObject({
  /** First page: the problem the lesson solves, in the instruction language. */
  idea: z.strictObject({
    text: nonEmptyText.max(400),
    /** Optional mini dialogue that shows the items together in context (ADR 0007). */
    dialogue: z.array(dialogueLineSchema).min(2).max(8).optional(),
  }),
  summary: z.strictObject({
    /** Comparison table: each row has one value per focus item, in item order. */
    table: z
      .strictObject({
        rows: z
          .array(z.strictObject({ label: nonEmptyText, values: z.array(nonEmptyText).min(1) }))
          .min(1),
      })
      .optional(),
    /** What the focus items share. Lists the items it explains (supporting items). */
    keyPoint: z.strictObject({ text: nonEmptyText.max(300), itemIds: z.array(idSchema) }),
    commonMistake: mistakeSchema.optional(),
  }),
});

const exerciseBase = {
  id: idSchema,
  phase: phaseSchema,
  /** Items this exercise practices. Must reference items of the same lesson. */
  itemIds: z.array(idSchema).min(1),
  explanation: explanationSchema,
};

/** Pick the right option. Options are shuffled at runtime, so content never sets their order. */
export const multipleChoiceSchema = z.strictObject({
  ...exerciseBase,
  type: z.literal('multiple-choice'),
  prompt: nonEmptyText,
  answer: nonEmptyText,
  distractors: z.array(nonEmptyText).min(2).max(4),
});

/**
 * Fill in the blank. With distractors the learner chooses; without them the learner types.
 * acceptedAlternatives lists other answers that are also correct when typed.
 */
export const fillBlankSchema = z.strictObject({
  ...exerciseBase,
  type: z.literal('fill-blank'),
  instruction: nonEmptyText.optional(),
  sentence: nonEmptyText,
  answer: nonEmptyText,
  acceptedAlternatives: z.array(nonEmptyText).min(1).optional(),
  distractors: z.array(nonEmptyText).min(2).max(4).optional(),
});

export const exerciseSchema = z.discriminatedUnion('type', [multipleChoiceSchema, fillBlankSchema]);

export const lessonSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: idSchema,
  /** Language being learned. */
  language: languageCodeSchema,
  /** Language of instructions, rules and explanations. */
  instructionLanguage: languageCodeSchema,
  area: areaSchema,
  section: idSchema,
  title: nonEmptyText,
  intro: introSchema,
  items: z.array(itemSchema).min(1),
  exercises: z.array(exerciseSchema),
});

export type Item = z.infer<typeof itemSchema>;
export type FocusItem = z.infer<typeof focusItemSchema>;
export type SupportingItem = z.infer<typeof supportingItemSchema>;
export type Mistake = z.infer<typeof mistakeSchema>;
export type Intro = z.infer<typeof introSchema>;
export type DialogueLine = z.infer<typeof dialogueLineSchema>;
export type MultipleChoiceExercise = z.infer<typeof multipleChoiceSchema>;
export type FillBlankExercise = z.infer<typeof fillBlankSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Phase = z.infer<typeof phaseSchema>;

/** Section metadata, in <language>/<area>/<section>/_section.json (ADR 0006). */
export const SECTION_SCHEMA_VERSION = 1;

export const sectionSchema = z.strictObject({
  schemaVersion: z.literal(SECTION_SCHEMA_VERSION),
  id: idSchema,
  language: languageCodeSchema,
  area: areaSchema,
  title: nonEmptyText.max(60),
  /** Suggested order inside the area, starting at 1. Nothing is locked by it. */
  order: z.number().int().min(1),
});

export type Section = z.infer<typeof sectionSchema>;
export type { Area } from './areas.ts';

/** Situation lesson: a longer conversation at the end of a section (ADR 0008). */
export const SITUATION_SCHEMA_VERSION = 1;
export const MIN_SITUATION_TURNS = 4;
export const MAX_SITUATION_TURNS = 10;

export const situationStepSchema = z.discriminatedUnion('kind', [
  /** The other person speaks. */
  z.strictObject({
    kind: z.literal('line'),
    speaker: nonEmptyText.max(20),
    text: nonEmptyText,
    translation: nonEmptyText,
  }),
  /** The learner's turn: an ordinary exercise whose answer becomes their line. */
  z.strictObject({ kind: z.literal('turn'), exercise: exerciseSchema }),
]);

export const situationSchema = z.strictObject({
  schemaVersion: z.literal(SITUATION_SCHEMA_VERSION),
  id: idSchema,
  language: languageCodeSchema,
  instructionLanguage: languageCodeSchema,
  area: areaSchema,
  section: idSchema,
  title: nonEmptyText.max(60),
  /** The scene in one or two sentences, in the instruction language. */
  setting: nonEmptyText.max(200),
  steps: z.array(situationStepSchema).min(2),
});

export type SituationStep = z.infer<typeof situationStepSchema>;
export type Situation = z.infer<typeof situationSchema>;
