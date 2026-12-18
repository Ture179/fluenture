import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface PracticeHeaderProps {
  /** Close link, rendered on the left. */
  close: ReactNode;
  /** Exercises answered so far, including the one just checked. */
  done: number;
  current: number;
  total: number;
}

/** Close, progress bar and "N/total", shared by practice and Situation screens. */
export function PracticeHeader({ close, done, current, total }: PracticeHeaderProps) {
  const { t } = useTranslation();
  return (
    <header className="flex h-16 flex-none items-center gap-2 px-3">
      {close}
      <div
        role="progressbar"
        aria-label={t('practice.progressLabel')}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="h-3 flex-1 overflow-hidden rounded-full bg-subtle"
      >
        <div
          className="h-3 rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${String((done / Math.max(total, 1)) * 100)}%` }}
        />
      </div>
      <span className="w-11 text-center text-[13px] font-extrabold text-muted">
        {t('practice.progress', { current, total })}
      </span>
    </header>
  );
}
