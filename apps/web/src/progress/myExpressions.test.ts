import type { ItemState, Mastery } from '@fluenture/lesson-engine';
import { describe, expect, it } from 'vitest';

import { testCatalog } from '../test/catalogFixture';
import { testLesson } from '../test/lessonFixture';
import { testLesson2 } from '../test/lessonFixture2';
import { foldForSearch, savedExpressions, searchExpressions } from './myExpressions';

function state(itemId: string, mastery: Mastery, lastDay: string): [string, ItemState] {
  return [itemId, { itemId, mastery, goodDays: 0, lastDay, dueDay: '', answers: 1, mistakes: 0 }];
}

const lessons = [testLesson, testLesson2];

describe('savedExpressions', () => {
  it('saves every practiced focus item, most recent first, with its section and mastery', () => {
    const states = new Map([
      state('en.test.for', 'known', '2026-01-01'),
      state('en.test.went', 'learning', '2026-01-05'),
      state('en.test.pp', 'mastered', '2026-01-09'),
    ]);
    const saved = savedExpressions(lessons, testCatalog, states, 'en');

    expect(saved.map((entry) => entry.item.text)).toEqual(['went', 'for']);
    expect(saved[1]).toMatchObject({
      sectionTitle: 'For y since',
      lessonId: 'en.test.for-since',
      mastery: 'known',
    });
  });

  it('saves nothing before any answer', () => {
    expect(savedExpressions(lessons, testCatalog, new Map(), 'en')).toEqual([]);
  });
});

describe('searchExpressions', () => {
  const saved = savedExpressions(
    lessons,
    testCatalog,
    new Map([
      state('en.test.for', 'known', '2026-01-01'),
      state('en.test.since', 'known', '2026-01-01'),
      state('en.test.went', 'learning', '2026-01-01'),
    ]),
    'en',
  );
  const texts = (query: string) => searchExpressions(saved, query).map((entry) => entry.item.text);

  it('finds by the expression, its meaning or its hint, ignoring case and accents', () => {
    expect(texts('WENT')).toEqual(['went']);
    expect(texts('cuanto dura')).toEqual(['for']);
    expect(texts('periodo')).toEqual(['for']);
  });

  it('lists everything for an empty query', () => {
    expect(texts('  ')).toHaveLength(3);
  });

  it('folds accents and case', () => {
    expect(foldForSearch(' Canción ')).toBe('cancion');
  });
});
