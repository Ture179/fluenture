import { AREAS } from '@fluenture/content-schema/areas';

import type { Catalog, SectionEntry } from '../content/catalog';
import { testLesson } from './lessonFixture';
import { testLesson2 } from './lessonFixture2';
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
      { id: testLesson2.id, title: testLesson2.title },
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

export const testLessons = new Map([
  [testLesson.id, testLesson],
  [testLesson2.id, testLesson2],
]);
export const testSituations = new Map([[testSituation.id, testSituation]]);
