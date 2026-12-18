import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AreaHeader } from '../components/AreaHeader';
import { Icon } from '../components/Icon';
import { findArea } from '../content/catalog';

// Placeholder until the lesson intro screens (#24).
export const Route = createFileRoute('/learn/$language/$area/$section')({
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
      />
      <main className="px-5 pt-6">
        <p className="m-0 text-[15px] text-muted">{t('section.comingSoon')}</p>
      </main>
    </div>
  );
}
