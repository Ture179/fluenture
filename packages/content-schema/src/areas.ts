/**
 * Areas of the app (spec section 3), in display order. Plain data without Zod, so the
 * web app can import it (`@fluenture/content-schema/areas`) without bundling the validator.
 */
export const AREAS = [
  'expressions',
  'verb-tenses',
  'vocabulary',
  'sentence-structure',
  'pronunciation',
  'reading',
  'listening',
  'writing',
] as const;

export type Area = (typeof AREAS)[number];

/** File name of the section metadata inside each section folder. */
export const SECTION_FILE = '_section.json';

/** Blank marker in fill-blank sentences. */
export const BLANK = '___';

/** File name of the optional Situation lesson at the end of a section (ADR 0008). */
export const SITUATION_FILE = '_situation.json';
