import type { Exercise } from '@fluenture/content-schema';
import { BLANK } from '@fluenture/content-schema/areas';

/** The text a learner reads for an exercise, used for "Tengo una duda". */
export function exerciseText(exercise: Exercise): string {
  if (exercise.type === 'multiple-choice') return exercise.prompt;
  return [exercise.instruction, exercise.sentence].filter(Boolean).join(' ');
}

/** Splits a fill-blank sentence around its blank. */
export function splitSentence(sentence: string): { before: string; after: string } {
  const index = sentence.indexOf(BLANK);
  if (index === -1) return { before: sentence, after: '' };
  return { before: sentence.slice(0, index), after: sentence.slice(index + BLANK.length) };
}
