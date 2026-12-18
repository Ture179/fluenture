import { describe, expect, it } from 'vitest';

import { testLesson } from '../test/lessonFixture';
import type { AnswerRecord } from './practiceState';
import { summarize, summaryTier } from './summary';

function answer(itemIds: string[], correct: boolean): AnswerRecord {
  return {
    lessonId: testLesson.id,
    language: 'en',
    exerciseId: 'ex',
    exerciseType: 'multiple-choice',
    phase: 'recognize',
    itemIds,
    response: 'x',
    correct,
    nearMiss: false,
    answeredAt: 0,
    responseTimeMs: 0,
  };
}

describe('summaryTier', () => {
  it.each([
    [10, 10, 'excellent'],
    [9, 10, 'excellent'],
    [8, 10, 'good'],
    [6, 10, 'good'],
    [5, 10, 'start'],
    [0, 10, 'start'],
    [0, 0, 'start'],
  ] as const)('%i of %i is %s', (correct, total, tier) => {
    expect(summaryTier(correct, total)).toBe(tier);
  });
});

describe('summarize', () => {
  it('counts the score and lists missed items once, in the order they went wrong', () => {
    const summary = summarize(
      [
        answer(['en.test.for'], true),
        answer(['en.test.since'], false),
        answer(['en.test.pp', 'en.test.since'], false),
        answer(['en.test.since'], false),
      ],
      testLesson.items,
    );
    expect(summary.correct).toBe(1);
    expect(summary.total).toBe(4);
    expect(summary.tier).toBe('start');
    expect(summary.toReview).toEqual([
      { id: 'en.test.since', text: 'since', meaning: 'desde cuándo' },
      { id: 'en.test.pp', text: 'present perfect', meaning: 'algo que sigue' },
    ]);
  });

  it('has nothing to review when every answer is right', () => {
    const summary = summarize([answer(['en.test.for'], true)], testLesson.items);
    expect(summary).toEqual({ correct: 1, total: 1, tier: 'excellent', toReview: [] });
  });

  it('ignores ids that are not items of the lesson', () => {
    expect(summarize([answer(['en.other'], false)], testLesson.items).toReview).toEqual([]);
  });
});
