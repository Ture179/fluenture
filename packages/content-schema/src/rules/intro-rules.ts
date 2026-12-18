import { MAX_FOCUS_ITEMS, type FocusItem, type Lesson, type Mistake } from '../schema.ts';
import { normalizeAnswer } from './normalize.ts';
import { issue, type ContentIssue } from './types.ts';

/**
 * Rules for the lesson intro (ADR 0005). Pure functions: (lesson, file) -> issues.
 */

function focusItems(lesson: Lesson): { item: FocusItem; index: number }[] {
  return lesson.items.flatMap((item, index) => (item.role === 'focus' ? [{ item, index }] : []));
}

/** Between 1 and MAX_FOCUS_ITEMS items get their own page. */
export function checkFocusItemCount(lesson: Lesson, file: string): ContentIssue[] {
  const count = focusItems(lesson).length;
  if (count >= 1 && count <= MAX_FOCUS_ITEMS) return [];
  return [
    issue(
      file,
      ['items'],
      `needs between 1 and ${String(MAX_FOCUS_ITEMS)} focus items (found ${String(count)})`,
    ),
  ];
}

const OPTIONAL_SECTIONS = ['hint', 'pronunciation', 'goesWith', 'commonMistake'] as const;

/** Focus items get the same treatment: same optional sections and the same number of examples. */
export function checkFocusSymmetry(lesson: Lesson, file: string): ContentIssue[] {
  const focus = focusItems(lesson);
  if (focus.length < 2) return [];
  const issues: ContentIssue[] = [];

  for (const section of OPTIONAL_SECTIONS) {
    const withSection = focus.filter(({ item }) => item[section] !== undefined);
    if (withSection.length === 0 || withSection.length === focus.length) continue;
    for (const { item, index } of focus) {
      if (item[section] === undefined) {
        issues.push(
          issue(
            file,
            ['items', index],
            `focus item "${item.id}" has no "${section}" but other focus items do`,
          ),
        );
      }
    }
  }

  const expected = focus[0]?.item.examples.length;
  for (const { item, index } of focus) {
    if (item.examples.length !== expected) {
      issues.push(
        issue(
          file,
          ['items', index, 'examples'],
          `focus item "${item.id}" has ${String(item.examples.length)} examples, other focus items have ${String(expected)}`,
        ),
      );
    }
  }
  return issues;
}

/** Each summary table row has exactly one value per focus item. */
export function checkSummaryTable(lesson: Lesson, file: string): ContentIssue[] {
  const rows = lesson.intro.summary.table?.rows ?? [];
  const count = focusItems(lesson).length;
  return rows.flatMap((row, index) =>
    row.values.length === count
      ? []
      : [
          issue(
            file,
            ['intro', 'summary', 'table', 'rows', index],
            `row "${row.label}" has ${String(row.values.length)} values but the lesson has ${String(count)} focus items`,
          ),
        ],
  );
}

/** Every item is introduced: it has its own page or the key point explains it. */
export function checkItemsIntroduced(lesson: Lesson, file: string): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const ids = new Set(lesson.items.map((item) => item.id));
  const keyPointIds = lesson.intro.summary.keyPoint.itemIds;

  keyPointIds.forEach((id, index) => {
    if (!ids.has(id)) {
      issues.push(
        issue(
          file,
          ['intro', 'summary', 'keyPoint', 'itemIds', index],
          `unknown item "${id}" (not in this lesson's items)`,
        ),
      );
    }
  });

  const covered = new Set(keyPointIds);
  lesson.items.forEach((item, index) => {
    if (item.role === 'supporting' && !covered.has(item.id)) {
      issues.push(
        issue(
          file,
          ['items', index],
          `supporting item "${item.id}" is not introduced: list it in intro.summary.keyPoint.itemIds`,
        ),
      );
    }
  });
  return issues;
}

/** The highlighted part of each example appears in its text. */
export function checkExampleHighlights(lesson: Lesson, file: string): ContentIssue[] {
  return focusItems(lesson).flatMap(({ item, index }) =>
    item.examples.flatMap((example, exampleIndex) =>
      example.text.includes(example.highlight)
        ? []
        : [
            issue(
              file,
              ['items', index, 'examples', exampleIndex, 'highlight'],
              `"${example.highlight}" does not appear in "${example.text}"`,
            ),
          ],
    ),
  );
}

/** Highlighted parts of each dialogue line appear in that line. */
export function checkDialogueHighlights(lesson: Lesson, file: string): ContentIssue[] {
  const lines = lesson.intro.idea.dialogue ?? [];
  return lines.flatMap((line, lineIndex) =>
    (line.highlights ?? []).flatMap((highlight, index) =>
      line.text.includes(highlight)
        ? []
        : [
            issue(
              file,
              ['intro', 'idea', 'dialogue', lineIndex, 'highlights', index],
              `"${highlight}" does not appear in "${line.text}"`,
            ),
          ],
    ),
  );
}

/** A typical mistake shows two different sentences. */
export function checkMistakes(lesson: Lesson, file: string): ContentIssue[] {
  const mistakes: { mistake: Mistake; path: (string | number)[] }[] = [];
  for (const { item, index } of focusItems(lesson)) {
    if (item.commonMistake) {
      mistakes.push({ mistake: item.commonMistake, path: ['items', index, 'commonMistake'] });
    }
  }
  const summaryMistake = lesson.intro.summary.commonMistake;
  if (summaryMistake) {
    mistakes.push({ mistake: summaryMistake, path: ['intro', 'summary', 'commonMistake'] });
  }
  return mistakes.flatMap(({ mistake, path }) =>
    normalizeAnswer(mistake.wrong) === normalizeAnswer(mistake.right)
      ? [issue(file, path, 'the wrong and the right sentence are the same')]
      : [],
  );
}

export const introRules = [
  checkFocusItemCount,
  checkFocusSymmetry,
  checkSummaryTable,
  checkItemsIntroduced,
  checkExampleHighlights,
  checkDialogueHighlights,
  checkMistakes,
];
