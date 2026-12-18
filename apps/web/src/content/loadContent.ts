import type { Lesson, Section, Situation } from '@fluenture/content-schema';
import { SECTION_FILE, SITUATION_FILE } from '@fluenture/content-schema/areas';

import { buildCatalog, type Catalog } from './catalog';

/**
 * Bundles every content file into the app at build time, so browsing works offline.
 * Files are validated in CI by the content validator (ADR 0003, 0005, 0006), so they are
 * trusted here instead of being parsed again at runtime, which would bundle Zod.
 */
const files = import.meta.glob<unknown>('../../../../content/**/*.json', {
  eager: true,
  import: 'default',
});

export interface Content {
  catalog: Catalog;
  /** Full lessons by id, for the lesson screens. */
  lessons: ReadonlyMap<string, Lesson>;
  /** Situation lessons by id (ADR 0008). */
  situations: ReadonlyMap<string, Situation>;
}

export function loadContent(): Content {
  const sections: Section[] = [];
  const lessons: Lesson[] = [];
  const situations: Situation[] = [];
  for (const [path, data] of Object.entries(files)) {
    if (path.endsWith(`/${SECTION_FILE}`)) sections.push(data as Section);
    else if (path.endsWith(`/${SITUATION_FILE}`)) situations.push(data as Situation);
    else lessons.push(data as Lesson);
  }
  return {
    catalog: buildCatalog(sections, lessons, situations),
    lessons: new Map(lessons.map((lesson) => [lesson.id, lesson])),
    situations: new Map(situations.map((situation) => [situation.id, situation])),
  };
}
