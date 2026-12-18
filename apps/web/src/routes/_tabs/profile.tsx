import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { ThemeSettings } from '../../components/ThemeSettings';

export const Route = createFileRoute('/_tabs/profile')({
  component: ProfilePage,
});

function ProfilePage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="m-0 text-[26px] leading-tight font-black">{t('profile.title')}</h1>
      <ThemeSettings />
    </div>
  );
}
