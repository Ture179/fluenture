import { BLANK, type Exercise, type Lesson, type Phase } from '../schema.ts';
import { normalizeAnswer } from './normalize.ts';
import { issue, type ContentIssue } from './types.ts';

export { normalizeAnswer };

/**
 * Content quality rules that the schema alone cannot express.
 * Every rule is a pure function: (lesson, file) -> issues.
 */

/** Minimum exercises per phase, so a session of the minimum length can always be composed. */
export const MIN_EXERCISES_PER_PHASE: Readonly<Record<Phase, number>> = {
  recognize: 3,
  use: 4,
  produce: 3,
};

/**
 * Maximum share of choice exercises where the answer is strictly the longest option.
 * With 3 to 5 options, an unbiased lesson sits around 20 to 33 percent.
 */
export const MAX_LONGEST_ANSWER_RATIO = 0.5;
/** Below this many choice exercises the ratio is not meaningful. */
export const MIN_CHOICE_EXERCISES_FOR_LENGTH_CHECK = 4;

function choiceOptions(exercise: Exercise): { answer: string; distractors: string[] } | undefined {
  if (exercise.type === 'multiple-choice') return exercise;
  if (exercise.distractors) return { answer: exercise.answer, distractors: exercise.distractors };
  return undefined;
}

/** An exercise and where it lives in its file, so rules work for lessons and situations alike. */
export interface ExerciseAt {
  exercise: Exercise;
  path: (string | number)[];
}

export function lessonExercises(lesson: Lesson): ExerciseAt[] {
  return lesson.exercises.map((exercise, index) => ({ exercise, path: ['exercises', index] }));
}

/** Exactly one correct answer: no distractor equals the answer or an accepted alternative, and no duplicates. */
export function checkSingleCorrectAnswer(lesson: Lesson, file: string): ContentIssue[] {
  return singleCorrectAnswer(lessonExercises(lesson), file);
}

export function singleCorrectAnswer(
  exercises: readonly ExerciseAt[],
  file: string,
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  exercises.forEach(({ exercise, path: at }) => {
    const options = choiceOptions(exercise);
    if (!options) return;
    const correct = new Set([normalizeAnswer(options.answer)]);
    if (exercise.type === 'fill-blank') {
      for (const alt of exercise.acceptedAlternatives ?? []) correct.add(normalizeAnswer(alt));
    }
    const seen = new Set<string>();
    options.distractors.forEach((distractor, dIndex) => {
      const normalized = normalizeAnswer(distractor);
      const path = [...at, 'distractors', dIndex];
      if (correct.has(normalized)) {
        issues.push(issue(file, path, `distractor "${distractor}" is also a correct answer`));
      } else if (seen.has(normalized)) {
        issues.push(issue(file, path, `distractor "${distractor}" is repeated`));
      }
      seen.add(normalized);
    });
  });
  return issues;
}

/** Fill-blank sentences contain the blank marker exactly once. */
export function checkBlankMarker(lesson: Lesson, file: string): ContentIssue[] {
  return blankMarker(lessonExercises(lesson), file);
}

export function blankMarker(exercises: readonly ExerciseAt[], file: string): ContentIssue[] {
  const issues: ContentIssue[] = [];
  exercises.forEach(({ exercise, path }) => {
    if (exercise.type !== 'fill-blank') return;
    const count = exercise.sentence.split(BLANK).length - 1;
    if (count !== 1) {
      issues.push(
        issue(
          file,
          [...path, 'sentence'],
          `must contain "${BLANK}" exactly once (found ${String(count)})`,
        ),
      );
    }
  });
  return issues;
}

/** Produce-phase exercises have no options: the learner types or says the answer. */
export function checkProducePhaseHasNoOptions(lesson: Lesson, file: string): ContentIssue[] {
  return producePhaseHasNoOptions(lessonExercises(lesson), file);
}

export function producePhaseHasNoOptions(
  exercises: readonly ExerciseAt[],
  file: string,
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  exercises.forEach(({ exercise, path }) => {
    if (exercise.phase === 'produce' && choiceOptions(exercise)) {
      issues.push(
        issue(
          file,
          path,
          'produce-phase exercises must not offer options (use fill-blank without distractors)',
        ),
      );
    }
  });
  return issues;
}

/** Enough exercises in each phase to compose a session. */
export function checkPhaseCoverage(lesson: Lesson, file: string): ContentIssue[] {
  const counts: Record<Phase, number> = { recognize: 0, use: 0, produce: 0 };
  for (const exercise of lesson.exercises) counts[exercise.phase] += 1;
  return (Object.keys(MIN_EXERCISES_PER_PHASE) as Phase[])
    .filter((phase) => counts[phase] < MIN_EXERCISES_PER_PHASE[phase])
    .map((phase) =>
      issue(
        file,
        ['exercises'],
        `needs at least ${String(MIN_EXERCISES_PER_PHASE[phase])} "${phase}" exercises (found ${String(counts[phase])})`,
      ),
    );
}

/** Exercises reference existing items of the lesson, and every item is practiced at least once. */
export function checkItemReferences(lesson: Lesson, file: string): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const itemIds = new Set(lesson.items.map((item) => item.id));
  const used = new Set<string>();
  lesson.exercises.forEach((exercise, index) => {
    exercise.itemIds.forEach((itemId, iIndex) => {
      used.add(itemId);
      if (!itemIds.has(itemId)) {
        issues.push(
          issue(
            file,
            ['exercises', index, 'itemIds', iIndex],
            `unknown item "${itemId}" (not in this lesson's items)`,
          ),
        );
      }
    });
  });
  lesson.items.forEach((item, index) => {
    if (!used.has(item.id)) {
      issues.push(
        issue(file, ['items', index], `item "${item.id}" is not practiced by any exercise`),
      );
    }
  });
  return issues;
}

/** The correct answer must not give itself away by usually being the longest option. */
export function checkAnswerLengthBias(lesson: Lesson, file: string): ContentIssue[] {
  return answerLengthBias(lessonExercises(lesson), file, ['exercises']);
}

export function answerLengthBias(
  exercises: readonly ExerciseAt[],
  file: string,
  path: (string | number)[],
): ContentIssue[] {
  let choiceCount = 0;
  let longestCount = 0;
  for (const { exercise } of exercises) {
    const options = choiceOptions(exercise);
    if (!options) continue;
    choiceCount += 1;
    const answerLength = options.answer.length;
    if (options.distractors.every((d) => d.length < answerLength)) longestCount += 1;
  }
  if (choiceCount < MIN_CHOICE_EXERCISES_FOR_LENGTH_CHECK) return [];
  const ratio = longestCount / choiceCount;
  if (ratio <= MAX_LONGEST_ANSWER_RATIO) return [];
  return [
    issue(
      file,
      path,
      `the answer is the longest option in ${String(longestCount)} of ${String(choiceCount)} choice exercises (max ${String(MAX_LONGEST_ANSWER_RATIO * 100)}%)`,
    ),
  ];
}

export const lessonRules = [
  checkSingleCorrectAnswer,
  checkBlankMarker,
  checkProducePhaseHasNoOptions,
  checkPhaseCoverage,
  checkItemReferences,
  checkAnswerLengthBias,
];
