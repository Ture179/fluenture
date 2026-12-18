import type { Area } from '@fluenture/content-schema/areas';
import type { ReactNode } from 'react';

import { areaPalette } from './areaVisuals';

interface AreaHeaderProps {
  area: Area;
  /** Back or close link, rendered in the top row. */
  action: ReactNode;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Lets screens move focus to the title when its content changes (screen readers). */
  headingId?: string;
}

/**
 * Full-width header in the area color (ADR 0004): straight bottom edge with a soft shadow.
 * Used by the area screen and the lesson intro.
 */
export function AreaHeader({ area, action, eyebrow, title, subtitle, headingId }: AreaHeaderProps) {
  return (
    <header
      className={`relative z-10 overflow-hidden px-5 pt-3 pb-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.22)] ${areaPalette(area).header}`}
    >
      <span
        aria-hidden="true"
        className="absolute -top-10 -right-12 size-40 rotate-[18deg] rounded-[34px] bg-white/10"
      />
      <div className="relative -ml-2.5 flex h-11 items-center gap-2.5">{action}</div>
      <div className="relative mt-3 flex flex-col gap-1">
        {eyebrow ? (
          <span className="text-[13px] leading-4 font-extrabold tracking-wide text-white/85 uppercase">
            {eyebrow}
          </span>
        ) : null}
        <h1
          id={headingId}
          tabIndex={headingId ? -1 : undefined}
          className="m-0 text-[28px] leading-8 font-black tracking-tight outline-none"
        >
          {title}
        </h1>
        {subtitle ? <p className="m-0 text-base leading-[21px] font-bold">{subtitle}</p> : null}
      </div>
    </header>
  );
}
