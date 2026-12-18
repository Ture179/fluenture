import type { FocusItem, Lesson } from '@fluenture/content-schema';

/**
 * Pages of the lesson intro (ADR 0005): idea, one page per focus item, summary.
 * Pure, so the same order is used by the screens and by any later "Apuntes" view.
 */
export type IntroPage =
  | { kind: 'idea' }
  | { kind: 'item'; item: FocusItem; position: number; total: number }
  | { kind: 'summary' };

export function focusItemsOf(lesson: Lesson): FocusItem[] {
  return lesson.items.filter((item): item is FocusItem => item.role === 'focus');
}

export function buildIntroPages(lesson: Lesson): IntroPage[] {
  const focus = focusItemsOf(lesson);
  return [
    { kind: 'idea' },
    ...focus.map((item, index) => ({
      kind: 'item' as const,
      item,
      position: index + 1,
      total: focus.length,
    })),
    { kind: 'summary' },
  ];
}

/** Keeps a requested page number (1-based, from the URL) inside the intro. */
export function clampPage(page: number, pageCount: number): number {
  if (!Number.isInteger(page) || page < 1) return 1;
  return Math.min(page, pageCount);
}
