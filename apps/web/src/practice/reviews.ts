import type { Exercise, Lesson, Phase } from '@fluenture/content-schema';
import type { ItemState } from '@fluenture/lesson-engine';

/**
 * Picks review exercises for due items from other lessons of the same language
 * (spec section 4, ADR 0010). Pure.
 */

/** For a review, "use" exercises come first: active recall without a blank page. */
const PHASE_PREFERENCE: readonly Phase[] = ['use', 'produce', 'recognize'];

export function reviewCandidates(
  due: readonly ItemState[],
  lessons: Iterable<Lesson>,
  currentLessonId: string,
  language: string,
): Exercise[] {
  const byItem = new Map<string, Exercise[]>();
  for (const lesson of lessons) {
    if (lesson.id === currentLessonId || lesson.language !== language) continue;
    for (const exercise of lesson.exercises) {
      for (const itemId of exercise.itemIds) {
        const list = byItem.get(itemId) ?? [];
        list.push(exercise);
        byItem.set(itemId, list);
      }
    }
  }
  return due.flatMap((state) => {
    const options = byItem.get(state.itemId) ?? [];
    const best = [...options].sort(
      (a, b) => PHASE_PREFERENCE.indexOf(a.phase) - PHASE_PREFERENCE.indexOf(b.phase),
    )[0];
    return best ? [best] : [];
  });
}

/** Ids of the lesson's items that the learner masters. */
export function masteredItemIds(lesson: Lesson, states: ReadonlyMap<string, ItemState>): string[] {
  return lesson.items.map((item) => item.id).filter((id) => states.get(id)?.mastery === 'mastered');
}
