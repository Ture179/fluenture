import {
  createRootRouteWithContext,
  Outlet,
  redirect,
  useNavigate,
  useRouteContext,
} from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../components/Button';
import { UpdateBanner } from '../pwa/UpdateBanner';
import type { RouterContext } from '../router';

/** Screens reachable without an account (ADR 0011: the account is required). */
const PUBLIC_PATHS = new Set([
  '/welcome',
  '/signup',
  '/login',
  '/forgot-password',
  '/reset-password',
]);

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: ({ context, location }) => {
    const signedIn = context.auth.current() !== null;
    const isPublic = PUBLIC_PATHS.has(location.pathname);
    if (!signedIn && !isPublic) throw redirect({ to: '/welcome' });
    if (signedIn && isPublic) throw redirect({ to: '/' });
  },
  component: RootLayout,
  notFoundComponent: NotFound,
});

function RootLayout() {
  const { auth } = useRouteContext({ from: '__root__' });
  const navigate = useNavigate();

  // Online, make sure the remembered session still exists; offline, keep studying.
  useEffect(() => {
    if (auth.current() === null || !navigator.onLine) return;
    void auth.verify().then((valid) => {
      if (!valid) void navigate({ to: '/login' });
    });
  }, [auth, navigate]);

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
