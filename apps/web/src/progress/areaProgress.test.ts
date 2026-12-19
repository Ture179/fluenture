import type { ItemState, Mastery } from '@fluenture/lesson-engine';
import { describe, expect, it } from 'vitest';

import { testLesson } from '../test/lessonFixture';
import { testLesson2 } from '../test/lessonFixture2';
import { areaProgress } from './areaProgress';

function state(itemId: string, mastery: Mastery): [string, ItemState] {
  return [
    itemId,
    { itemId, mastery, goodDays: 0, lastDay: '', dueDay: '', answers: 1, mistakes: 0 },
  ];
}

const expressionsLesson = {
  ...testLesson2,
  id: 'en.test.expr',
  area: 'expressions' as const,
  items: testLesson2.items.map((item) => ({ ...item, id: 'en.test.no-way' })),
};

describe('areaProgress', () => {
  it('counts every item of the area once per mastery level', () => {
    const states = new Map([
      state('en.test.for', 'mastered'),
      state('en.test.since', 'known'),
      state('en.test.went', 'learning'),
    ]);
    expect(areaProgress([testLesson, testLesson2], states, 'en')).toEqual([
      { area: 'verb-tenses', total: 4, notStarted: 1, learning: 1, known: 1, mastered: 1 },
    ]);
  });

  it('lists areas in display order and leaves out areas without items', () => {
    const result = areaProgress([testLesson, expressionsLesson], new Map(), 'en');
    expect(result.map((entry) => entry.area)).toEqual(['expressions', 'verb-tenses']);
    expect(result[0]).toMatchObject({ total: 1, notStarted: 1 });
  });

  it('ignores lessons of other languages', () => {
    expect(areaProgress([{ ...testLesson, language: 'it' }], new Map(), 'en')).toEqual([]);
  });
});
