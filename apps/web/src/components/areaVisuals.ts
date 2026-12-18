import type { Area } from '@fluenture/content-schema/areas';

import type { IconName } from './Icon';

/**
 * Visual identity of each area (ADR 0004). Class strings are literal so Tailwind
 * can find them. Areas without a palette yet render as neutral "coming soon" tiles.
 */

export interface AreaPalette {
  tile: string;
  /** Full-width header of the area and lesson screens. */
  header: string;
  /** Area color for text on the page background (keywords, labels). */
  text: string;
  /** Background behind highlighted keywords. */
  highlight: string;
  shape: string;
  meta: string;
}

const PALETTES = {
  expressions: {
    tile: 'border-area-expressions border-b-area-expressions-strong bg-area-expressions text-white',
    header: 'bg-area-expressions',
    text: 'text-area-expressions-text',
    highlight: 'bg-area-expressions-highlight text-area-expressions-text',
    shape: 'bg-area-expressions-shape',
    meta: 'text-area-expressions-soft',
  },
  'verb-tenses': {
    tile: 'border-area-verb-tenses border-b-area-verb-tenses-strong bg-area-verb-tenses text-white',
    header: 'bg-area-verb-tenses',
    text: 'text-area-verb-tenses-text',
    highlight: 'bg-area-verb-tenses-highlight text-area-verb-tenses-text',
    shape: 'bg-area-verb-tenses-shape',
    meta: 'text-area-verb-tenses-soft',
  },
  vocabulary: {
    tile: 'border-area-vocabulary border-b-area-vocabulary-strong bg-area-vocabulary text-white',
    header: 'bg-area-vocabulary',
    text: 'text-area-vocabulary-text',
    highlight: 'bg-area-vocabulary-highlight text-area-vocabulary-text',
    shape: 'bg-area-vocabulary-shape',
    meta: 'text-area-vocabulary-soft',
  },
} as const satisfies Partial<Record<Area, AreaPalette>>;

export const SOON_PALETTE: AreaPalette = {
  tile: 'border-soon-border border-b-soon-strong bg-soon text-text',
  header: 'bg-primary',
  text: 'text-nav-active',
  highlight: 'bg-subtle text-nav-active',
  shape: 'bg-soon-shape',
  meta: 'text-muted',
};

export const AREA_ICONS: Record<Area, IconName> = {
  expressions: 'expressions',
  'verb-tenses': 'verb-tenses',
  vocabulary: 'vocabulary',
  'sentence-structure': 'sentence-structure',
  pronunciation: 'pronunciation',
  reading: 'reading',
  listening: 'listening',
  writing: 'writing',
};

/** Shape of the decorative figure on each tile, so tiles are told apart beyond color. */
export const AREA_SHAPES: Record<Area, string> = {
  expressions: 'rounded-full',
  'verb-tenses': 'rounded-[14px]',
  vocabulary: 'rounded-[24px_6px]',
  'sentence-structure': 'rounded-lg',
  pronunciation: 'rounded-full',
  reading: 'rounded-[20px]',
  listening: 'rounded-t-full rounded-b-lg',
  writing: 'rounded-[8px_30px]',
};

export function areaPalette(area: Area): AreaPalette {
  return area in PALETTES ? PALETTES[area as keyof typeof PALETTES] : SOON_PALETTE;
}
