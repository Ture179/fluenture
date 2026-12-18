import type { Exercise } from '@fluenture/content-schema';
import { describe, expect, it } from 'vitest';

import { acceptedAnswers, evaluateAnswer, isOneEditAway } from '../src/evaluate.ts';

const base: Pick<Exercise, 'id' | 'phase' | 'itemIds' | 'explanation'> = {
  id: 'en.test.ex-01',
  phase: 'produce',
  itemIds: ['en.test.item'],
  explanation: 'Because.',
};

const typed: Exercise = {
  ...base,
  type: 'fill-blank',
  sentence: 'We ___ here since 2020.',
  answer: 'have lived',
  acceptedAlternatives: ["'ve lived", 'have been living'],
};

const swamped: Exercise = {
  ...base,
  type: 'fill-blank',
  sentence: "I'm ___ this week.",
  answer: 'swamped',
};

const choice: Exercise = {
  ...base,
  phase: 'recognize',
  type: 'multiple-choice',
  prompt: 'Pick one',
  answer: 'since',
  distractors: ['for', 'during', 'from'],
};

const text = (value: string) => ({ kind: 'text', text: value }) as const;
const option = (value: string) => ({ kind: 'choice', option: value }) as const;

describe('evaluateAnswer: typed answers', () => {
  it.each([
    ['have lived'],
    ['Have Lived'],
    ['  have   lived  '],
    ['have lived.'],
    ["'ve lived"],
    ['’ve lived'],
    ['have been living!'],
  ])('accepts %j', (value) => {
    expect(evaluateAnswer(typed, text(value))).toEqual({
      correct: true,
      expected: 'have lived',
      nearMiss: false,
    });
  });

  it.each([['lived'], ['has lived'], ['live'], ['have live here']])('rejects %j', (value) => {
    expect(evaluateAnswer(typed, text(value)).correct).toBe(false);
  });

  it('rejects an empty or blank answer, without calling it a near miss', () => {
    expect(evaluateAnswer(typed, text(''))).toEqual({
      correct: false,
      expected: 'have lived',
      nearMiss: false,
    });
    expect(evaluateAnswer(typed, text('   ')).nearMiss).toBe(false);
  });

  it('always reports the answer as written in the content', () => {
    expect(evaluateAnswer(typed, text('nope')).expected).toBe('have lived');
  });
});

describe('evaluateAnswer: near misses', () => {
  it.each([
    ['swaped', 'one letter missing'],
    ['swammped', 'one letter extra'],
    ['swanped', 'one letter changed'],
  ])('%j is incorrect but a near miss (%s)', (value) => {
    expect(evaluateAnswer(swamped, text(value))).toEqual({
      correct: false,
      expected: 'swamped',
      nearMiss: true,
    });
  });

  it('is not a near miss when two letters are wrong', () => {
    expect(evaluateAnswer(swamped, text('swapd')).nearMiss).toBe(false);
  });

  it('is not a near miss for short words, where one letter makes another word', () => {
    const short: Exercise = {
      ...base,
      type: 'fill-blank',
      sentence: 'I waited ___ hours.',
      answer: 'for',
    };
    expect(evaluateAnswer(short, text('fur'))).toEqual({
      correct: false,
      expected: 'for',
      nearMiss: false,
    });
  });

  it('checks near misses against accepted alternatives too', () => {
    expect(evaluateAnswer(typed, text('have been livng')).nearMiss).toBe(true);
  });
});

describe('evaluateAnswer: chosen options', () => {
  it('accepts the correct option', () => {
    expect(evaluateAnswer(choice, option('since'))).toEqual({
      correct: true,
      expected: 'since',
      nearMiss: false,
    });
  });

  it('rejects a distractor and never calls it a near miss', () => {
    expect(evaluateAnswer(choice, option('for'))).toEqual({
      correct: false,
      expected: 'since',
      nearMiss: false,
    });
    expect(evaluateAnswer(choice, option('sinse')).nearMiss).toBe(false);
  });
});

describe('acceptedAnswers', () => {
  it('lists the answer and the alternatives of fill-blank exercises', () => {
    expect(acceptedAnswers(typed)).toEqual(['have lived', "'ve lived", 'have been living']);
  });

  it('lists only the answer of multiple-choice exercises', () => {
    expect(acceptedAnswers(choice)).toEqual(['since']);
  });
});

describe('isOneEditAway', () => {
  it.each([
    ['swamped', 'swaped', true],
    ['swamped', 'swampedd', true],
    ['swamped', 'swamqed', true],
    ['swamped', 'swamped', false],
    ['swamped', 'swpd', false],
    ['abc', 'cab', false],
    ['', 'a', true],
  ])('%j vs %j is %s', (a, b, expected) => {
    expect(isOneEditAway(a, b)).toBe(expected);
    expect(isOneEditAway(b, a)).toBe(expected);
  });
});
