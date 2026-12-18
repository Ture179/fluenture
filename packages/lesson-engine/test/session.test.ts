import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Exercise, Lesson, Phase } from '@fluenture/content-schema';
import { describe, expect, it } from 'vitest';

import { seededRandom, shuffle } from '../src/random.ts';
import {
  composeReviewSession,
  composeSession,
  phaseQuotas,
  pickReviews,
  PHASE_ORDER,
} from '../src/session.ts';

function mc(n: number, phase: Phase, itemId: string): Exercise {
  return {
    id: `ex-${String(n)}`,
    type: 'multiple-choice',
    phase,
    itemIds: [itemId],
    prompt: 'Pick',
    answer: `answer-${String(n)}`,
    distractors: ['a', 'b', 'c'],
    explanation: 'Because.',
  };
}

function typed(n: number, itemId: string): Exercise {
  return {
    id: `ex-${String(n)}`,
    type: 'fill-blank',
    phase: 'produce',
    itemIds: [itemId],
    sentence: 'A ___.',
    answer: `answer-${String(n)}`,
    explanation: 'Because.',
  };
}

/** 14 exercises over 5 items: 4 recognize, 6 use, 4 produce. */
const ITEMS = ['i1', 'i2', 'i3', 'i4', 'i5'];
const pool: Exercise[] = [
  ...[1, 2, 3, 4].map((n) => mc(n, 'recognize', ITEMS[n % 5] ?? 'i1')),
  ...[5, 6, 7, 8, 9, 10].map((n) => mc(n, 'use', ITEMS[n % 5] ?? 'i1')),
  ...[11, 12, 13, 14].map((n) => typed(n, ITEMS[n % 5] ?? 'i1')),
];

const phases = (session: ReturnType<typeof composeSession>) => session.map((s) => s.exercise.phase);

describe('phaseQuotas', () => {
  it.each([
    [10, { recognize: 3, use: 4, produce: 3 }],
    [12, { recognize: 3, use: 6, produce: 3 }],
    [15, { recognize: 4, use: 7, produce: 4 }],
  ])('a session of %i has %o', (length, expected) => {
    expect(phaseQuotas(length)).toEqual(expected);
  });
});

describe('composeSession', () => {
  it('has 10 exercises by default, in phase order with the 3 / 4 / 3 split', () => {
    const session = composeSession(pool, { seed: 1 });
    expect(phases(session)).toEqual([
      ...Array<Phase>(3).fill('recognize'),
      ...Array<Phase>(4).fill('use'),
      ...Array<Phase>(3).fill('produce'),
    ]);
  });

  it('keeps the length between 10 and 15 and never above the pool', () => {
    expect(composeSession(pool, { seed: 1, length: 3 })).toHaveLength(10);
    expect(composeSession(pool, { seed: 1, length: 12 })).toHaveLength(12);
    expect(composeSession(pool, { seed: 1, length: 40 })).toHaveLength(14);
    expect(composeSession(pool.slice(0, 7), { seed: 1 })).toHaveLength(7);
  });

  it('moves a shortage to the phases that have spare exercises', () => {
    const fewProduce = pool.filter((e) => e.phase !== 'produce').concat(typed(20, 'i1'));
    const session = composeSession(fewProduce, { seed: 3 });
    expect(session).toHaveLength(10);
    expect(phases(session).filter((p) => p === 'produce')).toHaveLength(1);
    // Still in phase order.
    const order = phases(session).map((p) => PHASE_ORDER.indexOf(p));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('never repeats an exercise', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const ids = composeSession(pool, { seed, length: 14 }).map((s) => s.exercise.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('covers every item of the lesson', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const covered = new Set(composeSession(pool, { seed }).flatMap((s) => s.exercise.itemIds));
      expect([...covered].sort()).toEqual(ITEMS);
    }
  });

  it('gives the same session for the same seed and different ones for different seeds', () => {
    const ids = (seed: number) => composeSession(pool, { seed }).map((s) => s.exercise.id);
    expect(ids(42)).toEqual(ids(42));
    const distinct = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => ids(seed).join()));
    expect(distinct.size).toBeGreaterThan(1);
  });

  it('shuffles options for exercises with distractors and has none for typed ones', () => {
    for (const { exercise, options } of composeSession(pool, { seed: 9 })) {
      if (exercise.type === 'fill-blank' && !exercise.distractors) {
        expect(options).toBeUndefined();
      } else {
        expect([...(options ?? [])].sort()).toEqual([exercise.answer, 'a', 'b', 'c'].sort());
      }
    }
  });

  it('spreads the correct answer across all positions', () => {
    const counts = [0, 0, 0, 0];
    for (let seed = 0; seed < 1000; seed += 1) {
      const first = composeSession(pool, { seed })[0];
      const index = first?.options?.indexOf(first.exercise.answer) ?? -1;
      counts[index] = (counts[index] ?? 0) + 1;
    }
    // Expected 250 each; allow normal variation.
    for (const count of counts) expect(count).toBeGreaterThan(200);
  });
});

