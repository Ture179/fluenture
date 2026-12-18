import { AREAS, type Area } from '@fluenture/content-schema/areas';
import type { Lesson, Section } from '@fluenture/content-schema';

/**
 * What the learner can browse: language -> area -> section -> lesson (spec section 3).
 * Built from the content files at build time; pure and independent of how files are read.
 */

export interface LessonSummary {
  id: string;
  title: string;
}

export interface SectionEntry {
  id: string;
  title: string;
  order: number;
  lessons: LessonSummary[];
}

export interface AreaEntry {
  area: Area;
  /** Empty when the area has no content yet ("Próximamente"). */
  sections: SectionEntry[];
}

export interface LanguageEntry {
  code: string;
  /** Every area of the app, in display order, with or without content. */
  areas: AreaEntry[];
}

export interface Catalog {
  languages: LanguageEntry[];
}

export function buildCatalog(sections: readonly Section[], lessons: readonly Lesson[]): Catalog {
  const lessonsBySection = new Map<string, LessonSummary[]>();
  for (const lesson of lessons) {
    const key = `${lesson.language}/${lesson.area}/${lesson.section}`;
    const list = lessonsBySection.get(key) ?? [];
    list.push({ id: lesson.id, title: lesson.title });
    lessonsBySection.set(key, list);
  }

  const languageCodes = [...new Set(sections.map((section) => section.language))].sort();

  return {
    languages: languageCodes.map((code) => ({
      code,
      areas: AREAS.map((area) => ({
        area,
        sections: sections
          .filter((section) => section.language === code && section.area === area)
          .map((section) => ({
            id: section.id,
            title: section.title,
            order: section.order,
            lessons: (lessonsBySection.get(`${code}/${area}/${section.id}`) ?? []).sort((a, b) =>
              a.id.localeCompare(b.id),
            ),
          }))
          .filter((section) => section.lessons.length > 0)
          .sort((a, b) => a.order - b.order),
      })),
    })),
  };
}

export function findLanguage(catalog: Catalog, code: string): LanguageEntry | undefined {
  return catalog.languages.find((language) => language.code === code);
}

export function findArea(catalog: Catalog, code: string, area: string): AreaEntry | undefined {
  return findLanguage(catalog, code)?.areas.find((entry) => entry.area === area);
}

export function findSection(
  catalog: Catalog,
  code: string,
  area: string,
  section: string,
): SectionEntry | undefined {
  return findArea(catalog, code, area)?.sections.find((entry) => entry.id === section);
}
