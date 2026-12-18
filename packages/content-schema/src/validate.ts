import { introRules } from './rules/intro-rules.ts';
import { lessonRules } from './rules/lesson-rules.ts';
import { issue, type ContentIssue } from './rules/types.ts';
import { SECTION_FILE, SITUATION_FILE } from './areas.ts';
import { situationExercises, situationRules } from './rules/situation-rules.ts';
import {
  lessonSchema,
  sectionSchema,
  situationSchema,
  type Lesson,
  type Section,
  type Situation,
} from './schema.ts';

/** A content file already read from disk. `file` is relative to the content root, with "/" separators. */
export interface ContentFile {
  file: string;
  text: string;
}

export interface ValidationResult {
  lessons: Lesson[];
  sections: Section[];
  situations: Situation[];
  issues: ContentIssue[];
}

function parseJson(file: string, text: string): { json?: unknown; issues: ContentIssue[] } {
  try {
    return { json: JSON.parse(text) as unknown, issues: [] };
  } catch (error) {
    return { issues: [issue(file, [], `invalid JSON: ${(error as Error).message}`)] };
  }
}

export function isSectionFile(file: string): boolean {
  return file.split('/').at(-1) === SECTION_FILE;
}

export function isSituationFile(file: string): boolean {
  return file.split('/').at(-1) === SITUATION_FILE;
}

/** Language, area and section folders must match the fields of a lesson or situation. */
function checkFolders(
  data: { language: string; area: string; section: string },
  file: string,
): ContentIssue[] {
  const parts = file.split('/');
  if (parts.length !== 4) {
    return [issue(file, [], 'files must live at <language>/<area>/<section>/<name>.json')];
  }
  const [language, area, section] = parts;
  const issues: ContentIssue[] = [];
  if (language !== data.language) {
    issues.push(
      issue(file, ['language'], `is "${data.language}" but the folder is "${String(language)}"`),
    );
  }
  if (area !== data.area) {
    issues.push(issue(file, ['area'], `is "${data.area}" but the folder is "${String(area)}"`));
  }
  if (section !== data.section) {
    issues.push(
      issue(file, ['section'], `is "${data.section}" but the folder is "${String(section)}"`),
    );
  }
  return issues;
}

/** Parses and validates one Situation file in isolation (ADR 0008). */
export function validateSituationFile({ file, text }: ContentFile): {
  situation?: Situation;
  issues: ContentIssue[];
} {
  const { json, issues: jsonIssues } = parseJson(file, text);
  if (jsonIssues.length > 0) return { issues: jsonIssues };

  const parsed = situationSchema.safeParse(json);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((zodIssue) =>
        issue(file, zodIssue.path.map(String), zodIssue.message),
      ),
    };
  }
  const situation = parsed.data;
  return {
    situation,
    issues: [
      ...checkFolders(situation, file),
      ...situationRules.flatMap((rule) => rule(situation, file)),
    ],
  };
}

/**
 * Lessons live at <language>/<area>/<section>/<name>.json, and the path must match the lesson fields.
 */
function checkPathMatchesLesson(lesson: Lesson, file: string): ContentIssue[] {
  const parts = file.split('/');
  if (parts.length !== 4) {
    return [issue(file, [], 'lesson files must live at <language>/<area>/<section>/<name>.json')];
  }
  const [language, area, section] = parts;
  const issues: ContentIssue[] = [];
  if (language !== lesson.language) {
    issues.push(
      issue(file, ['language'], `is "${lesson.language}" but the folder is "${String(language)}"`),
    );
  }
  if (area !== lesson.area) {
    issues.push(issue(file, ['area'], `is "${lesson.area}" but the folder is "${String(area)}"`));
  }
  if (section !== lesson.section) {
    issues.push(
      issue(file, ['section'], `is "${lesson.section}" but the folder is "${String(section)}"`),
    );
  }
  return issues;
}

/** Parses and validates one lesson file in isolation. */
export function validateLessonFile({ file, text }: ContentFile): {
  lesson?: Lesson;
  issues: ContentIssue[];
} {
  const { json, issues: jsonIssues } = parseJson(file, text);
  if (jsonIssues.length > 0) return { issues: jsonIssues };

  const parsed = lessonSchema.safeParse(json);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((zodIssue) =>
        issue(file, zodIssue.path.map(String), zodIssue.message),
      ),
    };
  }

  const lesson = parsed.data;
  const issues = [
    ...checkPathMatchesLesson(lesson, file),
    ...lessonRules.flatMap((rule) => rule(lesson, file)),
    ...introRules.flatMap((rule) => rule(lesson, file)),
  ];
  return { lesson, issues };
}

/** Parses and validates one section file (ADR 0006). Its folder must match its fields. */
export function validateSectionFile({ file, text }: ContentFile): {
  section?: Section;
  issues: ContentIssue[];
} {
  const { json, issues: jsonIssues } = parseJson(file, text);
  if (jsonIssues.length > 0) return { issues: jsonIssues };

  const parsed = sectionSchema.safeParse(json);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((zodIssue) =>
        issue(file, zodIssue.path.map(String), zodIssue.message),
      ),
    };
  }

  const section = parsed.data;
  const parts = file.split('/');
  if (parts.length !== 4) {
    return {
      issues: [
        issue(file, [], `section files must live at <language>/<area>/<section>/${SECTION_FILE}`),
      ],
    };
  }
  const [language, area, folder] = parts;
  const issues: ContentIssue[] = [];
  if (language !== section.language) {
    issues.push(
      issue(file, ['language'], `is "${section.language}" but the folder is "${String(language)}"`),
    );
  }
  if (area !== section.area) {
    issues.push(issue(file, ['area'], `is "${section.area}" but the folder is "${String(area)}"`));
  }
  if (folder !== section.id) {
    issues.push(issue(file, ['id'], `is "${section.id}" but the folder is "${String(folder)}"`));
  }
  return { section, issues };
}

