import type { Lesson, Section, Situation } from '@fluenture/content-schema';
import { AREAS } from '@fluenture/content-schema/areas';
import { describe, expect, it } from 'vitest';

import { buildCatalog, findArea, findSection } from './catalog';

function section(id: string, order: number, area: Section['area'] = 'verb-tenses'): Section {
  return { schemaVersion: 1, id, language: 'en', area, title: `Title ${id}`, order };
}

/** Only the fields the catalog reads; the rest of a lesson is irrelevant here. */
function lesson(id: string, sectionId: string, area: Lesson['area'] = 'verb-tenses'): Lesson {
  return { id, language: 'en', area, section: sectionId, title: `Lesson ${id}` } as Lesson;
}

describe('buildCatalog', () => {
  it('lists every area in display order, with or without content', () => {
    const catalog = buildCatalog([section('a', 1)], [lesson('l1', 'a')]);
    expect(catalog.languages.map((l) => l.code)).toEqual(['en']);
    expect(catalog.languages[0]?.areas.map((a) => a.area)).toEqual([...AREAS]);
    expect(findArea(catalog, 'en', 'expressions')?.sections).toEqual([]);
  });

  it('orders sections by their suggested order, not by file order', () => {
    const catalog = buildCatalog(
      [section('third', 3), section('first', 1), section('second', 2)],
      [lesson('l1', 'first'), lesson('l2', 'second'), lesson('l3', 'third')],
    );
    expect(findArea(catalog, 'en', 'verb-tenses')?.sections.map((s) => s.id)).toEqual([
      'first',
      'second',
      'third',
    ]);
  });

  it('groups lessons under their section', () => {
    const catalog = buildCatalog([section('a', 1)], [lesson('en.a.2', 'a'), lesson('en.a.1', 'a')]);
    expect(findSection(catalog, 'en', 'verb-tenses', 'a')?.lessons).toEqual([
      { id: 'en.a.1', title: 'Lesson en.a.1' },
      { id: 'en.a.2', title: 'Lesson en.a.2' },
    ]);
  });

  it('keeps languages apart', () => {
    const italian: Section = { ...section('a', 1), language: 'it' };
    const catalog = buildCatalog(
      [section('a', 1), italian],
      [lesson('l1', 'a'), { ...lesson('l2', 'a'), language: 'it' }],
    );
    expect(catalog.languages.map((l) => l.code)).toEqual(['en', 'it']);
    expect(findSection(catalog, 'it', 'verb-tenses', 'a')?.lessons.map((l) => l.id)).toEqual([
      'l2',
    ]);
  });

  it('attaches the Situation to its section', () => {
    const situation = {
      id: 'en.a.situation',
      language: 'en',
      area: 'verb-tenses',
      section: 'a',
      title: 'Charla',
    } as Situation;
    const catalog = buildCatalog(
      [section('a', 1), section('b', 2)],
      [lesson('l1', 'a'), lesson('l2', 'b')],
      [situation],
    );
    expect(findSection(catalog, 'en', 'verb-tenses', 'a')?.situation).toEqual({
      id: 'en.a.situation',
      title: 'Charla',
    });
    expect(findSection(catalog, 'en', 'verb-tenses', 'b')).not.toHaveProperty('situation');
  });

  it('returns nothing for unknown language, area or section', () => {
    const catalog = buildCatalog([section('a', 1)], [lesson('l1', 'a')]);
    expect(findArea(catalog, 'fr', 'verb-tenses')).toBeUndefined();
    expect(findArea(catalog, 'en', 'nope')).toBeUndefined();
    expect(findSection(catalog, 'en', 'verb-tenses', 'nope')).toBeUndefined();
  });
});
