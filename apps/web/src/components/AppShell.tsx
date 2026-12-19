import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon, type IconName } from './Icon';

interface Tab {
  to: '/' | '/review' | '/notes' | '/progress' | '/profile';
  icon: IconName;
  labelKey: 'nav.home' | 'nav.review' | 'nav.notes' | 'nav.progress' | 'nav.profile';
  exact: boolean;
}

const TABS: readonly Tab[] = [
  { to: '/', icon: 'home', labelKey: 'nav.home', exact: true },
  { to: '/review', icon: 'review', labelKey: 'nav.review', exact: false },
  { to: '/notes', icon: 'notes', labelKey: 'nav.notes', exact: false },
  { to: '/progress', icon: 'progress', labelKey: 'nav.progress', exact: false },
  { to: '/profile', icon: 'profile', labelKey: 'nav.profile', exact: false },
];

/** Frame for the main sections: scrollable content and the bottom navigation. */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <main className="flex-1 px-5 pt-5 pb-6">{children}</main>
      <nav
        aria-label={t('nav.label')}
        className="sticky bottom-0 grid h-[76px] grid-cols-5 border-t-2 border-divider bg-bg"
      >
        {TABS.map((tab) => (
          <Link
            key={tab.labelKey}
            to={tab.to}
            activeOptions={{ exact: tab.exact }}
            className="flex flex-col items-center justify-center gap-1 text-xs font-extrabold text-muted no-underline"
            activeProps={{ className: 'text-nav-active' }}
          >
            <Icon name={tab.icon} />
            <span>{t(tab.labelKey)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
