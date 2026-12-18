import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

export const Route = createFileRoute('/_tabs/')({
  component: HomePage,
});

// Placeholder until the home screen story (#22) brings the areas.
function HomePage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1">
      <h1 className="m-0 text-[26px] leading-tight font-black tracking-tight">{t('home.title')}</h1>
      <p className="m-0 text-[15px] text-muted">{t('home.tagline')}</p>
    </div>
  );
}
