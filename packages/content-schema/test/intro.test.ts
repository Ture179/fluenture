import { describe, expect, it } from 'vitest';

import type { FocusItem, Lesson } from '../src/schema.ts';
import { validateLessonFile } from '../src/validate.ts';
import { focusItem, toFile, validLesson } from './fixtures.ts';

function messages(lesson: unknown): string[] {
  return validateLessonFile(toFile(lesson)).issues.map((i) => `${i.path}: ${i.message}`);
}

/** Returns the lesson with the focus item at `index` changed. */
function withFocus(lesson: Lesson, index: number, change: (item: FocusItem) => void): Lesson {
  const item = lesson.items[index];
  if (item?.role !== 'focus') throw new Error(`item ${String(index)} is not a focus item`);
  change(item);
  return lesson;
}

describe('lesson intro (ADR 0005)', () => {
  it('accepts a valid intro', () => {
    expect(messages(validLesson())).toEqual([]);
  });

  describe('schema', () => {
    it('requires schema version 2', () => {
      expect(messages({ ...validLesson(), schemaVersion: 1 }).join()).toMatch(/^schemaVersion:/);
    });

    it('rejects the old miniLesson field', () => {
      const old = { ...validLesson(), miniLesson: { examples: [], rule: 'x' } };
      expect(messages(old).join()).toMatch(/miniLesson/);
    });

    it('requires 2 or 3 examples per focus item', () => {
      const lesson = withFocus(validLesson(), 0, (item) => {
        item.examples = item.examples.slice(0, 1);
      });
      expect(messages(lesson)).toContainEqual(expect.stringMatching(/^items\.0\.examples:/));
    });
  });

  describe('focus item count', () => {
    it('fails without focus items', () => {
      const lesson = validLesson();
      lesson.items = lesson.items.map((item) => ({
        id: item.id,
        role: 'supporting' as const,
        kind: item.kind,
        text: item.text,
        meaning: item.meaning,
      }));
      lesson.intro.summary.keyPoint.itemIds = lesson.items.map((item) => item.id);
      delete lesson.intro.summary.table;
      expect(messages(lesson).join()).toMatch(/between 1 and 5 focus items \(found 0\)/);
    });

    it('accepts up to 5 focus items', () => {
      const lesson = validLesson();
      for (const word of ['c', 'd', 'e']) lesson.items.push(focusItem(`en.test.${word}`, word));
      // Other rules (practice, table) are not the point here.
      expect(messages(lesson).join()).not.toMatch(/focus items \(found/);
    });

    it('fails with more than 5 focus items', () => {
      const lesson = validLesson();
      for (const word of ['c', 'd', 'e', 'f'])
        lesson.items.push(focusItem(`en.test.${word}`, word));
      expect(messages(lesson).join()).toMatch(/between 1 and 5 focus items \(found 6\)/);
    });
  });

  describe('symmetry', () => {
    it.each(['hint', 'pronunciation', 'goesWith', 'commonMistake'] as const)(
      'fails when only some focus items have %s, naming the one missing it',
      (section) => {
        const lesson = withFocus(validLesson(), 1, (item) => {
          Reflect.deleteProperty(item, section);
        });
        expect(messages(lesson)).toContainEqual(
          `items.1: focus item "en.test.item-b" has no "${section}" but other focus items do`,
        );
      },
    );

    it('accepts a section that no focus item has', () => {
      let lesson = validLesson();
      for (const index of [0, 1]) {
        lesson = withFocus(lesson, index, (item) => {
          delete item.goesWith;
        });
      }
      expect(messages(lesson)).toEqual([]);
    });

    it('fails when focus items have a different number of examples', () => {
      const lesson = withFocus(validLesson(), 1, (item) => {
        item.examples.push({ text: 'Third since.', translation: 'Tercero.', highlight: 'since' });
      });
      expect(messages(lesson).join()).toMatch(/"en.test.item-b" has 3 examples, other.* have 2/);
    });
  });

  describe('summary table', () => {
    it('fails when a row does not have one value per focus item, naming the row', () => {
      const lesson = validLesson();
      lesson.intro.summary.table = { rows: [{ label: 'Answers', values: ['how long?'] }] };
      expect(messages(lesson)).toContainEqual(
        'intro.summary.table.rows.0: row "Answers" has 1 values but the lesson has 2 focus items',
      );
    });
  });

  describe('every item is introduced', () => {
    it('fails when a supporting item is not covered by the key point, naming it', () => {
      const lesson = validLesson();
      lesson.intro.summary.keyPoint.itemIds = [];
      expect(messages(lesson)).toContainEqual(
        'items.2: supporting item "en.test.support" is not introduced: list it in intro.summary.keyPoint.itemIds',
      );
    });

    it('fails when the key point lists an unknown item', () => {
      const lesson = validLesson();
      lesson.intro.summary.keyPoint.itemIds.push('en.test.ghost');
      expect(messages(lesson).join()).toMatch(/unknown item "en.test.ghost"/);
    });
  });

  describe('dialogue', () => {
    it('is optional', () => {
      const lesson = validLesson();
      delete lesson.intro.idea.dialogue;
      expect(messages(lesson)).toEqual([]);
    });

    it('fails when a highlight is not in its line, naming the line', () => {
      const lesson = validLesson();
      const line = lesson.intro.idea.dialogue?.[1];
      if (line) line.highlights = ['For'];
      expect(messages(lesson)).toContainEqual(
        'intro.idea.dialogue.1.highlights.0: "For" does not appear in "Since when?"',
      );
    });

    it('needs at least two lines', () => {
      const lesson = validLesson();
      lesson.intro.idea.dialogue = lesson.intro.idea.dialogue?.slice(0, 1);
      expect(messages(lesson)).toContainEqual(expect.stringMatching(/^intro\.idea\.dialogue:/));
    });
  });

  describe('examples and mistakes', () => {
    it('fails when the highlight is not in the example', () => {
      const lesson = withFocus(validLesson(), 0, (item) => {
        const first = item.examples[0];
        if (first) first.highlight = 'during';
      });
      expect(messages(lesson)).toContainEqual(
        'items.0.examples.0.highlight: "during" does not appear in "First for example."',
      );
    });

    it('fails when a typical mistake shows the same sentence twice', () => {
      const lesson = withFocus(validLesson(), 0, (item) => {
        item.commonMistake = { wrong: 'Same.', right: 'same', why: 'No.' };
      });
      expect(messages(lesson).join()).toMatch(/items\.0\.commonMistake: .*are the same/);
    });

    it('checks the summary mistake too', () => {
      const lesson = validLesson();
      lesson.intro.summary.commonMistake = { wrong: 'A.', right: 'a', why: 'No.' };
      expect(messages(lesson).join()).toMatch(/intro\.summary\.commonMistake: .*are the same/);
    });
  });
});
