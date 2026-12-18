const FINAL_PUNCTUATION = new Set(['.', '!', '?']);

/** Normalizes an answer for comparison: case, surrounding spaces, inner spacing and final punctuation. */
export function normalizeAnswer(text: string): string {
  const collapsed = text.trim().toLowerCase().replace(/\s+/g, ' ');
  // A loop instead of a /[.!?]+$/ regex: linear time on any input (no ReDoS).
  let end = collapsed.length;
  while (end > 0 && FINAL_PUNCTUATION.has(collapsed.charAt(end - 1))) end -= 1;
  return collapsed.slice(0, end);
}
