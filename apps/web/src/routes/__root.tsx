import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../components/Button';
import { UpdateBanner } from '../pwa/UpdateBanner';
import type { RouterContext } from '../router';

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFound,
});

function RootLayout() {
  return (
    <>
      <UpdateBanner />
      <Outlet />
    </>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-6 px-5">
      <h1 className="m-0 text-[26px] leading-tight font-black">{t('notFound.title')}</h1>
      <ButtonLink to="/">{t('notFound.back')}</ButtonLink>
    </main>
  );
}
