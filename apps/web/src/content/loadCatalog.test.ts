import { describe, expect, it } from 'vitest';

import { findSection } from './catalog';
import { loadCatalog } from './loadCatalog';

describe('loadCatalog', () => {
  it('bundles the real content of the repository', () => {
    const catalog = loadCatalog();
    const forSince = findSection(catalog, 'en', 'verb-tenses', 'for-since');
    expect(forSince?.title).toBe('For y since');
    expect(forSince?.lessons.length).toBeGreaterThan(0);
  });
});
