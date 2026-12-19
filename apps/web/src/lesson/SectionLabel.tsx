import { useContext, type ReactNode } from 'react';

import { SectionLevelContext } from './sectionLevel';

/** Small uppercase label that names a block of the intro ("Qué es", "Va con"). */
export function SectionLabel({ id, children }: { id?: string; children: ReactNode }) {
  const Heading = useContext(SectionLevelContext) === 3 ? 'h3' : 'h2';
  return (
    <Heading
      id={id}
      className="m-0 text-xs leading-4 font-black tracking-wider text-muted uppercase"
    >
      {children}
    </Heading>
  );
}
