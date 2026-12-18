import type { Exercise } from '@fluenture/content-schema';
import { evaluateAnswer, type Evaluation, type SessionExercise } from '@fluenture/lesson-engine';

/**
 * State of a practice session, as a pure reducer: choosing or typing, checking, moving on.
 * Every check records an answer with the fields of the spec's answer event (section 8).
 */

export interface AnswerRecord {
  lessonId: string;
  /** Language being learned, so events of different languages never mix. */
  language: string;
  exerciseId: string;
  exerciseType: Exercise['type'];
  phase: Exercise['phase'];
  itemIds: string[];
  response: string;
  correct: boolean;
  nearMiss: boolean;
  /** Epoch milliseconds when the answer was checked. */
  answeredAt: number;
  responseTimeMs: number;
}

export interface PracticeState {
  index: number;
  choice: string | null;
  text: string;
  evaluation: Evaluation | null;
  answers: AnswerRecord[];
  /** When the current exercise was shown, to measure the response time. */
  shownAt: number;
}

export type PracticeAction =
  | { type: 'choose'; option: string }
  | { type: 'type'; text: string }
  | { type: 'check'; now: number }
  | { type: 'next'; now: number };

export function initialPracticeState(now: number): PracticeState {
  return { index: 0, choice: null, text: '', evaluation: null, answers: [], shownAt: now };
}

/** Typed exercises are fill-blanks without distractors; everything else has options. */
export function isTyped(entry: SessionExercise): boolean {
  return entry.options === undefined;
}

export function canCheck(state: PracticeState, entry: SessionExercise | undefined): boolean {
  if (!entry || state.evaluation) return false;
  return isTyped(entry) ? state.text.trim().length > 0 : state.choice !== null;
}

export interface PracticeContext {
  lessonId: string;
  language: string;
}

export function practiceReducer(
  session: readonly SessionExercise[],
  context: PracticeContext,
): (state: PracticeState, action: PracticeAction) => PracticeState {
  return (state, action) => {
    const entry = session[state.index];
    switch (action.type) {
      case 'choose':
        return state.evaluation ? state : { ...state, choice: action.option };
      case 'type':
        return state.evaluation ? state : { ...state, text: action.text };
      case 'check': {
        if (!entry || !canCheck(state, entry)) return state;
        const response = isTyped(entry) ? state.text : (state.choice ?? '');
        const evaluation = evaluateAnswer(
          entry.exercise,
          isTyped(entry) ? { kind: 'text', text: response } : { kind: 'choice', option: response },
        );
        const record: AnswerRecord = {
          lessonId: context.lessonId,
          language: context.language,
          exerciseId: entry.exercise.id,
          exerciseType: entry.exercise.type,
          phase: entry.exercise.phase,
          itemIds: entry.exercise.itemIds,
          response,
          correct: evaluation.correct,
          nearMiss: evaluation.nearMiss,
          answeredAt: action.now,
          responseTimeMs: Math.max(0, action.now - state.shownAt),
        };
        return { ...state, evaluation, answers: [...state.answers, record] };
      }
      case 'next':
        if (!state.evaluation) return state;
        return {
          ...state,
          index: state.index + 1,
          choice: null,
          text: '',
          evaluation: null,
          shownAt: action.now,
        };
    }
  };
}

/** Letter shown on each option, also its keyboard shortcut. */
export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E'];

export const ASK_CLAUDE_URL = 'https://claude.ai/new';

/** Opens a new Claude conversation with the question already written. */
export function askClaudeUrl(question: string): string {
  return `${ASK_CLAUDE_URL}?q=${encodeURIComponent(question)}`;
}
