export interface HighlightParts {
  before: string;
  match: string;
  after: string;
}

/** Splits a sentence around the first occurrence of the highlighted part. */
export function splitHighlight(text: string, highlight: string): HighlightParts | null {
  const start = highlight ? text.indexOf(highlight) : -1;
  if (start === -1) return null;
  return {
    before: text.slice(0, start),
    match: highlight,
    after: text.slice(start + highlight.length),
  };
}

export interface Segment {
  text: string;
  highlighted: boolean;
}

/**
 * Splits a sentence into plain and highlighted segments, for several highlighted parts.
 * Uses the first occurrence of each part; overlapping or missing parts are skipped.
 */
export function splitHighlights(text: string, highlights: readonly string[]): Segment[] {
  const ranges = highlights
    .map((part) => ({ start: part ? text.indexOf(part) : -1, length: part.length }))
    .filter((range) => range.start >= 0)
    .sort((a, b) => a.start - b.start);

  const segments: Segment[] = [];
  let cursor = 0;
  for (const { start, length } of ranges) {
    if (start < cursor) continue;
    if (start > cursor) segments.push({ text: text.slice(cursor, start), highlighted: false });
    segments.push({ text: text.slice(start, start + length), highlighted: true });
    cursor = start + length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), highlighted: false });
  return segments;
}
