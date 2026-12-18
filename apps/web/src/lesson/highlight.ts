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
