import { splitHighlight } from './highlight';

interface HighlightedTextProps {
  text: string;
  highlight: string;
  /** Classes for the highlighted part (area color). */
  className: string;
}

/** A sentence with one part highlighted. Falls back to plain text if the part is missing. */
export function HighlightedText({ text, highlight, className }: HighlightedTextProps) {
  const parts = splitHighlight(text, highlight);
  if (!parts) return <>{text}</>;
  return (
    <>
      {parts.before}
      <mark className={`rounded-md px-1 ${className}`}>{parts.match}</mark>
      {parts.after}
    </>
  );
}
