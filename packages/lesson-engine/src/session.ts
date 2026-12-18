import type { Exercise, Phase } from '@fluenture/content-schema';

import { seededRandom, shuffle, type Random } from './random.ts';

/**
 * Practice session composition (spec section 4, ADR 0003): picks 10 to 15 exercises from a
 * lesson's pool, in phase order, covering every item when the pool allows it, with the
 * options of choice exercises shuffled. Pure and deterministic for a given seed.
 */

export const MIN_SESSION_LENGTH = 10;
export const MAX_SESSION_LENGTH = 15;
export const DEFAULT_SESSION_LENGTH = 10;

export const PHASE_ORDER: readonly Phase[] = ['recognize', 'use', 'produce'];

export interface SessionExercise {
  exercise: Exercise;
  /** Shuffled answer and distractors, for exercises with options. */
  options?: string[];
  /** True for a review of an item from another lesson (spec section 4). */
  review?: true;
}

/** Reviews per session when enough items are due: "2 or 3" in spec section 4. */
export const MAX_REVIEWS_PER_SESSION = 3;

export interface SessionOptions {
  seed: number;
  /** Requested length, kept between 10 and 15 and never above the pool size. */
  length?: number;
  /**
   * Items the learner masters. Exercises that only practice them are left out, as long as
   * the rest of the pool still fills a session of the minimum length.
   */
  skipItemIds?: Iterable<string>;
  /**
   * Candidate review exercises from other lessons, most urgent first. Up to 3 are used, one
   * per item; they replace lesson exercises, so the session length does not change.
   */
  reviews?: readonly Exercise[];
}

/** Up to MAX_REVIEWS_PER_SESSION review exercises, one per item, keeping the given priority. */
export function pickReviews(
  candidates: readonly Exercise[],
  max = MAX_REVIEWS_PER_SESSION,
): Exercise[] {
  const picked: Exercise[] = [];
  const items = new Set<string>();
  for (const exercise of candidates) {
    if (picked.length >= max) break;
    if (exercise.itemIds.some((id) => items.has(id))) continue;
    picked.push(exercise);
    for (const id of exercise.itemIds) items.add(id);
  }
  return picked;
}

/** How many exercises of each phase a session of `length` has: about 30 / 40 / 30 percent. */
export function phaseQuotas(length: number): Record<Phase, number> {
  const recognize = Math.floor(length * 0.3);
  const produce = Math.floor(length * 0.3);
  return { recognize, use: length - recognize - produce, produce };
}

function sessionLength(requested: number, poolSize: number): number {
  const clamped = Math.min(MAX_SESSION_LENGTH, Math.max(MIN_SESSION_LENGTH, Math.round(requested)));
  return Math.min(clamped, poolSize);
}

/** Quotas adjusted to what the pool has; any shortage moves to the phases with spare exercises. */
function availableQuotas(length: number, pool: Record<Phase, Exercise[]>): Record<Phase, number> {
  const quotas = phaseQuotas(length);
  for (const phase of PHASE_ORDER) quotas[phase] = Math.min(quotas[phase], pool[phase].length);
  let missing = length - PHASE_ORDER.reduce((sum, phase) => sum + quotas[phase], 0);
  for (const phase of ['use', 'recognize', 'produce'] as const) {
    const spare = pool[phase].length - quotas[phase];
    const extra = Math.min(spare, missing);
    quotas[phase] += extra;
    missing -= extra;
  }
  return quotas;
}

/** A session entry for an exercise, with its options shuffled when it has distractors. */
export function withOptions(exercise: Exercise, random: Random): SessionExercise {
  const { distractors } = exercise;
  if (!distractors) return { exercise };
  return { exercise, options: shuffle([exercise.answer, ...distractors], random) };
}

export function composeSession(
  allExercises: readonly Exercise[],
  { seed, length = DEFAULT_SESSION_LENGTH, skipItemIds = [], reviews = [] }: SessionOptions,
): SessionExercise[] {
  const random = seededRandom(seed);
  const skip = new Set(skipItemIds);
  const fresh = allExercises.filter((exercise) => !exercise.itemIds.every((id) => skip.has(id)));
  // Mastered items are skipped only while the rest still fills a minimum session.
  const exercises = fresh.length >= MIN_SESSION_LENGTH ? fresh : allExercises;

  const reviewExercises = pickReviews(reviews);
  const total = Math.max(
    0,
    sessionLength(length, exercises.length + reviewExercises.length) - reviewExercises.length,
  );

  const pool: Record<Phase, Exercise[]> = { recognize: [], use: [], produce: [] };
  for (const exercise of shuffle(exercises, random)) pool[exercise.phase].push(exercise);
  const quotas = availableQuotas(total, pool);

  const chosen = new Set<Exercise>();
  const taken: Record<Phase, number> = { recognize: 0, use: 0, produce: 0 };
  const take = (exercise: Exercise) => {
    chosen.add(exercise);
    taken[exercise.phase] += 1;
  };
  const hasRoom = (exercise: Exercise) =>
    !chosen.has(exercise) && taken[exercise.phase] < quotas[exercise.phase];

  // 1. Cover every item: repeatedly take the exercise that practices most uncovered items.
  const uncovered = new Set(exercises.flatMap((exercise) => exercise.itemIds));
  const candidates = PHASE_ORDER.flatMap((phase) => pool[phase]);
  while (uncovered.size > 0) {
    let best: Exercise | undefined;
    let bestGain = 0;
    for (const exercise of candidates) {
      if (!hasRoom(exercise)) continue;
      const gain = exercise.itemIds.filter((id) => uncovered.has(id)).length;
      if (gain > bestGain) {
        best = exercise;
        bestGain = gain;
      }
    }
    if (!best) break;
    take(best);
    for (const id of best.itemIds) uncovered.delete(id);
  }

  // 2. Fill each phase up to its quota, in the shuffled pool order.
  for (const phase of PHASE_ORDER) {
    for (const exercise of pool[phase]) if (hasRoom(exercise)) take(exercise);
  }

  // 3. Phases in order, reviews mixed into their phase; inside each phase, a shuffled order.
  const reviewSet = new Set(reviewExercises);
  return PHASE_ORDER.flatMap((phase) =>
    shuffle(
      [
        ...pool[phase].filter((exercise) => chosen.has(exercise)),
        ...reviewExercises.filter((exercise) => exercise.phase === phase),
      ],
      random,
    ),
  ).map((exercise) => {
    const entry = withOptions(exercise, random);
    return reviewSet.has(exercise) ? { ...entry, review: true as const } : entry;
  });
}

/**
 * A review-only session (the Review tab, spec section 8): one exercise per due item, most
 * urgent first, up to `length`, in phase order and all marked as reviews.
 */
export function composeReviewSession(
  candidates: readonly Exercise[],
  { seed, length = DEFAULT_SESSION_LENGTH }: SessionOptions,
): SessionExercise[] {
  const random = seededRandom(seed);
  const picked = pickReviews(candidates, Math.min(MAX_SESSION_LENGTH, Math.max(1, length)));
  return PHASE_ORDER.flatMap((phase) =>
    shuffle(
      picked.filter((exercise) => exercise.phase === phase),
      random,
    ),
  ).map((exercise) => ({ ...withOptions(exercise, random), review: true as const }));
}
