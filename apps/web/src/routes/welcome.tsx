import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../components/Button';
import { Mascot } from '../components/Mascot';
import { useOnline } from '../pwa/useOnline';

/** First screen on a new device: the account is required (ADR 0011). */
export const Route = createFileRoute('/welcome')({
  component: WelcomePage,
});

function WelcomePage() {
  const { t } = useTranslation();
  const online = useOnline();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-between gap-8 bg-bg px-5 pt-16 pb-8 text-text">
      <div className="flex flex-col items-center gap-5 text-center">
        <Mascot size={132} />
        <h1 className="m-0 text-[30px] leading-9 font-black tracking-tight">
          {t('auth.welcome.title')}
        </h1>
        <p className="m-0 max-w-sm text-base leading-[23px] text-muted">{t('auth.welcome.text')}</p>
      </div>
      <div className="flex flex-col gap-3">
        {online ? null : (
          <p
            role="status"
            className="m-0 rounded-2xl bg-subtle px-4 py-3 text-center text-[15px] font-bold"
          >
            {t('auth.errors.offline')}
          </p>
        )}
        <ButtonLink to="/signup" fullWidth>
          {t('auth.welcome.createAccount')}
        </ButtonLink>
        <ButtonLink to="/login" variant="secondary" fullWidth>
          {t('auth.welcome.haveAccount')}
        </ButtonLink>
      </div>
    </main>
  );
}
