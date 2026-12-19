import { describe, expect, it } from 'vitest';

import type { DayOf } from '../src/mastery.ts';
import { computeStreak } from '../src/streak.ts';

const utcDayOf: DayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const on = (day: string, hour = 12) => ({
  answeredAt: Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`),
});
const streak = (days: string[], today: string) =>
  computeStreak(
    days.map((day) => on(day)),
    today,
    utcDayOf,
  );

describe('computeStreak', () => {
  it('is zero without answers', () => {
    expect(computeStreak([], '2026-01-10', utcDayOf)).toEqual({
      current: 0,
      best: 0,
      studiedToday: false,
    });
  });

  it('counts consecutive days ending today', () => {
    expect(streak(['2026-01-08', '2026-01-09', '2026-01-10'], '2026-01-10')).toEqual({
      current: 3,
      best: 3,
      studiedToday: true,
    });
  });

  it('keeps the streak alive today when yesterday counted', () => {
    expect(streak(['2026-01-08', '2026-01-09'], '2026-01-10')).toEqual({
      current: 2,
      best: 2,
      studiedToday: false,
    });
  });

  it('breaks after a day without answers but keeps the best streak', () => {
    expect(streak(['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-07'], '2026-01-10')).toEqual({
      current: 0,
      best: 3,
      studiedToday: false,
    });
  });

  it('counts several answers on one day once', () => {
    const events = [on('2026-01-10', 8), on('2026-01-10', 9), on('2026-01-10', 22)];
    expect(computeStreak(events, '2026-01-10', utcDayOf).current).toBe(1);
  });

  it('crosses months and does not depend on event order', () => {
    expect(streak(['2026-03-01', '2026-02-27', '2026-02-28'], '2026-03-01').current).toBe(3);
  });
});