/** Ids are referenced by the answer event log, so they must be unique across all content. */
function checkUniqueIds(
  lessons: { lesson: Lesson; file: string }[],
  situations: { situation: Situation; file: string }[] = [],
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const seen = new Map<string, string>();
  const claim = (id: string, file: string, path: (string | number)[]) => {
    const previous = seen.get(id);
    if (previous === undefined) {
      seen.set(id, file);
    } else {
      issues.push(issue(file, path, `id "${id}" is already used in ${previous}`));
    }
  };
  for (const { lesson, file } of lessons) {
    claim(lesson.id, file, ['id']);
    lesson.items.forEach((item, index) => {
      claim(item.id, file, ['items', index, 'id']);
    });
    lesson.exercises.forEach((exercise, index) => {
      claim(exercise.id, file, ['exercises', index, 'id']);
    });
  }
  for (const { situation, file } of situations) {
    claim(situation.id, file, ['id']);
    for (const { exercise, path } of situationExercises(situation))
      claim(exercise.id, file, [...path, 'id']);
  }
  return issues;
}

/**
 * A Situation belongs to an existing section and mixes that section: its turns only use items
 * of the section's lessons, and practice at least one item of each of them.
 */
function checkSituations(
  situations: { situation: Situation; file: string }[],
  sections: { section: Section; file: string }[],
  lessons: { lesson: Lesson; file: string }[],
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  for (const { situation, file } of situations) {
    const key = sectionKey(situation.language, situation.area, situation.section);
    if (
      !sections.some(
        ({ section }) => sectionKey(section.language, section.area, section.id) === key,
      )
    ) {
      issues.push(
        issue(
          file,
          ['section'],
          `section "${situation.section}" has no ${SECTION_FILE} in its folder`,
        ),
      );
      continue;
    }
    const sectionLessons = lessons
      .map(({ lesson }) => lesson)
      .filter((lesson) => sectionKey(lesson.language, lesson.area, lesson.section) === key);
    const itemLesson = new Map<string, string>();
    for (const lesson of sectionLessons)
      for (const item of lesson.items) itemLesson.set(item.id, lesson.id);

    const practiced = new Set<string>();
    for (const { exercise, path } of situationExercises(situation)) {
      exercise.itemIds.forEach((itemId, index) => {
        const lessonId = itemLesson.get(itemId);
        if (lessonId === undefined) {
          issues.push(
            issue(
              file,
              [...path, 'itemIds', index],
              `item "${itemId}" is not in a lesson of this section`,
            ),
          );
        } else {
          practiced.add(lessonId);
        }
      });
    }
    for (const lesson of sectionLessons) {
      if (!practiced.has(lesson.id)) {
        issues.push(issue(file, ['steps'], `does not practice any item of lesson "${lesson.id}"`));
      }
    }
  }
  return issues;
}

const sectionKey = (language: string, area: string, section: string) =>
  `${language}/${area}/${section}`;

/**
 * Sections and lessons fit together: every lesson's folder has a section file, every
 * section has lessons, and sections of the same area have different orders.
 */
function checkSections(
  sections: { section: Section; file: string }[],
  lessons: { lesson: Lesson; file: string }[],
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const known = new Set(
    sections.map(({ section }) => sectionKey(section.language, section.area, section.id)),
  );
  const withLessons = new Set<string>();

  for (const { lesson, file } of lessons) {
    const key = sectionKey(lesson.language, lesson.area, lesson.section);
    withLessons.add(key);
    if (!known.has(key)) {
      issues.push(
        issue(
          file,
          ['section'],
          `section "${lesson.section}" has no ${SECTION_FILE} in its folder`,
        ),
      );
    }
  }

  const orders = new Map<string, string>();
  for (const { section, file } of sections) {
    if (!withLessons.has(sectionKey(section.language, section.area, section.id))) {
      issues.push(issue(file, [], `section "${section.id}" has no lessons`));
    }
    const orderKey = `${section.language}/${section.area}#${String(section.order)}`;
    const previous = orders.get(orderKey);
    if (previous === undefined) {
      orders.set(orderKey, file);
    } else {
      issues.push(
        issue(file, ['order'], `order ${String(section.order)} is already used in ${previous}`),
      );
    }
  }
  return issues;
}

/** Validates a whole content tree: every file on its own, then rules across files. */
export function validateContent(files: ContentFile[]): ValidationResult {
  const lessons: { lesson: Lesson; file: string }[] = [];
  const sections: { section: Section; file: string }[] = [];
  const situations: { situation: Situation; file: string }[] = [];
  const issues: ContentIssue[] = [];
  for (const contentFile of files) {
    if (isSectionFile(contentFile.file)) {
      const result = validateSectionFile(contentFile);
      issues.push(...result.issues);
      if (result.section) sections.push({ section: result.section, file: contentFile.file });
    } else if (isSituationFile(contentFile.file)) {
      const result = validateSituationFile(contentFile);
      issues.push(...result.issues);
      if (result.situation)
        situations.push({ situation: result.situation, file: contentFile.file });
    } else {
      const result = validateLessonFile(contentFile);
      issues.push(...result.issues);
      if (result.lesson) lessons.push({ lesson: result.lesson, file: contentFile.file });
    }
  }
  issues.push(
    ...checkUniqueIds(lessons, situations),
    ...checkSections(sections, lessons),
    ...checkSituations(situations, sections, lessons),
  );
  return {
    lessons: lessons.map((v) => v.lesson),
    sections: sections.map((v) => v.section),
    situations: situations.map((v) => v.situation),
    issues,
  };
}
