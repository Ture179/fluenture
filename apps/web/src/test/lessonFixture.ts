import type { Lesson } from '@fluenture/content-schema';

/**
 * A small but complete lesson for screen tests: two focus items, one supporting item,
 * summary with table, key point and mistake. Independent of the real content.
 */
export const testLesson: Lesson = {
  schemaVersion: 2,
  id: 'en.test.for-since',
  language: 'en',
  instructionLanguage: 'es',
  area: 'verb-tenses',
  section: 'for-since',
  title: 'Cuánto hace que pasa algo',
  intro: {
    idea: {
      text: 'En español decimos hace y desde. En inglés, cada idea tiene su palabra:',
      dialogue: [
        {
          speaker: 'Sam',
          text: 'How long have you lived here?',
          translation: '¿Hace cuánto que vivís acá?',
        },
        {
          speaker: 'Ana',
          text: 'For three years, since 2021.',
          translation: 'Hace tres años, desde 2021.',
          highlights: ['For', 'since'],
        },
      ],
    },
    summary: {
      table: {
        rows: [
          { label: 'Responde', values: ['¿cuánto tiempo?', '¿desde cuándo?'] },
          { label: 'Ejemplo', values: ['three years', '2021'] },
        ],
      },
      keyPoint: { text: 'Los dos van con present perfect.', itemIds: ['en.test.pp'] },
      commonMistake: {
        wrong: 'I live here since 2021.',
        right: "I've lived here since 2021.",
        why: 'En inglés va present perfect.',
      },
    },
  },
  items: [
    {
      id: 'en.test.for',
      role: 'focus',
      kind: 'word',
      text: 'for',
      meaning: 'cuánto dura',
      hint: 'un período',
      pronunciation: 'for',
      explanation: 'Marca un período.',
      goesWith: ['three years', 'ages'],
      examples: [
        {
          text: "I've lived here for three years.",
          translation: 'Vivo acá hace tres años.',
          highlight: 'for',
        },
        { text: "I've waited for ages.", translation: 'Espero hace siglos.', highlight: 'for' },
      ],
      commonMistake: {
        wrong: "I've lived here since three years.",
        right: "I've lived here for three years.",
        why: 'Three years es un período.',
      },
    },
    {
      id: 'en.test.since',
      role: 'focus',
      kind: 'word',
      text: 'since',
      meaning: 'desde cuándo',
      hint: 'un momento',
      pronunciation: 'SINS',
      explanation: 'Marca el momento de inicio.',
      goesWith: ['2021', 'Monday'],
      examples: [
        {
          text: "I've lived here since 2021.",
          translation: 'Vivo acá desde 2021.',
          highlight: 'since',
        },
        {
          text: "We've been friends since school.",
          translation: 'Somos amigos desde la escuela.',
          highlight: 'since',
        },
      ],
      commonMistake: {
        wrong: "I've lived here for 2021.",
        right: "I've lived here since 2021.",
        why: '2021 es un momento.',
      },
    },
    {
      id: 'en.test.pp',
      role: 'supporting',
      kind: 'rule',
      text: 'present perfect',
      meaning: 'algo que sigue',
    },
  ],
  exercises: [
    {
      id: 'en.test.for-since.ex-01',
      type: 'multiple-choice',
      phase: 'recognize',
      itemIds: ['en.test.for'],
      prompt: "I've lived here ___ three years.",
      answer: 'for',
      distractors: ['since', 'during', 'from'],
      explanation: 'Three years es un período: va for.',
    },
    {
      id: 'en.test.for-since.ex-02',
      type: 'fill-blank',
      phase: 'use',
      itemIds: ['en.test.since'],
      instruction: 'Elegí la palabra que completa la oración.',
      sentence: "I've lived here ___ 2021.",
      answer: 'since',
      distractors: ['for', 'from'],
      explanation: '2021 es un momento: va since.',
    },
    {
      id: 'en.test.for-since.ex-03',
      type: 'fill-blank',
      phase: 'produce',
      itemIds: ['en.test.pp'],
      instruction: 'Completá con live en present perfect.',
      sentence: 'We ___ here since 2020.',
      answer: 'have lived',
      acceptedAlternatives: ["'ve lived"],
      explanation: 'Algo que empezó y sigue: present perfect.',
    },
    {
      id: 'en.test.for-since.ex-04',
      type: 'fill-blank',
      phase: 'produce',
      itemIds: ['en.test.for'],
      instruction: 'Completá: ahogado de trabajo.',
      sentence: "I'm ___ this week.",
      answer: 'swamped',
      explanation: 'Swamped es estar ahogado de trabajo.',
    },
  ],
};
