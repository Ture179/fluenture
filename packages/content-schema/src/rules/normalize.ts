/** Normalizes an answer for comparison: case, surrounding spaces, inner spacing and final punctuation. */
export function normalizeAnswer(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '');
}
