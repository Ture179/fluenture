import { computeItemStates, localDayOf } from '@fluenture/lesson-engine';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../../components/Button';
import { reviewOverview } from '../../practice/reviews';

export const Route = createFileRoute('/_tabs/review')({
  loader: async ({ context }) => {
    // One learning language for now; it stays data, never hard-coded.
    const language = context.catalog.languages[0]?.code ?? 'en';
    const states = computeItemStates(await context.events.all());
    return reviewOverview(states, context.lessons.values(), language, localDayOf(Date.now()));
  },
  component: ReviewPage,
});

function formatDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(`${day}T12:00:00`),
  );
}

function ReviewPage() {
  const { t, i18n } = useTranslation();
  const { dueCount, counts, nextDueDay } = Route.useLoaderData();
  const answeredAny = counts.learning + counts.known + counts.mastered > 0;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="m-0 text-[26px] leading-tight font-black">{t('review.title')}</h1>

      {dueCount > 0 ? (
        <section className="flex flex-col gap-4 rounded-3xl bg-primary p-5 text-white shadow-[0_4px_0_var(--primary-strong)]">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-[22px] leading-tight font-black">
              {t('review.dueTitle', { count: dueCount })}
            </h2>
            <p className="m-0 text-sm leading-5 font-semibold">{t('review.dueText')}</p>
          </div>
          <ButtonLink to="/review-session" variant="secondary">
            {t('review.start')}
          </ButtonLink>
        </section>
      ) : (
        <section className="flex flex-col gap-1 rounded-3xl bg-subtle p-5">
          <h2 className="m-0 text-xl leading-tight font-black">
            {answeredAny ? t('review.nothingTitle') : t('review.title')}
          </h2>
          <p className="m-0 text-[15px] text-muted">
            {nextDueDay
              ? t('review.nextDue', { day: formatDay(nextDueDay, i18n.language) })
              : t('review.noHistory')}
          </p>
        </section>
      )}

      {answeredAny ? (
        <section aria-labelledby="review-stats" className="flex flex-col gap-2.5">
          <h2
            id="review-stats"
            className="m-0 text-xs font-black tracking-wider text-muted uppercase"
          >
            {t('review.statsHeading')}
          </h2>
          <dl className="m-0 grid grid-cols-3 gap-2.5">
            {(['learning', 'known', 'mastered'] as const).map((level) => (
              <div
                key={level}
                className="flex flex-col items-center gap-0.5 rounded-[18px] border-2 border-b-4 border-border bg-surface px-2 py-3"
              >
                <dd className="m-0 text-2xl font-black">{counts[level]}</dd>
                <dt className="text-xs font-bold text-muted">{t(`review.${level}`)}</dt>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}