describe('composeSession: mastered items', () => {
  it('leaves out exercises of mastered items when the rest fills a session', () => {
    // i1 is practiced by exercises 1, 6 and 11; the other 11 exercises still fill 10.
    for (let seed = 0; seed < 20; seed += 1) {
      const session = composeSession(pool, { seed, skipItemIds: ['i1'] });
      expect(session).toHaveLength(10);
      expect(session.flatMap((s) => s.exercise.itemIds)).not.toContain('i1');
    }
  });

  it('keeps them when skipping would leave too few exercises', () => {
    const session = composeSession(pool, { seed: 1, skipItemIds: ['i1', 'i2', 'i3'] });
    expect(session).toHaveLength(10);
  });
});

describe('composeSession: reviews from other lessons', () => {
  const reviewPool: Exercise[] = [
    mc(101, 'recognize', 'r1'),
    mc(102, 'use', 'r2'),
    typed(103, 'r3'),
    mc(104, 'use', 'r4'),
    mc(105, 'recognize', 'r1'),
  ];

  it('adds up to 3 reviews, marked, without making the session longer', () => {
    const session = composeSession(pool, { seed: 4, reviews: reviewPool });
    expect(session).toHaveLength(10);
    const reviews = session.filter((s) => s.review);
    expect(reviews.map((s) => s.exercise.id).sort()).toEqual(['ex-101', 'ex-102', 'ex-103']);
    expect(
      session.filter((s) => !s.review).every((s) => !s.exercise.itemIds[0]?.startsWith('r')),
    ).toBe(true);
  });

  it('keeps reviews in phase order with the lesson exercises', () => {
    const order = composeSession(pool, { seed: 4, reviews: reviewPool }).map((s) =>
      PHASE_ORDER.indexOf(s.exercise.phase),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('has no reviews when none are given', () => {
    expect(composeSession(pool, { seed: 4 }).some((s) => s.review)).toBe(false);
  });
});

describe('composeReviewSession', () => {
  const candidates = [
    typed(1, 'a'),
    mc(2, 'use', 'b'),
    mc(3, 'recognize', 'c'),
    mc(4, 'use', 'a'),
    mc(5, 'use', 'd'),
  ];

  it('has one exercise per item, in phase order, all marked as reviews', () => {
    const session = composeReviewSession(candidates, { seed: 2 });
    expect(session.map((s) => s.exercise.id).sort()).toEqual(['ex-1', 'ex-2', 'ex-3', 'ex-5']);
    expect(session.every((s) => s.review)).toBe(true);
    const order = session.map((s) => PHASE_ORDER.indexOf(s.exercise.phase));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('keeps the most urgent items when there are more than the length', () => {
    const many = Array.from({ length: 20 }, (_, n) => mc(n, 'use', `item-${String(n)}`));
    const ids = composeReviewSession(many, { seed: 2, length: 10 })
      .map((s) => s.exercise.id)
      .sort();
    expect(ids).toEqual(
      many
        .slice(0, 10)
        .map((e) => e.id)
        .sort(),
    );
  });

  it('is empty when nothing is due', () => {
    expect(composeReviewSession([], { seed: 2 })).toEqual([]);
  });
});

describe('pickReviews', () => {
  it('picks one exercise per item, in priority order, up to the maximum', () => {
    const candidates = [
      mc(1, 'use', 'a'),
      mc(2, 'use', 'a'),
      mc(3, 'use', 'b'),
      mc(4, 'use', 'c'),
      mc(5, 'use', 'd'),
    ];
    expect(pickReviews(candidates).map((e) => e.id)).toEqual(['ex-1', 'ex-3', 'ex-4']);
    expect(pickReviews(candidates, 1).map((e) => e.id)).toEqual(['ex-1']);
  });
});

describe('composeSession with the real lessons', () => {
  const root = join(import.meta.dirname, '..', '..', '..', 'content');
  const lessons: Lesson[] = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && entry.name.endsWith('.json') && !entry.name.startsWith('_'),
    )
    .map((entry) => JSON.parse(readFileSync(join(entry.parentPath, entry.name), 'utf8')) as Lesson);

  it.each(lessons.map((lesson) => [lesson.id, lesson] as const))(
    '%s: every item, phases in order',
    (_id, lesson) => {
      for (let seed = 0; seed < 20; seed += 1) {
        const session = composeSession(lesson.exercises, { seed });
        expect(session).toHaveLength(10);
        const covered = new Set(session.flatMap((s) => s.exercise.itemIds));
        for (const item of lesson.items) expect(covered).toContain(item.id);
        const order = phases(session).map((p) => PHASE_ORDER.indexOf(p));
        expect(order).toEqual([...order].sort((a, b) => a - b));
      }
    },
  );
});

describe('random', () => {
  it('is reproducible and stays in [0, 1)', () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    for (let i = 0; i < 100; i += 1) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('shuffles without changing the input', () => {
    const input = [1, 2, 3, 4, 5];
    const output = shuffle(input, seededRandom(1));
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...output].sort()).toEqual(input);
  });
});
