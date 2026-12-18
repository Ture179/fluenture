import { describe, expect, it } from 'vitest';

import { validateContent, validateSectionFile } from '../src/validate.ts';
import { LESSON_FILE, SECTION_PATH, toFile, validLesson, validSection } from './fixtures.ts';

function messages(files: Parameters<typeof validateContent>[0]): string[] {
  return validateContent(files).issues.map((i) => `${i.file} (${i.path}): ${i.message}`);
}

describe('section files (ADR 0006)', () => {
  it('accepts a section with its lessons', () => {
    const result = validateContent([toFile(validSection(), SECTION_PATH), toFile(validLesson())]);
    expect(result.issues).toEqual([]);
    expect(result.sections).toHaveLength(1);
    expect(result.lessons).toHaveLength(1);
  });

  it('requires a title and a positive order', () => {
    const { issues } = validateSectionFile(
      toFile(validSection({ title: '', order: 0 }), SECTION_PATH),
    );
    expect(issues.map((i) => i.path).sort()).toEqual(['order', 'title']);
  });

  it('requires the folder to match language, area and id', () => {
    const { issues } = validateSectionFile(
      toFile(validSection(), 'it/expressions/other/_section.json'),
    );
    expect(issues.map((i) => i.path).sort()).toEqual(['area', 'id', 'language']);
  });

  it('fails when a lesson folder has no section file', () => {
    expect(messages([toFile(validLesson())])).toContainEqual(
      `${LESSON_FILE} (section): section "test-section" has no _section.json in its folder`,
    );
  });

  it('fails when a section has no lessons', () => {
    expect(messages([toFile(validSection(), SECTION_PATH)])).toContainEqual(
      `${SECTION_PATH} (): section "test-section" has no lessons`,
    );
  });

  it('fails when two sections of the same area share an order', () => {
    const other = { ...validLesson(), id: 'en.test.lesson-2', section: 'other' };
    // Item and exercise ids must stay unique across files.
    other.items = other.items.map((item) => ({ ...item, id: `${item.id}-2` }));
    other.intro.summary.keyPoint.itemIds = ['en.test.support-2'];
    other.exercises = other.exercises.map((exercise) => ({
      ...exercise,
      id: `${exercise.id}-2`,
      itemIds: exercise.itemIds.map((id) => `${id}-2`),
    }));

    const issues = messages([
      toFile(validSection(), SECTION_PATH),
      toFile(validLesson()),
      toFile(validSection({ id: 'other' }), 'en/verb-tenses/other/_section.json'),
      toFile(other, 'en/verb-tenses/other/lesson.json'),
    ]);
    expect(issues).toEqual([
      `en/verb-tenses/other/_section.json (order): order 1 is already used in ${SECTION_PATH}`,
    ]);
  });
});
