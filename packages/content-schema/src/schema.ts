import { z } from 'zod';

/**
 * Content schema for lessons. See docs/adr/0003-content-format.md.
 *
 * A lesson file holds a mini-lesson, the items it teaches and a pool of exercises.
 * How many exercises a session shows (10 to 15) is decided at runtime by the
 * lesson composition engine, not by the content.
 */

export const SCHEMA_VERSION = 1;

/** Stable identifiers. The answer event log references them, so they never change once published. */
export const idSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/,
    'must be lowercase letters and digits separated by "." or "-"',
  );

/** ISO 639-1 language code. Language is always data. */
export const languageCodeSchema = z.string().regex(/^[a-z]{2}$/, 'must be an ISO 639-1 code');

export const areaSchema = z.enum([
  'expressions',
  'verb-tenses',
  'sentence-structure',
  'pronunciation',
  'reading',
  'listening',
  'writing',
]);

export const phaseSchema = z.enum(['recognize', 'use', 'produce']);

const nonEmptyText = z.string().trim().min(1);

/** One-sentence reason shown after every answer, right or wrong. */
export const explanationSchema = nonEmptyText.max(240, 'must be one short sentence');

export const itemSchema = z.strictObject({
  id: idSchema,
  kind: z.enum(['expression', 'rule', 'word']),
  /** The item in the target language, e.g. "for + period of time". */
  text: nonEmptyText,
  /** Meaning or description in the instruction language. */
  meaning: nonEmptyText,
});

export const exampleSchema = z.strictObject({
  text: nonEmptyText,
  translation: nonEmptyText.optional(),
});

export const miniLessonSchema = z.strictObject({
  /** Examples first: 2 or 3 sentences. */
  examples: z.array(exampleSchema).min(2).max(3),
  /** The rule in one line. */
  rule: nonEmptyText.max(200),
  memoryHook: nonEmptyText.max(200).optional(),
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

export const BLANK = '___';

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
  miniLesson: miniLessonSchema,
  items: z.array(itemSchema).min(1),
  exercises: z.array(exerciseSchema),
});

export type Item = z.infer<typeof itemSchema>;
export type MultipleChoiceExercise = z.infer<typeof multipleChoiceSchema>;
export type FillBlankExercise = z.infer<typeof fillBlankSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Area = z.infer<typeof areaSchema>;
export type Phase = z.infer<typeof phaseSchema>;
