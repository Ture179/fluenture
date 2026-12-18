import { createFileRoute, notFound } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../components/Button';

// Placeholder until the exercise screens (epic E2).
export const Route = createFileRoute('/learn/$language/$area/$section/$lesson/practice')({
  loader: ({ params, context }) => {
    if (!context.lessons.has(params.lesson)) throw notFound();
  },
  component: PracticePage,
});

function PracticePage() {
  const { t } = useTranslation();
  const params = Route.useParams();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 px-5">
      <h1 className="m-0 text-[26px] leading-tight font-black">{t('practice.title')}</h1>
      <p className="m-0 text-[15px] text-muted">{t('practice.comingSoon')}</p>
      <ButtonLink to="/learn/$language/$area/$section/$lesson" params={params} variant="secondary">
        {t('practice.back')}
      </ButtonLink>
    </main>
  );
}
