/**
 * In-house stroke icons (ADR 0004: no emojis, no icon font). 24x24 grid, round caps.
 * Decorative by default; pass `label` when the icon carries meaning on its own.
 */
const ICON_PATHS = {
  // Areas
  expressions: 'M4 5h16v11H9l-5 4z',
  'verb-tenses': 'M12 4a8 8 0 1 0 0.01 0zM12 8v4l3 2',
  vocabulary: 'M3 19l5-14 5 14M4.8 14h6.4M15 13h4.5v6H16a2 2 0 0 1 0-4h3.5',
  'sentence-structure': 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h16v7H4z',
  pronunciation: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3',
  reading: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  listening: 'M4 15v-3a8 8 0 0 1 16 0v3M3 15h4v5H3zM17 15h4v5h-4z',
  writing: 'M4 20l4-1 11-11-3-3L5 16zM14 7l3 3',
  // Navigation
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  review: 'M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4',
  progress: 'M5 20V11M12 20V5M19 20v-6',
  notes: 'M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3',
  profile: 'M12 4a4 4 0 1 0 0.01 0zM4 21c1-4 4-6 8-6s7 2 8 6',
  back: 'M15 5l-7 7 7 7',
  chevron: 'M9 6l6 6-6 6',
  next: 'M5 12h14M13 6l6 6-6 6',
  close: 'M6 6l12 12M18 6L6 18',
  // Feedback and lesson
  check: 'M5 12.5l4.5 4.5L19 7.5',
  wrong: 'M7 7l10 10M17 7L7 17',
  audio: 'M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.8.6 1 1.3 1 2.1h5c0-.8.2-1.5 1-2.1A6 6 0 0 0 12 3z',
  streak:
    'M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.6 1.6-4 2.4-6 .9 1.2 1.6 2.2 1.8 3.6.9-2.4 1.2-5.2.8-8.1z',
} as const;

export type IconName = keyof typeof ICON_PATHS;

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** Accessible name. Without it the icon is hidden from assistive technology. */
  label?: string;
}

export function Icon({ name, size = 24, strokeWidth = 2.2, className, label }: IconProps) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...a11y}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
