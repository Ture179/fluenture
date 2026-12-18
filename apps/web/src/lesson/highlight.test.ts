import { describe, expect, it } from 'vitest';

import { splitHighlight } from './highlight';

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
