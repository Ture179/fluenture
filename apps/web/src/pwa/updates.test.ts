import { describe, expect, it } from 'vitest';

import { isSessionPath } from './updates';

describe('isSessionPath', () => {
  it.each([
    ['/learn/en/verb-tenses/for-since/en.x/practice', true],
    ['/learn/en/verb-tenses/for-since/situation', true],
    ['/review-session', true],
    ['/', false],
    ['/review', false],
    ['/learn/en/verb-tenses/for-since/en.x', false],
    ['/learn/en/verb-tenses/for-since/en.x/notes', false],
  ])('%s is a session: %s', (path, expected) => {
    expect(isSessionPath(path)).toBe(expected);
  });
});
