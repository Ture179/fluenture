import type { Area } from '@fluenture/content-schema/areas';
import { createLink } from '@tanstack/react-router';
import type { AnchorHTMLAttributes, Ref } from 'react';

import {
  AREA_ICONS,
  AREA_SHAPES,
  areaPalette,
  SOON_PALETTE,
  type AreaPalette,
} from './areaVisuals';
import { Icon } from './Icon';

/**
 * Area tile from the home screen (ADR 0004). `AreaTileLink` is a type-safe router link
 * for areas with content; `AreaTileSoon` is a non-interactive tile for areas without it.
 */

const TILE =
  'relative flex h-[74px] items-center gap-2 overflow-hidden rounded-tile border-2 border-b-[5px] px-2.5 py-2 no-underline';

interface TileBodyProps {
  area: Area;
  name: string;
  meta: string;
  palette: AreaPalette;
}

function TileBody({ area, name, meta, palette }: TileBodyProps) {
  const soon = palette === SOON_PALETTE;
  return (
    <>
      <span
        aria-hidden="true"
        className={`absolute -top-5 -right-4.5 size-[58px] rotate-[18deg] ${AREA_SHAPES[area]} ${palette.shape}`}
      />
      <span
        className={`relative flex size-9 flex-none items-center justify-center rounded-xl ${soon ? 'bg-soon-icon text-muted' : 'bg-white/20 text-white'}`}
      >
        <Icon name={AREA_ICONS[area]} size={20} />
      </span>
      <span className="relative flex min-w-0 flex-col">
        <span className="text-[13.5px] leading-[17px] font-extrabold">{name}</span>
        <span className={`text-xs leading-[15px] font-bold ${palette.meta}`}>{meta}</span>
      </span>
    </>
  );
}

type AreaTileAnchorProps = Omit<TileBodyProps, 'palette'> &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'> & {
    ref?: Ref<HTMLAnchorElement>;
  };

function AreaTileAnchor({ area, name, meta, ...rest }: AreaTileAnchorProps) {
  const palette = areaPalette(area);
  return (
    <a
      className={`${TILE} ${palette.tile} transition-transform duration-75 active:translate-y-0.5 motion-reduce:transition-none`}
      {...rest}
    >
      <TileBody area={area} name={name} meta={meta} palette={palette} />
    </a>
  );
}

export const AreaTileLink = createLink(AreaTileAnchor);

interface AreaTileSoonProps {
  area: Area;
  name: string;
  soonLabel: string;
}

export function AreaTileSoon({ area, name, soonLabel }: AreaTileSoonProps) {
  return (
    <div className={`${TILE} ${SOON_PALETTE.tile}`}>
      <TileBody area={area} name={name} meta={soonLabel} palette={SOON_PALETTE} />
    </div>
  );
}
