import type { Exercise, Item, Lesson } from '@fluenture/content-schema';
import { normalizeAnswer } from '@fluenture/content-schema/normalize';

import type { AnswerRecord } from './practiceState';

/**
 * Error log (spec section 8): recurring confusions found in wrong answers, such as
 * "chose since instead of for 5 times this week". Pure.
 */

export interface Confusion {
  itemId: string;
  itemText: string;
  /** Answer that was expected, as written in the content. */
  expected: string;
  /** What the learner chose or typed, as they gave it the last time. */
  given: string;
  typed: boolean;
  count: number;
  lastAt: number;
  /** Lesson that teaches the item, to practice it again. */
  lessonId: string;
}

export const DAY_MS = 86_400_000;

export function findConfusions(
  answers: readonly AnswerRecord[],
  lessons: Iterable<Lesson>,
  now: number,
  days: number,
): Confusion[] {
  const exercises = new Map<string, Exercise>();
  const items = new Map<string, { item: Item; lessonId: string }>();
  for (const lesson of lessons) {
    for (const exercise of lesson.exercises) exercises.set(exercise.id, exercise);
    for (const item of lesson.items) items.set(item.id, { item, lessonId: lesson.id });
  }

  const since = now - days * DAY_MS;
  const groups = new Map<string, Confusion>();
  for (const answer of answers) {
    if (answer.correct || answer.answeredAt < since || answer.response.trim() === '') continue;
    const exercise = exercises.get(answer.exerciseId);
    if (!exercise) continue;
    for (const itemId of answer.itemIds) {
      const known = items.get(itemId);
      if (!known) continue;
      const key = `${itemId}|${normalizeAnswer(exercise.answer)}|${normalizeAnswer(answer.response)}`;
      const group = groups.get(key);
      if (group) {
        group.count += 1;
        if (answer.answeredAt >= group.lastAt) {
          group.lastAt = answer.answeredAt;
          group.given = answer.response;
        }
      } else {
        groups.set(key, {
          itemId,
          itemText: known.item.text,
          expected: exercise.answer,
          given: answer.response,
          typed: exercise.type === 'fill-blank' && !exercise.distractors,
          count: 1,
          lastAt: answer.answeredAt,
          lessonId: known.lessonId,
        });
      }
    }
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || b.lastAt - a.lastAt);
}
