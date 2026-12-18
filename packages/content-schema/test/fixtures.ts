import type { Exercise, Lesson } from '../src/schema.ts';
import type { ContentFile } from '../src/validate.ts';

export const LESSON_FILE = 'en/verb-tenses/test-section/lesson.json';

function exercise(index: number, overrides: Partial<Exercise> & Pick<Exercise, 'phase'>): Exercise {
  const id = `en.test.ex-${String(index).padStart(2, '0')}`;
  if (overrides.type === 'fill-blank' || overrides.phase === 'produce') {
    return {
      id,
      type: 'fill-blank',
      itemIds: ['en.test.item'],
      sentence: 'I have lived here ___ 2020.',
      answer: 'since',
      explanation: 'A starting point takes since.',
      ...overrides,
    } as Exercise;
  }
  return {
    id,
    type: 'multiple-choice',
    itemIds: ['en.test.item'],
    prompt: 'Pick one',
    // Answers alternate between short and long so the lesson has no length bias.
    answer: index % 2 === 0 ? 'abc' : 'a',
    distractors: ['ab', 'abcd'],
    explanation: 'Because.',
    ...overrides,
  } as Exercise;
}

/** A minimal lesson that passes every rule. Tests break one thing at a time. */
export function validLesson(): Lesson {
  const phases: Exercise['phase'][] = [
    'recognize',
    'recognize',
    'recognize',
    'use',
    'use',
    'use',
    'use',
    'produce',
    'produce',
    'produce',
  ];
  return {
    schemaVersion: 1,
    id: 'en.test.lesson',
    language: 'en',
    instructionLanguage: 'es',
    area: 'verb-tenses',
    section: 'test-section',
    title: 'Test lesson',
    miniLesson: {
      examples: [{ text: 'Example one.' }, { text: 'Example two.' }],
      rule: 'A rule.',
    },
    items: [{ id: 'en.test.item', kind: 'rule', text: 'since + point', meaning: 'desde' }],
    exercises: phases.map((phase, index) => exercise(index + 1, { phase })),
  };
}

export function toFile(lesson: unknown, file = LESSON_FILE): ContentFile {
  return { file, text: JSON.stringify(lesson) };
}
