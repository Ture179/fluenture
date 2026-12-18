import { describe, expect, it } from 'vitest';

import { testLesson } from '../test/lessonFixture';
import { testLesson2 } from '../test/lessonFixture2';
import { DAY_MS, findConfusions } from './errorLog';
import type { AnswerRecord } from './practiceState';

const NOW = Date.parse('2026-06-15T12:00:00Z');

function wrong(
  exerciseId: string,
  itemId: string,
  response: string,
  daysAgo: number,
  correct = false,
): AnswerRecord {
  return {
    lessonId: 'x',
    language: 'en',
    exerciseId,
    exerciseType: 'multiple-choice',
    phase: 'use',
    itemIds: [itemId],
    response,
    correct,
    nearMiss: false,
    answeredAt: NOW - daysAgo * DAY_MS,
    responseTimeMs: 1000,
  };
}

const lessons = [testLesson, testLesson2];

describe('findConfusions', () => {
  it('groups the same confusion and counts it', () => {
    const answers = [1, 2, 3, 4, 5].map((d) =>
      wrong('en.test.for-since.ex-01', 'en.test.for', 'since', d),
    );
    expect(findConfusions(answers, lessons, NOW, 7)).toEqual([
      {
        itemId: 'en.test.for',
        itemText: 'for',
        expected: 'for',
        given: 'since',
        typed: false,
        count: 5,
        lastAt: NOW - DAY_MS,
        lessonId: 'en.test.for-since',
      },
    ]);
  });

  it('keeps different wrong answers apart, most frequent first', () => {
    const answers = [
      wrong('en.test.for-since.ex-01', 'en.test.for', 'during', 1),
      wrong('en.test.for-since.ex-01', 'en.test.for', 'since', 2),
      wrong('en.test.for-since.ex-01', 'en.test.for', 'since', 3),
    ];
    expect(findConfusions(answers, lessons, NOW, 7).map((c) => [c.given, c.count])).toEqual([
      ['since', 2],
      ['during', 1],
    ]);
  });

  it('only looks at the chosen period and at wrong answers', () => {
    const answers = [
      wrong('en.test.for-since.ex-01', 'en.test.for', 'since', 10),
      wrong('en.test.for-since.ex-01', 'en.test.for', 'for', 1, true),
    ];
    expect(findConfusions(answers, lessons, NOW, 7)).toEqual([]);
    expect(findConfusions(answers, lessons, NOW, 30)).toHaveLength(1);
  });

  it('marks typed answers and groups them regardless of case and apostrophes', () => {
    const answers = [
      wrong('en.test.for-since.ex-04', 'en.test.for', 'Swaped', 1),
      wrong('en.test.for-since.ex-04', 'en.test.for', 'swaped', 2),
    ];
    const [confusion] = findConfusions(answers, lessons, NOW, 7);
    expect(confusion).toMatchObject({
      typed: true,
      count: 2,
      given: 'Swaped',
      expected: 'swamped',
    });
  });

  it('ignores unknown exercises and empty responses', () => {
    const answers = [
      wrong('gone', 'en.test.for', 'since', 1),
      wrong('en.test.for-since.ex-01', 'en.test.for', ' ', 1),
    ];
    expect(findConfusions(answers, lessons, NOW, 7)).toEqual([]);
  });
});
