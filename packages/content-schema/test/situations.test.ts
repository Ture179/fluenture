import { describe, expect, it } from 'vitest';

import type { Exercise, Lesson, Situation, SituationStep } from '../src/schema.ts';
import { validateContent, validateSituationFile } from '../src/validate.ts';
import { SECTION_PATH, toFile, validLesson, validSection } from './fixtures.ts';

const SITUATION_PATH = 'en/verb-tenses/test-section/_situation.json';

function turn(n: number, itemId: string, overrides: Partial<Exercise> = {}): SituationStep {
  return {
    kind: 'turn',
    exercise: {
      id: `en.test.situation.turn-${String(n)}`,
      type: 'multiple-choice',
      phase: 'use',
      itemIds: [itemId],
      prompt: '¿Qué le decís?',
      // Answers alternate between short and long so there is no length bias.
      answer: n % 2 === 0 ? 'abc' : 'a',
      distractors: ['ab', 'abcd'],
      explanation: 'Because.',
      ...overrides,
    } as Exercise,
  };
}

function validSituation(): Situation {
  return {
    schemaVersion: 1,
    id: 'en.test.situation',
    language: 'en',
    instructionLanguage: 'es',
    area: 'verb-tenses',
    section: 'test-section',
    title: 'Test situation',
    setting: 'Una escena de prueba.',
    steps: [
      { kind: 'line', speaker: 'Sam', text: 'Hey!', translation: '¡Hola!' },
      turn(1, 'en.test.item'),
      { kind: 'line', speaker: 'Sam', text: 'Cool.', translation: 'Bien.' },
      turn(2, 'en.test.item-b'),
      turn(3, 'en.test.support'),
      turn(4, 'en.test.item'),
    ],
  };
}

/** A second lesson of the same section, with its own ids. */
function otherLesson(): Lesson {
  const lesson = { ...validLesson(), id: 'en.test.lesson-2' };
  lesson.items = lesson.items.map((item) => ({ ...item, id: `${item.id}-2` }));
  lesson.intro.summary.keyPoint.itemIds = ['en.test.support-2'];
  lesson.exercises = lesson.exercises.map((exercise) => ({
    ...exercise,
    id: `${exercise.id}-2`,
    itemIds: exercise.itemIds.map((id) => `${id}-2`),
  }));
  return lesson;
}

function messages(situation: unknown, extra: Parameters<typeof validateContent>[0] = []): string[] {
  return validateContent([
    toFile(validSection(), SECTION_PATH),
    toFile(validLesson()),
    toFile(situation, SITUATION_PATH),
    ...extra,
  ]).issues.map((i) => `${i.path}: ${i.message}`);
}

describe('situation files (ADR 0008)', () => {
  it('accepts a situation that mixes its section', () => {
    const result = validateContent([
      toFile(validSection(), SECTION_PATH),
      toFile(validLesson()),
      toFile(validSituation(), SITUATION_PATH),
    ]);
    expect(result.issues).toEqual([]);
    expect(result.situations).toHaveLength(1);
  });

  it('needs between 4 and 10 turns', () => {
    const few = validSituation();
    few.steps = few.steps.slice(0, 4);
    expect(messages(few)).toContainEqual('steps: needs between 4 and 10 turns (found 2)');

    const many = validSituation();
    for (let n = 5; n <= 11; n += 1) many.steps.push(turn(n, 'en.test.item'));
    expect(messages(many)).toContainEqual('steps: needs between 4 and 10 turns (found 11)');
  });

  it('requires the folder to match language, area and section', () => {
    const { issues } = validateSituationFile(
      toFile(validSituation(), 'it/expressions/other/_situation.json'),
    );
    expect(issues.map((i) => i.path).sort()).toEqual(['area', 'language', 'section']);
  });

  it('applies the exercise rules to turns, with their path in the file', () => {
    const situation = validSituation();
    situation.steps[1] = turn(1, 'en.test.item', { phase: 'produce' });
    situation.steps[3] = turn(2, 'en.test.item-b', { distractors: ['abc', 'x'] });
    expect(messages(situation)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^steps\.1\.exercise: produce-phase exercises must not offer options/,
        ),
        expect.stringMatching(/^steps\.3\.exercise\.distractors\.0: .*also a correct answer/),
      ]),
    );
  });

  it('only uses items of the lessons of its section, naming the turn', () => {
    const situation = validSituation();
    situation.steps[1] = turn(1, 'en.elsewhere.item');
    expect(messages(situation)).toContainEqual(
      'steps.1.exercise.itemIds.0: item "en.elsewhere.item" is not in a lesson of this section',
    );
  });

  it('practices at least one item of every lesson of the section', () => {
    const second = toFile(otherLesson(), 'en/verb-tenses/test-section/lesson-2.json');
    expect(messages(validSituation(), [second])).toContainEqual(
      'steps: does not practice any item of lesson "en.test.lesson-2"',
    );

    const mixed = validSituation();
    mixed.steps[5] = turn(4, 'en.test.item-2');
    expect(messages(mixed, [second])).toEqual([]);
  });

  it('needs its section', () => {
    const issues = validateContent([toFile(validSituation(), SITUATION_PATH)]).issues;
    expect(issues.map((i) => `${i.path}: ${i.message}`)).toContainEqual(
      'section: section "test-section" has no _section.json in its folder',
    );
  });

  it('shares the id space with lessons', () => {
    const situation = validSituation();
    situation.steps[1] = turn(1, 'en.test.item', { id: 'en.test.ex-01' });
    expect(messages(situation).join()).toMatch(/id "en.test.ex-01" is already used in/);
  });
});
