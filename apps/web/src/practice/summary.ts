import type { Item } from '@fluenture/content-schema';

import type { AnswerRecord } from './practiceState';

/**
 * End-of-practice summary (spec section 12: clear end-of-lesson summary, no punishment).
 * Pure: computed from the answers of the session and the lesson's items.
 */

export type SummaryTier = 'excellent' | 'good' | 'start';

export interface PracticeSummary {
  correct: number;
  total: number;
  tier: SummaryTier;
  /** Items answered wrong at least once, in the order they first went wrong, without repeats. */
  toReview: Pick<Item, 'id' | 'text' | 'meaning'>[];
}

export function summaryTier(correct: number, total: number): SummaryTier {
  if (total === 0) return 'start';
  const ratio = correct / total;
  if (ratio >= 0.9) return 'excellent';
  if (ratio >= 0.6) return 'good';
  return 'start';
}

export function summarize(
  answers: readonly AnswerRecord[],
  items: readonly Item[],
): PracticeSummary {
  const correct = answers.filter((answer) => answer.correct).length;
  const byId = new Map(items.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const toReview: PracticeSummary['toReview'] = [];
  for (const answer of answers) {
    if (answer.correct) continue;
    for (const id of answer.itemIds) {
      const item = byId.get(id);
      if (!item || seen.has(id)) continue;
      seen.add(id);
      toReview.push({ id: item.id, text: item.text, meaning: item.meaning });
    }
  }
  return { correct, total: answers.length, tier: summaryTier(correct, answers.length), toReview };
}
