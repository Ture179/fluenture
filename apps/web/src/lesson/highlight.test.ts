import { describe, expect, it } from 'vitest';

import { splitHighlight, splitHighlights } from './highlight';

describe('splitHighlight', () => {
  it('splits around the first occurrence', () => {
    expect(splitHighlight("I've waited for you for an hour.", 'for')).toEqual({
      before: "I've waited ",
      match: 'for',
      after: ' you for an hour.',
    });
  });

  it('returns null when the part is missing or empty', () => {
    expect(splitHighlight('No match here.', 'since')).toBeNull();
    expect(splitHighlight('Anything.', '')).toBeNull();
  });
});

describe('splitHighlights', () => {
  it('highlights several parts in order', () => {
    expect(
      splitHighlights("What's up? Not much, just chilling.", ['chilling', "What's up"]),
    ).toEqual([
      { text: "What's up", highlighted: true },
      { text: '? Not much, just ', highlighted: false },
      { text: 'chilling', highlighted: true },
      { text: '.', highlighted: false },
    ]);
  });

  it('skips missing and overlapping parts', () => {
    expect(splitHighlights("I'm down for it.", ["I'm down", 'down for', 'nope'])).toEqual([
      { text: "I'm down", highlighted: true },
      { text: ' for it.', highlighted: false },
    ]);
  });

  it('returns the whole text when nothing is highlighted', () => {
    expect(splitHighlights('Sounds good.', [])).toEqual([
      { text: 'Sounds good.', highlighted: false },
    ]);
  });
});
