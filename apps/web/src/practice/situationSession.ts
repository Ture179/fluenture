import type { Exercise, Situation } from '@fluenture/content-schema';
import { BLANK } from '@fluenture/content-schema/areas';
import { seededRandom, shuffle, type SessionExercise } from '@fluenture/lesson-engine';

/**
 * Situation lessons (ADR 0008): the script is fixed, so turns keep their order; only the
 * options of each turn are shuffled. Pure.
 */

export function situationSession(situation: Situation, seed: number): SessionExercise[] {
  const random = seededRandom(seed);
  return situation.steps.flatMap((step) => {
    if (step.kind !== 'turn') return [];
    const { exercise } = step;
    const distractors = exercise.distractors;
    return [
      distractors
        ? { exercise, options: shuffle([exercise.answer, ...distractors], random) }
        : { exercise },
    ];
  });
}

/** The learner's line after a turn: the expected answer, so the conversation stays coherent. */
export function learnerLine(exercise: Exercise): string {
  if (exercise.type === 'multiple-choice') return exercise.answer;
  return exercise.sentence.replace(BLANK, exercise.answer);
}

export type ConversationLine =
  | { kind: 'other'; speaker: string; text: string; translation: string }
  | { kind: 'mine'; text: string };

/**
 * What the conversation shows when the learner is at turn `turnIndex` (0-based): every line
 * before that turn, with earlier turns shown as the learner's own lines. When every turn is
 * done, the whole script.
 */
export function visibleConversation(situation: Situation, turnIndex: number): ConversationLine[] {
  const lines: ConversationLine[] = [];
  let turns = 0;
  for (const step of situation.steps) {
    if (step.kind === 'line') {
      lines.push({
        kind: 'other',
        speaker: step.speaker,
        text: step.text,
        translation: step.translation,
      });
      continue;
    }
    if (turns === turnIndex) break;
    lines.push({ kind: 'mine', text: learnerLine(step.exercise) });
    turns += 1;
  }
  return lines;
}
