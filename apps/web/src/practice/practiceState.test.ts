import { composeSession } from '@fluenture/lesson-engine';
import { describe, expect, it } from 'vitest';

import { testLesson } from '../test/lessonFixture';
import { askClaudeUrl, canCheck, initialPracticeState, practiceReducer } from './practiceState';

const session = composeSession(testLesson.exercises, { seed: 1 });
const reduce = practiceReducer(session, { lessonId: testLesson.id, language: 'en' });
const start = initialPracticeState(1000);

describe('practiceReducer', () => {
  it('starts on the first exercise with nothing chosen', () => {
    expect(start).toMatchObject({
      index: 0,
      choice: null,
      text: '',
      evaluation: null,
      answers: [],
    });
    expect(canCheck(start, session[0])).toBe(false);
  });

  it('checks a chosen option and records the answer with its response time', () => {
    const chosen = reduce(start, { type: 'choose', option: 'for' });
    expect(canCheck(chosen, session[0])).toBe(true);

    const checked = reduce(chosen, { type: 'check', now: 4500 });
    expect(checked.evaluation).toEqual({ correct: true, expected: 'for', nearMiss: false });
    expect(checked.answers).toEqual([
      {
        lessonId: 'en.test.for-since',
        language: 'en',
        exerciseId: 'en.test.for-since.ex-01',
        exerciseType: 'multiple-choice',
        phase: 'recognize',
        itemIds: ['en.test.for'],
        response: 'for',
        correct: true,
        nearMiss: false,
        answeredAt: 4500,
        responseTimeMs: 3500,
      },
    ]);
  });

  it('ignores checking without an answer, and changes after checking', () => {
    expect(reduce(start, { type: 'check', now: 2000 })).toBe(start);
    const checked = reduce(reduce(start, { type: 'choose', option: 'since' }), {
      type: 'check',
      now: 2000,
    });
    expect(reduce(checked, { type: 'choose', option: 'for' }).choice).toBe('since');
    expect(reduce(checked, { type: 'check', now: 3000 }).answers).toHaveLength(1);
  });

  it('moves on only after checking, and resets the answer', () => {
    expect(reduce(start, { type: 'next', now: 2000 })).toBe(start);
    const checked = reduce(reduce(start, { type: 'choose', option: 'since' }), {
      type: 'check',
      now: 2000,
    });
    const next = reduce(checked, { type: 'next', now: 2500 });
    expect(next).toMatchObject({
      index: 1,
      choice: null,
      text: '',
      evaluation: null,
      shownAt: 2500,
    });
    expect(next.answers).toHaveLength(1);
  });

  it('evaluates typed answers as text', () => {
    const typedIndex = session.findIndex(
      (entry) => entry.exercise.id === 'en.test.for-since.ex-03',
    );
    const atTyped = { ...start, index: typedIndex };
    expect(canCheck(reduce(atTyped, { type: 'type', text: '   ' }), session[typedIndex])).toBe(
      false,
    );
    const checked = reduce(reduce(atTyped, { type: 'type', text: '’ve lived' }), {
      type: 'check',
      now: 2000,
    });
    expect(checked.evaluation?.correct).toBe(true);
    expect(checked.answers[0]?.response).toBe('’ve lived');
  });
});

describe('askClaudeUrl', () => {
  it('opens a new conversation with the question encoded', () => {
    expect(askClaudeUrl('¿Por qué "for"?\nGracias')).toBe(
      'https://claude.ai/new?q=%C2%BFPor%20qu%C3%A9%20%22for%22%3F%0AGracias',
    );
  });
});
