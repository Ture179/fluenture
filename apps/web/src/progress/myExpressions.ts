import type { Area } from '@fluenture/content-schema/areas';
import type { FocusItem, Lesson } from '@fluenture/content-schema';
import type { ItemState, Mastery } from '@fluenture/lesson-engine';

import { findSection, type Catalog } from '../content/catalog';
import { focusItemsOf } from '../lesson/introPages';

/**
 * "My expressions" (spec section 9): every focus item the learner has answered at least
 * once, saved automatically. Derived from the item states, so nothing is stored. Pure.
 */

export interface SavedExpression {
  item: FocusItem;
  language: string;
  area: Area;
  section: string;
  sectionTitle: string;
  lessonId: string;
  mastery: Exclude<Mastery, 'new'>;
  lastDay: string;
}

/** Most recently practiced first, then alphabetically. */
export function savedExpressions(
  lessons: Iterable<Lesson>,
  catalog: Catalog,
  states: ReadonlyMap<string, ItemState>,
  language: string,
): SavedExpression[] {
  const saved: SavedExpression[] = [];
  for (const lesson of lessons) {
    if (lesson.language !== language) continue;
    for (const item of focusItemsOf(lesson)) {
      const state = states.get(item.id);
      if (!state || state.mastery === 'new') continue;
      saved.push({
        item,
        language,
        area: lesson.area,
        section: lesson.section,
        sectionTitle:
          findSection(catalog, language, lesson.area, lesson.section)?.title ?? lesson.section,
        lessonId: lesson.id,
        mastery: state.mastery,
        lastDay: state.lastDay,
      });
    }
  }
  return saved.sort(
    (a, b) => b.lastDay.localeCompare(a.lastDay) || a.item.text.localeCompare(b.item.text),
  );
}

/** Lower case without accents, so "queja" finds "quejarme" and "cancion" finds "canción". */
export function foldForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/** Expressions whose text, meaning or hint contain the query. */
export function searchExpressions(
  expressions: readonly SavedExpression[],
  query: string,
): SavedExpression[] {
  const needle = foldForSearch(query);
  if (needle === '') return [...expressions];
  return expressions.filter(({ item }) =>
    [item.text, item.meaning, item.hint ?? ''].some((field) =>
      foldForSearch(field).includes(needle),
    ),
  );
}
