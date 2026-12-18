import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AreaHeader } from '../components/AreaHeader';
import { areaPalette } from '../components/areaVisuals';
import { Icon } from '../components/Icon';
import { findArea } from '../content/catalog';

export const Route = createFileRoute('/learn/$language/$area/$section/')({
  loader: ({ params, context }) => {
    const area = findArea(context.catalog, params.language, params.area);
    const section = area?.sections.find((entry) => entry.id === params.section);
    if (!area || !section) throw notFound();
    return { area: area.area, section };
  },
  component: SectionPage,
});

function SectionPage() {
  const { t } = useTranslation();
  const { language } = Route.useParams();
  const { area, section } = Route.useLoaderData();

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <AreaHeader
        area={area}
        action={
          <Link
            to="/learn/$language/$area"
            params={{ language, area }}
            aria-label={t('section.back')}
            className="flex size-11 items-center justify-center rounded-full text-white"
          >
            <Icon name="back" />
          </Link>
        }
        eyebrow={t(`areas.${area}`)}
        title={section.title}
        subtitle={t('area.lessonCount', { count: section.lessons.length })}
      />
      <main className="flex flex-col gap-3 px-5 pt-6 pb-8">
        <h2 className="m-0 text-xs font-black tracking-wider text-muted uppercase">
          {t('section.lessonsHeading')}
        </h2>
        <ol className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0">
          {section.lessons.map((lesson, index) => (
            <li key={lesson.id} className={index > 0 ? 'border-t-2 border-divider' : ''}>
              <Link
                to="/learn/$language/$area/$section/$lesson"
                params={{ language, area, section: section.id, lesson: lesson.id }}
                className="flex min-h-[64px] items-center gap-3.5 px-4 py-3 text-text no-underline"
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 flex-none items-center justify-center rounded-full bg-subtle text-sm font-black text-muted"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 text-base leading-[22px] font-extrabold">
                  {lesson.title}
                </span>
                <Icon name="chevron" size={20} className="flex-none text-muted" />
              </Link>
            </li>
          ))}
          {section.situation ? (
            <li className="border-t-2 border-divider">
              <Link
                to="/learn/$language/$area/$section/situation"
                params={{ language, area, section: section.id }}
                className="flex min-h-[64px] items-center gap-3.5 px-4 py-3 text-text no-underline"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-8 flex-none items-center justify-center rounded-full ${areaPalette(area).header} text-white`}
                >
                  <Icon name="expressions" size={16} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={`text-xs leading-4 font-black tracking-wide uppercase ${areaPalette(area).text}`}
                  >
                    {t('section.situationLabel')}
                  </span>
                  <span className="text-base leading-[22px] font-extrabold">
                    {section.situation.title}
                  </span>
                  <span className="text-[13px] leading-[18px] text-muted">
                    {t('section.situationHint')}
                  </span>
                </span>
                <Icon name="chevron" size={20} className="flex-none text-muted" />
              </Link>
            </li>
          ) : null}
        </ol>
      </main>
    </div>
  );
}
