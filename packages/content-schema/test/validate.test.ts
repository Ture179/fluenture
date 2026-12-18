import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { describe, expect, it } from 'vitest';

import { normalizeAnswer } from '../src/rules/lesson-rules.ts';
import type { Exercise, Lesson } from '../src/schema.ts';
import { validateContent, validateLessonFile, type ContentFile } from '../src/validate.ts';
import { LESSON_FILE, SECTION_PATH, toFile, validLesson, validSection } from './fixtures.ts';

function issuesOf(lesson: unknown, file = LESSON_FILE) {
  return validateLessonFile(toFile(lesson, file)).issues;
}

function messages(lesson: unknown) {
  return issuesOf(lesson).map((i) => `${i.path}: ${i.message}`);
}

function withExercise(lesson: Lesson, index: number, patch: Partial<Exercise>): Lesson {
  const exercises = [...lesson.exercises];
  exercises[index] = { ...exercises[index], ...patch } as Exercise;
  return { ...lesson, exercises };
}

describe('validateLessonFile', () => {
  it('accepts a valid lesson', () => {
    expect(issuesOf(validLesson())).toEqual([]);
  });

  describe('schema', () => {
    it('reports invalid JSON with the file name', () => {
      const result = validateLessonFile({ file: LESSON_FILE, text: '{ not json' });
      expect(result.issues).toHaveLength(1);
      expect(result.issues[0]?.file).toBe(LESSON_FILE);
      expect(result.issues[0]?.message).toMatch(/invalid JSON/);
    });

    it('names the file and the missing field', () => {
      const withoutTitle: Partial<Lesson> = validLesson();
      delete withoutTitle.title;
      const issues = issuesOf(withoutTitle);
      expect(issues).toContainEqual(expect.objectContaining({ file: LESSON_FILE, path: 'title' }));
    });

    it('names the path of a nested invalid field', () => {
      const lesson = withExercise(validLesson(), 2, { explanation: '' });
      expect(issuesOf(lesson)).toContainEqual(
        expect.objectContaining({ path: 'exercises.2.explanation' }),
      );
    });

    it('rejects unknown fields, so typos do not pass silently', () => {
      expect(messages({ ...validLesson(), titel: 'Typo' }).join()).toMatch(/titel/);
    });

    it('rejects ids that are not lowercase and dot or dash separated', () => {
      expect(messages({ ...validLesson(), id: 'En Test' })).toContainEqual(
        expect.stringMatching(/^id:/),
      );
    });
  });

  describe('path', () => {
    it('requires the folder to match language, area and section', () => {
      const issues = issuesOf(validLesson(), 'it/expressions/other/lesson.json');
      expect(issues.map((i) => i.path).sort()).toEqual(['area', 'language', 'section']);
    });

    it('requires the <language>/<area>/<section>/<name>.json layout', () => {
      expect(issuesOf(validLesson(), 'lesson.json')[0]?.message).toMatch(/must live at/);
    });
  });

  describe('exactly one correct answer', () => {
    it('fails when a distractor equals the answer, ignoring case, spaces and final period', () => {
      const lesson = withExercise(validLesson(), 0, {
        answer: 'I have lived here.',
        distractors: ['  i have  LIVED here', 'Other'],
      });
      expect(messages(lesson)).toContainEqual(
        expect.stringMatching(/exercises\.0\.distractors\.0: .*also a correct answer/),
      );
    });

    it('fails when a distractor equals an accepted alternative', () => {
      const lesson = validLesson();
      lesson.exercises[3] = {
        id: 'en.test.ex-04',
        type: 'fill-blank',
        phase: 'use',
        itemIds: ['en.test.item'],
        sentence: 'We ___ here.',
        answer: 'have lived',
        acceptedAlternatives: ["'ve lived"],
        distractors: ["'ve lived", 'live'],
        explanation: 'Because.',
      };
      expect(messages(lesson).join()).toMatch(/also a correct answer/);
    });

    it('fails on repeated distractors', () => {
      const lesson = withExercise(validLesson(), 0, { distractors: ['ab', 'AB'] });
      expect(messages(lesson).join()).toMatch(/is repeated/);
    });
  });

  describe('fill-blank', () => {
    it('requires exactly one blank marker', () => {
      const none = withExercise(validLesson(), 7, { sentence: 'No blank here.' });
      const two = withExercise(validLesson(), 7, { sentence: '___ and ___' });
      expect(messages(none).join()).toMatch(/found 0/);
      expect(messages(two).join()).toMatch(/found 2/);
    });
  });

  describe('phases', () => {
    it('rejects options in produce-phase exercises', () => {
      const lesson = withExercise(validLesson(), 9, { distractors: ['for', 'during'] });
      expect(messages(lesson).join()).toMatch(/produce-phase exercises must not offer options/);
    });

    it('requires a minimum number of exercises per phase', () => {
      const lesson = validLesson();
      const fewer = { ...lesson, exercises: lesson.exercises.slice(1) };
      expect(messages(fewer).join()).toMatch(/at least 3 "recognize" exercises \(found 2\)/);
    });
  });

  describe('items', () => {
    it('fails when an exercise references an unknown item', () => {
      const lesson = withExercise(validLesson(), 0, { itemIds: ['en.test.missing'] });
      expect(messages(lesson).join()).toMatch(/unknown item "en.test.missing"/);
    });

    it('fails when an item is never practiced', () => {
      const lesson = validLesson();
      lesson.items.push({
        id: 'en.test.unused',
        role: 'supporting',
        kind: 'word',
        text: 'x',
        meaning: 'y',
      });
      lesson.intro.summary.keyPoint.itemIds.push('en.test.unused');
      expect(messages(lesson).join()).toMatch(/"en.test.unused" is not practiced/);
    });
  });

  describe('answer length bias', () => {
    it('fails when the answer is usually the longest option', () => {
      let lesson = validLesson();
      for (const index of [0, 1, 2, 3, 4, 5, 6]) {
        lesson = withExercise(lesson, index, {
          answer: 'the longest one',
          distractors: ['a', 'b'],
        });
      }
      expect(messages(lesson).join()).toMatch(/longest option in 7 of 7/);
    });

    it('does not count ties as the answer being the longest', () => {
      let lesson = validLesson();
      for (const index of [0, 1, 2, 3, 4, 5, 6]) {
        lesson = withExercise(lesson, index, { answer: 'abc', distractors: ['xyz', 'a'] });
      }
      expect(issuesOf(lesson)).toEqual([]);
    });
  });
});

