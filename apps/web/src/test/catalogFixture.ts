import { AREAS } from '@fluenture/content-schema/areas';

import type { Catalog, SectionEntry } from '../content/catalog';
import { testLesson } from './lessonFixture';
import { testSituation } from './situationFixture';

const verbTenses: SectionEntry[] = [
  {
    id: 'for-since',
    title: 'For y since',
    order: 1,
    lessons: [{ id: testLesson.id, title: testLesson.title }],
    situation: { id: testSituation.id, title: testSituation.title },
  },
  {
    id: 'past-simple',
    title: 'Past simple',
    order: 2,
    lessons: [
      { id: 'l2', title: 'Lección 2' },
      { id: 'l3', title: 'Lección 3' },
    ],
  },
];

/** English with content only in Verb tenses. Tests do not depend on the real content. */
export const testCatalog: Catalog = {
  languages: [
    {
      code: 'en',
      areas: AREAS.map((area) => ({ area, sections: area === 'verb-tenses' ? verbTenses : [] })),
    },
  ],
};

export const testLessons = new Map([[testLesson.id, testLesson]]);
export const testSituations = new Map([[testSituation.id, testSituation]]);
