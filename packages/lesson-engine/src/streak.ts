import { addDays, localDayOf, type DayOf } from './mastery.ts';

/**
 * Study streak by local calendar day (spec section 9), derived from answer events only.
 * A day counts when it has at least one answer. Pure.
 */

export interface Streak {
  /** Consecutive study days ending today, or yesterday when today has no answers yet. */
  current: number;
  /** Longest run of consecutive study days ever. */
  best: number;
  studiedToday: boolean;
}

export function computeStreak(
  events: readonly { answeredAt: number }[],
  today: string,
  dayOf: DayOf = localDayOf,
): Streak {
  const days = [...new Set(events.map((event) => dayOf(event.answeredAt)))].sort();

  let best = 0;
  let run = 0;
  let previous: string | undefined;
  for (const day of days) {
    run = previous !== undefined && addDays(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }

  const studied = new Set(days);
  const studiedToday = studied.has(today);
  let current = 0;
  let day = studiedToday ? today : addDays(today, -1);
  while (studied.has(day)) {
    current += 1;
    day = addDays(day, -1);
  }
  return { current, best, studiedToday };
}
