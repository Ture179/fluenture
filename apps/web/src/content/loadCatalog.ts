import type { Lesson, Section } from '@fluenture/content-schema';
import { SECTION_FILE } from '@fluenture/content-schema/areas';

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

export function loadCatalog(): Catalog {
  const sections: Section[] = [];
  const lessons: Lesson[] = [];
  for (const [path, data] of Object.entries(files)) {
    if (path.endsWith(`/${SECTION_FILE}`)) sections.push(data as Section);
    else lessons.push(data as Lesson);
  }
  return buildCatalog(sections, lessons);
}
