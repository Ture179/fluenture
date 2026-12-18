import type { Exercise, FocusItem, Lesson } from '../src/schema.ts';
import type { ContentFile } from '../src/validate.ts';

export const LESSON_FILE = 'en/verb-tenses/test-section/lesson.json';

/** Two focus items with their own page and one supporting item covered by the key point. */
export const ITEM_IDS = ['en.test.item', 'en.test.item-b', 'en.test.support'] as const;

export function focusItem(id: string, word: string): FocusItem {
  return {
    id,
    role: 'focus',
    kind: 'word',
    text: word,
    meaning: `meaning of ${word}`,
    hint: `hint for ${word}`,
    pronunciation: `${word.toUpperCase()}-ish`,
    explanation: `What ${word} is.`,
    goesWith: ['one', 'two'],
    examples: [
      { text: `First ${word} example.`, translation: 'Primer ejemplo.', highlight: word },
      { text: `Second ${word} example.`, translation: 'Segundo ejemplo.', highlight: word },
    ],
    commonMistake: { wrong: `Wrong ${word}.`, right: `Right ${word}.`, why: 'Because.' },
  };
}

/** Spreads the exercises over the three items so every item is practiced. */
function itemFor(index: number): string {
  return ITEM_IDS[index % ITEM_IDS.length] ?? ITEM_IDS[0];
}

function exercise(index: number, overrides: Partial<Exercise> & Pick<Exercise, 'phase'>): Exercise {
  const id = `en.test.ex-${String(index).padStart(2, '0')}`;
  if (overrides.type === 'fill-blank' || overrides.phase === 'produce') {
    return {
      id,
      type: 'fill-blank',
      itemIds: [itemFor(index)],
      sentence: 'I have lived here ___ 2020.',
      answer: 'since',
      explanation: 'A starting point takes since.',
      ...overrides,
    } as Exercise;
  }
  return {
    id,
    type: 'multiple-choice',
    itemIds: [itemFor(index)],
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
    schemaVersion: 2,
    id: 'en.test.lesson',
    language: 'en',
    instructionLanguage: 'es',
    area: 'verb-tenses',
    section: 'test-section',
    title: 'Test lesson',
    intro: {
      idea: {
        text: 'The idea of the lesson.',
        dialogue: [
          {
            speaker: 'A',
            text: "I've lived here for years.",
            translation: 'Vivo acá hace años.',
            highlights: ['for'],
          },
          {
            speaker: 'B',
            text: 'Since when?',
            translation: '¿Desde cuándo?',
            highlights: ['Since'],
          },
        ],
      },
      summary: {
        table: { rows: [{ label: 'Answers', values: ['how long?', 'since when?'] }] },
        keyPoint: { text: 'Both take the present perfect.', itemIds: ['en.test.support'] },
        commonMistake: {
          wrong: 'I live here since 2020.',
          right: "I've lived here since 2020.",
          why: 'Spanish uses the present.',
        },
      },
    },
    items: [
      focusItem('en.test.item', 'for'),
      focusItem('en.test.item-b', 'since'),
      {
        id: 'en.test.support',
        role: 'supporting',
        kind: 'rule',
        text: 'present perfect',
        meaning: 'algo que sigue',
      },
    ],
    exercises: phases.map((phase, index) => exercise(index + 1, { phase })),
  };
}

export const SECTION_PATH = 'en/verb-tenses/test-section/_section.json';

export function validSection(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    id: 'test-section',
    language: 'en',
    area: 'verb-tenses',
    title: 'Test section',
    order: 1,
    ...overrides,
  };
}

export function toFile(lesson: unknown, file = LESSON_FILE): ContentFile {
  return { file, text: JSON.stringify(lesson) };
}
