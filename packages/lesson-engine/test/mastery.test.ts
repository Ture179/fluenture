import { describe, expect, it } from 'vitest';

import {
  addDays,
  computeItemStates,
  dueItems,
  localDayOf,
  masteryFor,
  masteryOf,
  type AnswerLike,
  type DayOf,
} from '../src/mastery.ts';

/** Days in UTC so the tests do not depend on the machine's time zone. */
const utcDayOf: DayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

function at(day: string, hour = 12): number {
  return Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
}

function answer(day: string, correct: boolean, itemIds = ['item'], hour = 12): AnswerLike {
  return { itemIds, correct, answeredAt: at(day, hour) };
}

const stateOf = (events: AnswerLike[], itemId = 'item') =>
  computeItemStates(events, utcDayOf).get(itemId);

describe('computeItemStates', () => {
  it('has no state for items never answered, which are new', () => {
    const states = computeItemStates([], utcDayOf);
    expect(states.size).toBe(0);
    expect(masteryOf(states, 'item')).toBe('new');
  });

  it('is learning after a first good day, due the next day', () => {
    expect(stateOf([answer('2026-01-01', true)])).toEqual({
      itemId: 'item',
      mastery: 'learning',
      goodDays: 1,
      lastDay: '2026-01-01',
      dueDay: '2026-01-02',
      answers: 1,
      mistakes: 0,
    });
  });

  it('counts several correct answers on the same day as one step', () => {
    const state = stateOf([
      answer('2026-01-01', true, ['item'], 9),
      answer('2026-01-01', true, ['item'], 10),
      answer('2026-01-01', true, ['item'], 11),
    ]);
    expect(state?.goodDays).toBe(1);
    expect(state?.answers).toBe(3);
  });

  it('grows the interval with consecutive good days: 1, 3, 7, 14, 30, 60', () => {
    const days = [
      '2026-01-01',
      '2026-01-02',
      '2026-01-05',
      '2026-01-12',
      '2026-01-26',
      '2026-02-25',
      '2026-04-26',
    ];
    const intervals = days.map((_, index) => {
      const state = stateOf(days.slice(0, index + 1).map((day) => answer(day, true)));
      const last = days[index] ?? '';
      return Math.round((Date.parse(state?.dueDay ?? '') - Date.parse(last)) / 86_400_000);
    });
    expect(intervals).toEqual([1, 3, 7, 14, 30, 60, 60]);
  });

  it('becomes known after 2 good days and mastered after 4', () => {
    const days = ['2026-01-01', '2026-01-02', '2026-01-05', '2026-01-12'];
    const levels = days.map(
      (_, index) => stateOf(days.slice(0, index + 1).map((day) => answer(day, true)))?.mastery,
    );
    expect(levels).toEqual(['learning', 'known', 'known', 'mastered']);
  });

  it('resets to learning on a mistake and is due the next day', () => {
    const state = stateOf([
      answer('2026-01-01', true),
      answer('2026-01-02', true),
      answer('2026-01-05', true),
      answer('2026-01-12', true),
      answer('2026-01-26', false),
    ]);
    expect(state).toMatchObject({
      mastery: 'learning',
      goodDays: 0,
      dueDay: '2026-01-27',
      mistakes: 1,
    });
  });

  it('makes a day with any mistake a bad day, even if other answers were right', () => {
    const state = stateOf([
      answer('2026-01-01', true, ['item'], 9),
      answer('2026-01-01', false, ['item'], 10),
      answer('2026-01-01', true, ['item'], 11),
    ]);
    expect(state).toMatchObject({ goodDays: 0, mistakes: 1, dueDay: '2026-01-02' });
  });

  it('tracks every item of an answer that practices several items', () => {
    const states = computeItemStates([answer('2026-01-01', true, ['a', 'b'])], utcDayOf);
    expect([...states.keys()].sort()).toEqual(['a', 'b']);
  });

  it('does not depend on the order events are given in', () => {
    const events = [
      answer('2026-01-02', false),
      answer('2026-01-01', true),
      answer('2026-01-03', true),
    ];
    expect(stateOf(events)).toEqual(stateOf([...events].reverse()));
    expect(stateOf(events)?.goodDays).toBe(1);
  });
});

describe('dueItems', () => {
  const states = computeItemStates(
    [
      answer('2026-01-01', true, ['a']),
      answer('2026-01-01', false, ['b']),
      answer('2026-01-03', true, ['c']),
    ],
    utcDayOf,
  );

  it('lists items due on or before today, most overdue first', () => {
    expect(dueItems(states, '2026-01-04').map((state) => state.itemId)).toEqual(['a', 'b', 'c']);
    expect(dueItems(states, '2026-01-02').map((state) => state.itemId)).toEqual(['a', 'b']);
  });

  it('lists nothing when nothing is due', () => {
    expect(dueItems(states, '2026-01-01')).toEqual([]);
  });
});

describe('helpers', () => {
  it.each([
    [0, 'learning'],
    [1, 'learning'],
    [2, 'known'],
    [3, 'known'],
    [4, 'mastered'],
    [9, 'mastered'],
  ] as const)('%i good days is %s', (days, level) => {
    expect(masteryFor(days)).toBe(level);
  });

  it('adds calendar days across months and years', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('formats local days as YYYY-MM-DD', () => {
    expect(localDayOf(Date.now())).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
