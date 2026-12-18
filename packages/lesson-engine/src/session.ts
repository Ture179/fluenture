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
}

export interface SessionOptions {
  seed: number;
  /** Requested length, kept between 10 and 15 and never above the pool size. */
  length?: number;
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

function withOptions(exercise: Exercise, random: Random): SessionExercise {
  const { distractors } = exercise;
  if (!distractors) return { exercise };
  return { exercise, options: shuffle([exercise.answer, ...distractors], random) };
}

export function composeSession(
  exercises: readonly Exercise[],
  { seed, length = DEFAULT_SESSION_LENGTH }: SessionOptions,
): SessionExercise[] {
  const random = seededRandom(seed);
  const total = sessionLength(length, exercises.length);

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

  // 3. Phases in order; inside each phase, a shuffled order.
  return PHASE_ORDER.flatMap((phase) =>
    shuffle(
      pool[phase].filter((exercise) => chosen.has(exercise)),
      random,
    ),
  ).map((exercise) => withOptions(exercise, random));
}
