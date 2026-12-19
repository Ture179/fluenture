import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../../components/Button';
import { ThemeSettings } from '../../components/ThemeSettings';

export const Route = createFileRoute('/_tabs/profile')({
  component: ProfilePage,
});

function ProfilePage() {
  const { t } = useTranslation();
  const { auth } = Route.useRouteContext();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const account = auth.current();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="m-0 text-[26px] leading-tight font-black">{t('profile.title')}</h1>

      <section aria-labelledby="account-heading" className="flex flex-col gap-3">
        <h2
          id="account-heading"
          className="m-0 text-xs font-black tracking-wider text-muted uppercase"
        >
          {t('profile.account')}
        </h2>
        <p className="m-0 text-base font-extrabold break-all">{account?.email}</p>
        <Button
          variant="secondary"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            void auth.logOut().then(() => navigate({ to: '/welcome' }));
          }}
        >
          {t('profile.logOut')}
        </Button>
      </section>

      <ThemeSettings />
    </div>
  );
}
