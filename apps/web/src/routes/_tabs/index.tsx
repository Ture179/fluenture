import { computeStreak, localDayOf } from '@fluenture/lesson-engine';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AreaTileLink, AreaTileSoon } from '../../components/AreaTile';
import { Mascot } from '../../components/Mascot';
import { StreakChip } from '../../components/StreakChip';

export const Route = createFileRoute('/_tabs/')({
  loader: async ({ context }) => computeStreak(await context.events.all(), localDayOf(Date.now())),
  component: HomePage,
});

function HomePage() {
  const { t } = useTranslation();
  const { catalog } = Route.useRouteContext();
  const streak = Route.useLoaderData();
  // One learning language for now (English). The language stays data, never hard-coded.
  const language = catalog.languages[0];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[26px] leading-tight font-black tracking-tight">
            {t('home.title')}
          </h1>
          <p className="m-0 text-[15px] text-muted">{t('home.tagline')}</p>
        </div>
        <StreakChip days={streak.current} />
      </div>

      <section className="relative flex items-center gap-4 overflow-hidden rounded-3xl bg-primary p-5 text-white shadow-[0_4px_0_var(--primary-strong)]">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="m-0 text-[22px] leading-tight font-black">{t('home.welcomeTitle')}</h2>
          <p className="m-0 text-sm leading-5 font-semibold">{t('home.welcomeText')}</p>
        </div>
        <span className="-my-4 -mr-4 flex-none">
          <Mascot size={104} />
        </span>
      </section>

      <section aria-labelledby="areas-heading" className="flex flex-col gap-3">
        <h2 id="areas-heading" className="m-0 text-[19px] leading-[22px] font-black">
          {t('home.areasHeading')}
        </h2>
        {language ? (
          <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
            {language.areas.map(({ area, sections }) => (
              <li key={area}>
                {sections.length > 0 ? (
                  <AreaTileLink
                    to="/learn/$language/$area"
                    params={{ language: language.code, area }}
                    area={area}
                    name={t(`areas.${area}`)}
                    meta={t('home.sectionCount', { count: sections.length })}
                  />
                ) : (
                  <AreaTileSoon
                    area={area}
                    name={t(`areas.${area}`)}
                    soonLabel={t('common.soon')}
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-[15px] text-muted">{t('home.empty')}</p>
        )}
      </section>
    </div>
  );
}
