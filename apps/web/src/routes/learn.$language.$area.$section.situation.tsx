import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AreaHeader } from '../components/AreaHeader';
import { Icon } from '../components/Icon';
import { findSection } from '../content/catalog';

// Placeholder until the Situation screen (#32, second part).
export const Route = createFileRoute('/learn/$language/$area/$section/situation')({
  loader: ({ params, context }) => {
    const section = findSection(context.catalog, params.language, params.area, params.section);
    const situation = section?.situation ? context.situations.get(section.situation.id) : undefined;
    if (!situation) throw notFound();
    return { situation };
  },
  component: SituationPage,
});

function SituationPage() {
  const { t } = useTranslation();
  const params = Route.useParams();
  const { situation } = Route.useLoaderData();

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <AreaHeader
        area={situation.area}
        action={
          <Link
            to="/learn/$language/$area/$section"
            params={params}
            aria-label={t('situation.back')}
            className="flex size-11 items-center justify-center rounded-full text-white"
          >
            <Icon name="back" />
          </Link>
        }
        eyebrow={t('section.situationLabel')}
        title={situation.title}
        subtitle={situation.setting}
      />
      <main className="px-5 pt-6">
        <p className="m-0 text-[15px] text-muted">{t('situation.comingSoon')}</p>
      </main>
    </div>
  );
}
