import { useLocation } from '@tanstack/react-router';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { applyUpdate, isSessionPath, subscribeToUpdates, updateIsReady } from './updates';

/** Quiet notice that a new version is ready. Hidden during sessions; it waits for the next screen. */
export function UpdateBanner() {
  const { t } = useTranslation();
  const ready = useSyncExternalStore(subscribeToUpdates, updateIsReady, updateIsReady);
  const pathname = useLocation({ select: (location) => location.pathname });
  const [updating, setUpdating] = useState(false);

  if (!ready || isSessionPath(pathname)) return null;

  return (
    <div
      role="status"
      className="mx-auto flex max-w-xl items-center gap-3 bg-subtle px-5 py-2.5 text-text"
    >
      <p className="m-0 min-w-0 flex-1 text-sm font-bold">{t('update.ready')}</p>
      <button
        type="button"
        disabled={updating}
        onClick={() => {
          setUpdating(true);
          void applyUpdate();
        }}
        className="h-9 flex-none cursor-pointer rounded-full bg-primary px-4 text-sm font-extrabold text-white disabled:opacity-60"
      >
        {t('update.apply')}
      </button>
    </div>
  );
}
