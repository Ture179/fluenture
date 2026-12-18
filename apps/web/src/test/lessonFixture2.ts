import type { Lesson } from '@fluenture/content-schema';

/** A second lesson in another section, used as a source of reviews. */
export const testLesson2: Lesson = {
  schemaVersion: 2,
  id: 'en.test.past-simple',
  language: 'en',
  instructionLanguage: 'es',
  area: 'verb-tenses',
  section: 'past-simple',
  title: 'Contar lo que pasó',
  intro: {
    idea: { text: 'El pasado simple.' },
    summary: { keyPoint: { text: 'Went es irregular.', itemIds: [] } },
  },
  items: [
    {
      id: 'en.test.went',
      role: 'focus',
      kind: 'word',
      text: 'went',
      meaning: 'fue, fui',
      explanation: 'Pasado de go.',
      examples: [
        { text: 'We went home.', translation: 'Fuimos a casa.', highlight: 'went' },
        { text: 'She went out.', translation: 'Ella salió.', highlight: 'went' },
      ],
    },
  ],
  exercises: [
    {
      id: 'en.test.past-simple.ex-01',
      type: 'multiple-choice',
      phase: 'use',
      itemIds: ['en.test.went'],
      prompt: 'Yesterday we ___ to the beach.',
      answer: 'went',
      distractors: ['goed', 'go'],
      explanation: 'Go es irregular: went.',
    },
    {
      id: 'en.test.past-simple.ex-02',
      type: 'multiple-choice',
      phase: 'recognize',
      itemIds: ['en.test.went'],
      prompt: '¿Cuál es el pasado de go?',
      answer: 'went',
      distractors: ['goed', 'gone'],
      explanation: 'Go es irregular: went.',
    },
  ],
};
