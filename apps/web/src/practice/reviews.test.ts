import { computeItemStates, type AnswerLike } from '@fluenture/lesson-engine';
import { describe, expect, it } from 'vitest';

import { testLesson } from '../test/lessonFixture';
import { testLesson2 } from '../test/lessonFixture2';
import { masteredItemIds, reviewCandidates } from './reviews';

const DAY = 86_400_000;
const answer = (itemId: string, correct: boolean, daysAgo: number): AnswerLike => ({
  itemIds: [itemId],
  correct,
  answeredAt: Date.now() - daysAgo * DAY,
});

describe('reviewCandidates', () => {
  const lessons = [testLesson, testLesson2];

  it('picks a "use" exercise from another lesson for each due item', () => {
    const states = computeItemStates([answer('en.test.went', false, 1)]);
    const due = [...states.values()];
    expect(reviewCandidates(due, lessons, testLesson.id, 'en').map((e) => e.id)).toEqual([
      'en.test.past-simple.ex-01',
    ]);
  });

  it('never reviews items of the current lesson or another language', () => {
    const due = [
      ...computeItemStates([
        answer('en.test.for', false, 1),
        answer('en.test.went', false, 1),
      ]).values(),
    ];
    expect(reviewCandidates(due, lessons, testLesson.id, 'en').map((e) => e.itemIds[0])).toEqual([
      'en.test.went',
    ]);
    expect(reviewCandidates(due, lessons, testLesson.id, 'it')).toEqual([]);
  });
});

describe('masteredItemIds', () => {
  it('lists the lesson items with four good days in a row', () => {
    const states = computeItemStates(
      [16, 15, 12, 5]
        .map((daysAgo) => answer('en.test.for', true, daysAgo))
        .concat(answer('en.test.since', true, 1)),
    );
    expect(masteredItemIds(testLesson, states)).toEqual(['en.test.for']);
  });
});
