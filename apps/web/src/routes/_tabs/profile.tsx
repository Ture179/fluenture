import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { MyDataSection } from '../../account/MyDataSection';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { ThemeSettings } from '../../components/ThemeSettings';
import type { SyncSnapshot } from '../../sync/syncer';

export const Route = createFileRoute('/_tabs/profile')({
  component: ProfilePage,
});

function useSyncLabel(snapshot: SyncSnapshot): string {
  const { t } = useTranslation();
  if (snapshot.status === 'syncing') return t('sync.syncing');
  if (snapshot.pending === 0) return t('sync.upToDate');
  if (snapshot.status === 'offline') return t('sync.offline', { count: snapshot.pending });
  if (snapshot.status === 'error') return t('sync.error', { count: snapshot.pending });
  return t('sync.pending', { count: snapshot.pending });
}

function ProfilePage() {
  const { t } = useTranslation();
  const { auth, sync, events } = Route.useRouteContext();
  const navigate = useNavigate();
  const snapshot = useSyncExternalStore(sync.subscribe, sync.snapshot, sync.snapshot);
  const syncLabel = useSyncLabel(snapshot);
  const [leaving, setLeaving] = useState(false);
  const [unsynced, setUnsynced] = useState(0);
  const account = auth.current();

  const logOut = async () => {
    await auth.logOut();
    // The next account on this device starts from its own log.
    await events.clear();
    await navigate({ to: '/welcome' });
  };

  const onLogOut = async () => {
    setLeaving(true);
    await sync.run();
    const pending = await events.pendingCount();
    if (pending > 0) {
      setUnsynced(pending);
      setLeaving(false);
      return;
    }
    await logOut();
  };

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

        <div className="flex items-center gap-2.5 rounded-2xl bg-subtle px-4 py-3">
          <span className={snapshot.pending === 0 ? 'text-correct' : 'text-muted'}>
            <Icon name={snapshot.pending === 0 ? 'check' : 'review'} size={20} />
          </span>
          <p role="status" className="m-0 min-w-0 flex-1 text-sm font-bold">
            {syncLabel}
          </p>
          {snapshot.pending > 0 && snapshot.status !== 'syncing' ? (
            <button
              type="button"
              onClick={() => void sync.run()}
              className="flex-none cursor-pointer text-sm font-extrabold text-nav-active"
            >
              {t('sync.now')}
            </button>
          ) : null}
        </div>

        {unsynced > 0 ? (
          <div
            role="alertdialog"
            aria-labelledby="unsynced-title"
            className="flex flex-col gap-3 rounded-2xl bg-incorrect-soft p-4"
          >
            <p id="unsynced-title" className="m-0 text-[15px] font-bold text-incorrect">
              {t('sync.logOutWarning', { count: unsynced })}
            </p>
            <div className="flex gap-2.5">
              <Button
                variant="secondary"
                onClick={() => {
                  setUnsynced(0);
                }}
              >
                {t('sync.stay')}
              </Button>
              <Button variant="secondary" onClick={() => void logOut()}>
                {t('sync.logOutAnyway')}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" disabled={leaving} onClick={() => void onLogOut()}>
            {t('profile.logOut')}
          </Button>
        )}
      </section>

      <ThemeSettings />

      <MyDataSection />
    </div>
  );
}
