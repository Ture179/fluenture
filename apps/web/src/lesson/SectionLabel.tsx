import type { ReactNode } from 'react';

/** Small uppercase label that names a block of the intro ("Qué es", "Va con"). */
export function SectionLabel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="m-0 text-xs leading-4 font-black tracking-wider text-muted uppercase">
      {children}
    </h2>
  );
}
