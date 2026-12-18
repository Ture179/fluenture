import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AreaHeader } from '../components/AreaHeader';
import { Icon } from '../components/Icon';
import { findArea } from '../content/catalog';

export const Route = createFileRoute('/learn/$language/$area/')({
  loader: ({ params, context }) => {
    const entry = findArea(context.catalog, params.language, params.area);
    if (!entry || entry.sections.length === 0) throw notFound();
    return entry;
  },
  component: AreaPage,
});

function AreaPage() {
  const { t } = useTranslation();
  const { language } = Route.useParams();
  const { area, sections } = Route.useLoaderData();

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <AreaHeader
        area={area}
        action={
          <Link
            to="/"
            aria-label={t('area.back')}
            className="flex size-11 items-center justify-center rounded-full text-white"
          >
            <Icon name="back" />
          </Link>
        }
        title={t(`areas.${area}`)}
        subtitle={t('home.sectionCount', { count: sections.length })}
      />

      <main className="flex flex-col gap-3 px-5 pt-6 pb-8">
        <h2 className="m-0 text-xs font-black tracking-wider text-muted uppercase">
          {t('area.sectionsHeading')}
        </h2>
        <ol className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0">
          {sections.map((section, index) => (
            <li key={section.id} className={index > 0 ? 'border-t-2 border-divider' : ''}>
              <Link
                to="/learn/$language/$area/$section"
                params={{ language, area, section: section.id }}
                className="flex min-h-[68px] items-center gap-3.5 px-4 py-3 text-text no-underline"
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 flex-none items-center justify-center rounded-full bg-subtle text-sm font-black text-muted"
                >
                  {index + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-base leading-[22px] font-extrabold">{section.title}</span>
                  <span className="text-[13px] leading-[18px] text-muted">
                    {t('area.lessonCount', { count: section.lessons.length })}
                  </span>
                </span>
                <Icon name="chevron" size={20} className="flex-none text-muted" />
              </Link>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
