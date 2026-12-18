import type { Exercise } from '@fluenture/content-schema';
import { normalizeAnswer } from '@fluenture/content-schema/normalize';

/**
 * Answer evaluation (spec section 4, CLAUDE.md quality rules): pure and unit tested.
 * The same normalization is used by the content validator, so a distractor the validator
 * accepts as different can never be evaluated as correct here.
 */

export type LearnerResponse = { kind: 'choice'; option: string } | { kind: 'text'; text: string };

export interface Evaluation {
  correct: boolean;
  /** The answer to show as right, as written in the content. */
  expected: string;
  /** Wrong, but one letter away from an accepted answer ("swaped" for "swamped"). */
  nearMiss: boolean;
}

/** Below this length a one-letter difference is usually another word ("for" and "fur"). */
export const NEAR_MISS_MIN_LENGTH = 5;

/** Every answer that counts as correct: the answer and, for fill-blank, its alternatives. */
export function acceptedAnswers(exercise: Exercise): string[] {
  if (exercise.type === 'fill-blank')
    return [exercise.answer, ...(exercise.acceptedAlternatives ?? [])];
  return [exercise.answer];
}

/** Edit distance with an early exit: true when `a` and `b` differ by exactly one edit. */
export function isOneEditAway(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  edits += a.length - i + (b.length - j);
  return edits === 1;
}

export function evaluateAnswer(exercise: Exercise, response: LearnerResponse): Evaluation {
  const given = normalizeAnswer(response.kind === 'choice' ? response.option : response.text);
  const accepted = acceptedAnswers(exercise).map(normalizeAnswer);

  const correct = given.length > 0 && accepted.includes(given);
  const nearMiss =
    !correct &&
    response.kind === 'text' &&
    given.length > 0 &&
    accepted.some(
      (answer) => answer.length >= NEAR_MISS_MIN_LENGTH && isOneEditAway(answer, given),
    );

  return { correct, expected: exercise.answer, nearMiss };
}