describe('validateContent', () => {
  it('fails when an id is reused in another file', () => {
    const first = validLesson();
    const second = { ...validLesson(), id: 'en.test.lesson-2' };
    const { issues } = validateContent([
      toFile(validSection(), SECTION_PATH),
      toFile(first),
      toFile(second, 'en/verb-tenses/test-section/lesson-2.json'),
    ]);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues.every((i) => i.message.includes('already used in'))).toBe(true);
    expect(issues[0]?.file).toBe('en/verb-tenses/test-section/lesson-2.json');
  });

  it('accepts the real content in the repository', () => {
    const root = join(import.meta.dirname, '..', '..', '..', 'content');
    const files: ContentFile[] = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => {
        const absolute = join(entry.parentPath, entry.name);
        return {
          file: relative(root, absolute).split(sep).join('/'),
          text: readFileSync(absolute, 'utf8'),
        };
      });

    const { issues, lessons } = validateContent(files);
    expect(issues).toEqual([]);
    expect(lessons.length).toBeGreaterThan(0);
  });
});

describe('normalizeAnswer', () => {
  it('ignores case, surrounding and repeated spaces, and final punctuation', () => {
    expect(normalizeAnswer('  I  have LIVED here. ')).toBe('i have lived here');
    expect(normalizeAnswer('Really?!')).toBe('really');
  });

  it('treats curly and straight apostrophes and quotes the same', () => {
    expect(normalizeAnswer('I\u2019ve lived')).toBe("i've lived");
    expect(normalizeAnswer('I\u02BCm down')).toBe("i'm down");
    expect(normalizeAnswer('\u201CHi\u201D')).toBe('"hi"');
  });

  it('drops spaces left before the final punctuation', () => {
    expect(normalizeAnswer('have lived .')).toBe('have lived');
  });

  it('stays fast on long runs of punctuation', () => {
    const tricky = '!'.repeat(100_000) + 'x';
    const start = performance.now();
    expect(normalizeAnswer(tricky)).toBe(tricky);
    expect(normalizeAnswer('ok' + '?'.repeat(100_000))).toBe('ok');
    expect(performance.now() - start).toBeLessThan(200);
  });
});
