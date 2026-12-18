import { describe, expect, it } from 'vitest';

import { findSection } from './catalog';
import { loadContent } from './loadContent';

describe('loadContent', () => {
  it('bundles the real content of the repository', () => {
    const { catalog, lessons } = loadContent();
    const forSince = findSection(catalog, 'en', 'verb-tenses', 'for-since');
    expect(forSince?.title).toBe('For y since');
    expect(forSince?.lessons.length).toBeGreaterThan(0);
    for (const summary of forSince?.lessons ?? []) {
      expect(lessons.get(summary.id)?.intro.idea.text).toBeTruthy();
    }
  });
});
