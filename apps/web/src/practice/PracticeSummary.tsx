import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Mascot } from '../components/Mascot';
import type { PracticeSummary as Summary } from './summary';

interface PracticeSummaryProps {
  summary: Summary;
  lang: string;
  /** "Repetir" and "Volver a la sección". */
  actions: ReactNode;
}

/** End of practice: an encouraging title, the score and what to review. No punishment. */
export function PracticeSummary({ summary, lang, actions }: PracticeSummaryProps) {
  const { t } = useTranslation();
  const percent = summary.total === 0 ? 0 : Math.round((summary.correct / summary.total) * 100);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-5 pt-10 pb-8 text-text">
      <div className="flex flex-col items-center gap-3 text-center">
        <Mascot size={112} />
        <h1 className="m-0 text-[30px] leading-tight font-black tracking-tight">
          {t(`practice.summary.${summary.tier}`)}
        </h1>
        <p className="m-0 text-lg font-extrabold text-muted">
          {t('practice.summary.score', { correct: summary.correct, total: summary.total })}
        </p>
        <div
          role="progressbar"
          aria-label={t('practice.summary.scoreLabel')}
          aria-valuemin={0}
          aria-valuemax={summary.total}
          aria-valuenow={summary.correct}
          className="h-3 w-full max-w-xs overflow-hidden rounded-full bg-subtle"
        >
          <div
            className="h-3 rounded-full bg-correct-button"
            style={{ width: `${String(percent)}%` }}
          />
        </div>
      </div>

      <section aria-labelledby="summary-review" className="flex flex-col gap-2.5">
        <h2
          id="summary-review"
          className="m-0 text-xs font-black tracking-wider text-muted uppercase"
        >
          {t('practice.summary.toReview')}
        </h2>
        {summary.toReview.length > 0 ? (
          <ul className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0">
            {summary.toReview.map((item, index) => (
              <li
                key={item.id}
                className={`flex flex-col gap-0.5 px-4 py-3 ${index > 0 ? 'border-t-2 border-divider' : ''}`}
              >
                <span lang={lang} className="text-base leading-[22px] font-extrabold">
                  {item.text}
                </span>
                <span className="text-sm leading-[19px] text-muted">{item.meaning}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-[15px] text-muted">{t('practice.summary.nothingToReview')}</p>
        )}
      </section>

      <div className="mt-auto flex gap-2.5">{actions}</div>
    </main>
  );
}
