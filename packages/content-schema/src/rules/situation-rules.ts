import { MAX_SITUATION_TURNS, MIN_SITUATION_TURNS, type Situation } from '../schema.ts';
import {
  answerLengthBias,
  blankMarker,
  producePhaseHasNoOptions,
  singleCorrectAnswer,
  type ExerciseAt,
} from './lesson-rules.ts';
import { issue, type ContentIssue } from './types.ts';

/** Rules for a Situation file on its own (ADR 0008). Cross-file rules live in validate.ts. */

export function situationExercises(situation: Situation): ExerciseAt[] {
  return situation.steps.flatMap((step, index) =>
    step.kind === 'turn' ? [{ exercise: step.exercise, path: ['steps', index, 'exercise'] }] : [],
  );
}

export function checkTurnCount(situation: Situation, file: string): ContentIssue[] {
  const turns = situationExercises(situation).length;
  if (turns >= MIN_SITUATION_TURNS && turns <= MAX_SITUATION_TURNS) return [];
  return [
    issue(
      file,
      ['steps'],
      `needs between ${String(MIN_SITUATION_TURNS)} and ${String(MAX_SITUATION_TURNS)} turns (found ${String(turns)})`,
    ),
  ];
}

/** The same exercise rules as lessons: one correct answer, one blank, no options when producing, no length bias. */
export function checkTurnExercises(situation: Situation, file: string): ContentIssue[] {
  const exercises = situationExercises(situation);
  return [
    ...singleCorrectAnswer(exercises, file),
    ...blankMarker(exercises, file),
    ...producePhaseHasNoOptions(exercises, file),
    ...answerLengthBias(exercises, file, ['steps']),
  ];
}

export const situationRules = [checkTurnCount, checkTurnExercises];
