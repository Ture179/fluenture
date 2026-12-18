import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

export const Route = createFileRoute('/_tabs/review')({
  component: ReviewPage,
});

function ReviewPage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <h1 className="m-0 text-[26px] leading-tight font-black">{t('review.title')}</h1>
      <p className="m-0 text-[15px] text-muted">{t('placeholder.comingSoon')}</p>
    </div>
  );
}
