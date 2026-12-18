const FINAL_PUNCTUATION = new Set(['.', '!', '?']);

/** Curly and look-alike apostrophes and quotes that phone keyboards insert. */
const APOSTROPHES = /[‘’‚‛ʼ´`]/g;
const QUOTES = /[“”„‟]/g;

/**
 * Normalizes an answer for comparison: case, apostrophe and quote style, surrounding
 * and repeated spaces, and final punctuation. Shared by the content validator and the
 * lesson engine, so content and answer evaluation never disagree.
 */
export function normalizeAnswer(text: string): string {
  const collapsed = text
    .replace(APOSTROPHES, "'")
    .replace(QUOTES, '"')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  // A loop instead of a /[.!?]+$/ regex: linear time on any input (no ReDoS).
  let end = collapsed.length;
  while (end > 0 && FINAL_PUNCTUATION.has(collapsed.charAt(end - 1))) end -= 1;
  return collapsed.slice(0, end).trimEnd();
}
