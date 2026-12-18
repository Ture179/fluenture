import { introRules } from './rules/intro-rules.ts';
import { lessonRules } from './rules/lesson-rules.ts';
import { issue, type ContentIssue } from './rules/types.ts';
import { lessonSchema, type Lesson } from './schema.ts';

/** A content file already read from disk. `file` is relative to the content root, with "/" separators. */
export interface ContentFile {
  file: string;
  text: string;
}

export interface ValidationResult {
  lessons: Lesson[];
  issues: ContentIssue[];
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
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { issues: [issue(file, [], `invalid JSON: ${(error as Error).message}`)] };
  }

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

/** Ids are referenced by the answer event log, so they must be unique across all content. */
function checkUniqueIds(lessons: { lesson: Lesson; file: string }[]): ContentIssue[] {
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
  return issues;
}

/** Validates a whole content tree: every file on its own, then rules across files. */
export function validateContent(files: ContentFile[]): ValidationResult {
  const valid: { lesson: Lesson; file: string }[] = [];
  const issues: ContentIssue[] = [];
  for (const contentFile of files) {
    const result = validateLessonFile(contentFile);
    issues.push(...result.issues);
    if (result.lesson) valid.push({ lesson: result.lesson, file: contentFile.file });
  }
  issues.push(...checkUniqueIds(valid));
  return { lessons: valid.map((v) => v.lesson), issues };
}
