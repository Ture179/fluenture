import type { FocusItem, Lesson } from '@fluenture/content-schema';
import { describe, expect, it } from 'vitest';

import { testLesson } from '../test/lessonFixture';
import { buildIntroPages, clampPage } from './introPages';

describe('buildIntroPages', () => {
  it('has idea, one page per focus item and summary', () => {
    const pages = buildIntroPages(testLesson);
    expect(
      pages.map((page) => (page.kind === 'item' ? `item:${page.item.text}` : page.kind)),
    ).toEqual(['idea', 'item:for', 'item:since', 'summary']);
  });

  it('skips supporting items and numbers focus items', () => {
    const pages = buildIntroPages(testLesson).filter((page) => page.kind === 'item');
    expect(pages.map((page) => [page.position, page.total])).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });

  it('grows with the number of focus items', () => {
    const first = testLesson.items[0] as FocusItem;
    const lesson: Lesson = {
      ...testLesson,
      items: [...testLesson.items, { ...first, id: 'en.test.during', text: 'during' }],
    };
    expect(buildIntroPages(lesson)).toHaveLength(5);
  });
});

describe('clampPage', () => {
  it.each([
    [1, 4, 1],
    [3, 4, 3],
    [9, 4, 4],
    [0, 4, 1],
    [-2, 4, 1],
    [2.5, 4, 1],
  ])('page %s of %s is %s', (page, count, expected) => {
    expect(clampPage(page, count)).toBe(expected);
  });
});
