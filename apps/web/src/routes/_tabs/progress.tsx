import { computeItemStates, computeStreak, localDayOf } from '@fluenture/lesson-engine';
import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { AREA_ICONS, areaPalette } from '../../components/areaVisuals';
import { findConfusions } from '../../practice/errorLog';
import { areaProgress, type AreaProgress } from '../../progress/areaProgress';

const RANGES = [7, 30] as const;

export const Route = createFileRoute('/_tabs/progress')({
  loader: async ({ context }) => {
    const answers = await context.events.all();
    const now = Date.now();
    // One learning language for now; it stays data, never hard-coded.
    const language = context.catalog.languages[0]?.code ?? 'en';
    return {
      answers,
      now,
      streak: computeStreak(answers, localDayOf(now)),
      areas: areaProgress(context.lessons.values(), computeItemStates(answers), language),
    };
  },
  component: ProgressPage,
});

function ProgressPage() {
  const { t } = useTranslation();
  const { answers, now, streak, areas } = Route.useLoaderData();
  const { lessons } = Route.useRouteContext();
  const [days, setDays] = useState<(typeof RANGES)[number]>(7);

  const confusions = useMemo(
    () => findConfusions(answers, lessons.values(), now, days),
    [answers, lessons, now, days],
  );

  return (
    <div className="flex flex-col gap-5">
      <h1 className="m-0 text-[26px] leading-tight font-black">{t('progress.title')}</h1>

      <section
        aria-labelledby="streak-heading"
        className="flex items-center gap-4 rounded-3xl bg-streak p-5 text-streak-text"
      >
        <span className="flex size-12 flex-none items-center justify-center rounded-full bg-bg">
          <Icon name="streak" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id="streak-heading" className="m-0 text-xl leading-tight font-black">
            {t('streak.days', { count: streak.current })}
          </h2>
          <p className="m-0 text-sm leading-5 font-bold">
            {streak.current > 0 && !streak.studiedToday
              ? t('streak.keepItUp')
              : t('streak.best', { count: streak.best })}
          </p>
        </div>
      </section>

      {areas.length > 0 ? (
        <section aria-labelledby="areas-heading" className="flex flex-col gap-3">
          <h2 id="areas-heading" className="m-0 text-[19px] leading-[22px] font-black">
            {t('progress.areasHeading')}
          </h2>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {areas.map((entry) => (
              <AreaProgressRow key={entry.area} progress={entry} />
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="errors-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="errors-heading" className="m-0 text-[19px] leading-[22px] font-black">
            {t('progress.errorsHeading')}
          </h2>
          <fieldset className="m-0 flex gap-1.5 border-0 p-0">
            <legend className="sr-only">{t('progress.rangeLabel')}</legend>
            {RANGES.map((range) => (
              <label
                key={range}
                className="flex h-9 cursor-pointer items-center rounded-full border-2 border-border px-3 text-sm font-extrabold text-muted has-checked:border-primary has-checked:bg-subtle has-checked:text-nav-active has-focus-visible:outline-3 has-focus-visible:outline-nav-active"
              >
                <input
                  type="radio"
                  name="range"
                  value={range}
                  checked={days === range}
                  onChange={() => {
                    setDays(range);
                  }}
                  className="sr-only"
                />
                {t(range === 7 ? 'progress.range7' : 'progress.range30')}
              </label>
            ))}
          </fieldset>
        </div>

        {confusions.length === 0 ? (
          <p className="m-0 text-[15px] text-muted">{t('progress.noErrors')}</p>
        ) : (
          <ul className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0">
            {confusions.map((confusion, index) => {
              const lesson = lessons.get(confusion.lessonId);
              return (
                <li
                  key={`${confusion.itemId}|${confusion.given}`}
                  className={`flex items-center gap-3 px-4 py-3 ${index > 0 ? 'border-t-2 border-divider' : ''}`}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      lang={lesson?.language}
                      className="text-[15px] leading-[21px] font-extrabold"
                    >
                      {t(confusion.typed ? 'progress.typed' : 'progress.chose', {
                        given: confusion.given,
                        expected: confusion.expected,
                      })}
                    </span>
                    <span className="text-[13px] leading-[18px] text-muted">
                      {confusion.itemText} · {t('progress.times', { count: confusion.count })}
                    </span>
                  </div>
                  {lesson ? (
                    <ButtonLink
                      to="/learn/$language/$area/$section/$lesson/practice"
                      params={{
                        language: lesson.language,
                        area: lesson.area,
                        section: lesson.section,
                        lesson: lesson.id,
                      }}
                      variant="secondary"
                      aria-label={t('progress.practiceItem', { item: confusion.itemText })}
                    >
                      {t('progress.practice')}
                    </ButtonLink>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function AreaProgressRow({ progress }: { progress: AreaProgress }) {
  const { t } = useTranslation();
  const { area, total, notStarted, learning, known, mastered } = progress;
  const percent = (count: number) => `${String((count / total) * 100)}%`;
  const details = [
    t('progress.known', { count: known }),
    t('progress.learning', { count: learning }),
    t('progress.notStarted', { count: notStarted }),
  ];

  return (
    <li className="flex items-center gap-3">
      <span
        className={`flex size-11 flex-none items-center justify-center rounded-[14px] text-white ${areaPalette(area).header}`}
      >
        <Icon name={AREA_ICONS[area]} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="m-0 text-base leading-5 font-extrabold">{t(`areas.${area}`)}</h3>
          <span className="text-sm font-extrabold text-muted">
            {t('progress.mastered', { count: mastered, total })}
          </span>
        </div>
        <div aria-hidden="true" className="flex h-2.5 overflow-hidden rounded-full bg-subtle">
          <span className="bg-primary" style={{ width: percent(mastered) }} />
          <span className="bg-primary/55" style={{ width: percent(known) }} />
          <span className="bg-primary/25" style={{ width: percent(learning) }} />
        </div>
        <p className="m-0 text-[13px] leading-[18px] text-muted">{details.join(' · ')}</p>
      </div>
    </li>
  );
}
