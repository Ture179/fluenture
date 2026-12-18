import type { Situation } from '@fluenture/content-schema';

/** A short Situation over the test lesson's items. Independent of the real content. */
export const testSituation: Situation = {
  schemaVersion: 1,
  id: 'en.test.situation',
  language: 'en',
  instructionLanguage: 'es',
  area: 'verb-tenses',
  section: 'for-since',
  title: 'Situación: en el bar',
  setting: 'Charlás con Sam sobre cuánto hace que vivís en la ciudad.',
  steps: [
    {
      kind: 'line',
      speaker: 'Sam',
      text: 'How long have you lived here?',
      translation: '¿Hace cuánto que vivís acá?',
    },
    {
      kind: 'turn',
      exercise: {
        id: 'en.test.situation.turn-01',
        type: 'multiple-choice',
        phase: 'use',
        itemIds: ['en.test.for'],
        prompt: 'Hace tres años. ¿Qué decís?',
        answer: 'For three years.',
        distractors: ['Since three years.', 'During three years.'],
        explanation: 'Un período va con for.',
      },
    },
    {
      kind: 'line',
      speaker: 'Sam',
      text: 'Nice! Since when exactly?',
      translation: '¡Qué bueno! ¿Desde cuándo exactamente?',
    },
    {
      kind: 'turn',
      exercise: {
        id: 'en.test.situation.turn-02',
        type: 'fill-blank',
        phase: 'produce',
        itemIds: ['en.test.since'],
        instruction: 'Respondé con el año.',
        sentence: '___ 2021.',
        answer: 'Since',
        explanation: 'Un momento de inicio va con since.',
      },
    },
  ],
};
