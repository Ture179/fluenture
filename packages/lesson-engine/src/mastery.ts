/**
 * Mastery and spaced-repetition schedule per item, derived from answer events only
 * (spec section 8, ADR 0010). Pure: the same events always give the same result, so the
 * algorithm can change later and everything is recomputed from the log.
 */

export type Mastery = 'new' | 'learning' | 'known' | 'mastered';

/** The fields of an answer event this module needs. */
export interface AnswerLike {
  itemIds: readonly string[];
  correct: boolean;
  answeredAt: number;
}

/** Days until the next review after 1, 2, 3... consecutive good days. */
export const REVIEW_INTERVALS_DAYS: readonly number[] = [1, 3, 7, 14, 30, 60];

/** Consecutive good days needed for each level. */
export const KNOWN_AFTER_GOOD_DAYS = 2;
export const MASTERED_AFTER_GOOD_DAYS = 4;

export interface ItemState {
  itemId: string;
  mastery: Mastery;
  /** Consecutive days with only correct answers, ending on the last day the item was answered. */
  goodDays: number;
  /** Local calendar day of the last answer, as YYYY-MM-DD. */
  lastDay: string;
  /** Day the item should be reviewed, as YYYY-MM-DD. */
  dueDay: string;
  answers: number;
  mistakes: number;
}

/** Local calendar day (YYYY-MM-DD) of a timestamp. Tests pass a fixed-time-zone version. */
export type DayOf = (epochMs: number) => string;

export const localDayOf: DayOf = (epochMs) => {
  const date = new Date(epochMs);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
};

/** Adds days to a YYYY-MM-DD day, in calendar terms (no time zone involved). */
export function addDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  const result = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (date ?? 1) + days));
  return result.toISOString().slice(0, 10);
}

export function masteryFor(goodDays: number): Mastery {
  if (goodDays >= MASTERED_AFTER_GOOD_DAYS) return 'mastered';
  if (goodDays >= KNOWN_AFTER_GOOD_DAYS) return 'known';
  return 'learning';
}

function intervalAfter(goodDays: number): number {
  const index = Math.min(goodDays, REVIEW_INTERVALS_DAYS.length) - 1;
  return REVIEW_INTERVALS_DAYS[Math.max(index, 0)] ?? 1;
}

/**
 * State of every answered item. Answers are grouped by item and local day: a day is good
 * when every answer of that item that day was correct, and counts once however many answers
 * it had. A day with any mistake resets the streak and makes the item due the next day.
 */
export function computeItemStates(
  events: readonly AnswerLike[],
  dayOf: DayOf = localDayOf,
): Map<string, ItemState> {
  const byItem = new Map<string, Map<string, { good: boolean; count: number; wrong: number }>>();
  for (const event of [...events].sort((a, b) => a.answeredAt - b.answeredAt)) {
    const day = dayOf(event.answeredAt);
    for (const itemId of event.itemIds) {
      const days =
        byItem.get(itemId) ?? new Map<string, { good: boolean; count: number; wrong: number }>();
      const entry = days.get(day) ?? { good: true, count: 0, wrong: 0 };
      entry.count += 1;
      if (!event.correct) {
        entry.good = false;
        entry.wrong += 1;
      }
      days.set(day, entry);
      byItem.set(itemId, days);
    }
  }

  const states = new Map<string, ItemState>();
  for (const [itemId, days] of byItem) {
    let goodDays = 0;
    let answers = 0;
    let mistakes = 0;
    let lastDay = '';
    for (const [day, entry] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
      goodDays = entry.good ? goodDays + 1 : 0;
      answers += entry.count;
      mistakes += entry.wrong;
      lastDay = day;
    }
    states.set(itemId, {
      itemId,
      mastery: masteryFor(goodDays),
      goodDays,
      lastDay,
      dueDay: addDays(lastDay, goodDays === 0 ? 1 : intervalAfter(goodDays)),
      answers,
      mistakes,
    });
  }
  return states;
}

/** Mastery of an item, "new" when it was never answered. */
export function masteryOf(states: ReadonlyMap<string, ItemState>, itemId: string): Mastery {
  return states.get(itemId)?.mastery ?? 'new';
}

/** Items due on `today` (YYYY-MM-DD), most overdue first. New items are never due. */
export function dueItems(states: ReadonlyMap<string, ItemState>, today: string): ItemState[] {
  return [...states.values()]
    .filter((state) => state.dueDay <= today)
    .sort((a, b) => a.dueDay.localeCompare(b.dueDay) || a.itemId.localeCompare(b.itemId));
}
