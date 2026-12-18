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

export interface ReviewOverview {
  /** Review exercises for today's due items, most urgent first. */
  candidates: Exercise[];
  dueCount: number;
  counts: { learning: number; known: number; mastered: number };
  /** Next day something will be due, when nothing is due today. */
  nextDueDay: string | null;
}

/** What the Review tab shows: what is due today and how the learner's items are doing. */
export function reviewOverview(
  states: ReadonlyMap<string, ItemState>,
  lessons: Iterable<Lesson>,
  language: string,
  today: string,
): ReviewOverview {
  const languageLessons = [...lessons].filter((lesson) => lesson.language === language);
  const itemIds = new Set(languageLessons.flatMap((lesson) => lesson.items.map((item) => item.id)));
  const own = [...states.values()].filter((state) => itemIds.has(state.itemId));
  const due = own
    .filter((state) => state.dueDay <= today)
    .sort((a, b) => a.dueDay.localeCompare(b.dueDay) || a.itemId.localeCompare(b.itemId));
  const counts = { learning: 0, known: 0, mastered: 0 };
  for (const state of own) if (state.mastery !== 'new') counts[state.mastery] += 1;
  const upcoming = own
    .map((state) => state.dueDay)
    .filter((day) => day > today)
    .sort();
  return {
    candidates: reviewCandidates(due, languageLessons, '', language),
    dueCount: due.length,
    counts,
    nextDueDay: due.length === 0 ? (upcoming[0] ?? null) : null,
  };
}
