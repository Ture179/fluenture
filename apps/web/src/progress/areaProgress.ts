import { AREAS, type Area } from '@fluenture/content-schema/areas';
import type { Lesson } from '@fluenture/content-schema';
import type { ItemState } from '@fluenture/lesson-engine';

/**
 * Progress per area (spec section 9): how many of the area's items are in each mastery
 * level. Derived from the item states, so from the event log. Pure.
 */

export interface AreaProgress {
  area: Area;
  total: number;
  notStarted: number;
  learning: number;
  known: number;
  mastered: number;
}

/** One entry per area with items in the language, in display order. */
export function areaProgress(
  lessons: Iterable<Lesson>,
  states: ReadonlyMap<string, ItemState>,
  language: string,
): AreaProgress[] {
  const itemsByArea = new Map<Area, Set<string>>();
  for (const lesson of lessons) {
    if (lesson.language !== language) continue;
    const ids = itemsByArea.get(lesson.area) ?? new Set<string>();
    for (const item of lesson.items) ids.add(item.id);
    itemsByArea.set(lesson.area, ids);
  }

  return AREAS.flatMap((area) => {
    const ids = itemsByArea.get(area);
    if (!ids || ids.size === 0) return [];
    const progress: AreaProgress = {
      area,
      total: ids.size,
      notStarted: 0,
      learning: 0,
      known: 0,
      mastered: 0,
    };
    for (const id of ids) {
      const mastery = states.get(id)?.mastery ?? 'new';
      if (mastery === 'new') progress.notStarted += 1;
      else progress[mastery] += 1;
    }
    return [progress];
  });
}
