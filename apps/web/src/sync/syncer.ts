import type { AuthClient } from '../account/auth';
import { ApiError } from '../account/http';
import type { EventStore } from '../storage/eventStore';
import { syncOnce, type SyncApi } from './syncOnce';

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';

export interface SyncSnapshot {
  status: SyncStatus;
  pending: number;
  lastSyncedAt: number | null;
}

/** What screens need from sync: its state, and a way to sync now. */
export interface SyncClient {
  snapshot: () => SyncSnapshot;
  subscribe: (listener: () => void) => () => void;
  /** Syncs now (or joins the sync in progress). Resolves when it ends, never rejects. */
  run: () => Promise<void>;
}

interface SyncerOptions {
  store: EventStore;
  api: SyncApi;
  auth: AuthClient;
  isOnline?: () => boolean;
  /** New events arrived from other devices: derived screens must recompute. */
  onNewEvents?: () => void;
  /** The session ended on the server. */
  onSignedOut?: () => void;
}

/** Syncs when the app opens, when the connection returns, after answers and periodically. */
export function createSyncer({
  store,
  api,
  auth,
  isOnline = () => navigator.onLine,
  onNewEvents,
  onSignedOut,
}: SyncerOptions): SyncClient & {
  start: () => () => void;
  /** The same store, but each answer schedules a sync shortly after. */
  trackedStore: EventStore;
} {
  let snapshot: SyncSnapshot = { status: 'idle', pending: 0, lastSyncedAt: null };
  const listeners = new Set<() => void>();
  let running: Promise<void> | undefined;
  let scheduled: ReturnType<typeof setTimeout> | undefined;

  const update = (patch: Partial<SyncSnapshot>) => {
    snapshot = { ...snapshot, ...patch };
    for (const listener of listeners) listener();
  };

  const refreshPending = async () => {
    update({ pending: await store.pendingCount() });
  };

  const runOnce = async () => {
    const account = auth.current();
    if (!account) return;
    if (!isOnline()) {
      await refreshPending();
      update({ status: 'offline' });
      return;
    }
    update({ status: 'syncing' });
    try {
      const { pulled } = await syncOnce(store, api, account.id);
      update({ status: 'idle', lastSyncedAt: Date.now() });
      if (pulled > 0) onNewEvents?.();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthenticated') {
        update({ status: 'idle' });
        onSignedOut?.();
      } else {
        update({
          status: error instanceof ApiError && error.code === 'offline' ? 'offline' : 'error',
        });
      }
    }
    await refreshPending();
  };

  const run = () => {
    running ??= runOnce().finally(() => {
      running = undefined;
    });
    return running;
  };

  const schedule = (delayMs: number) => {
    if (scheduled) clearTimeout(scheduled);
    scheduled = setTimeout(() => {
      scheduled = undefined;
      void run();
    }, delayMs);
  };

  const trackedStore: EventStore = {
    ...store,
    async append(record) {
      await store.append(record);
      await refreshPending();
      // A few seconds later, so a burst of answers goes in one request.
      schedule(3000);
    },
    async clear() {
      await store.clear();
      await refreshPending();
    },
  };

  return {
    snapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    run,
    trackedStore,
    start() {
      const onOnline = () => void run();
      const onVisible = () => {
        if (document.visibilityState === 'visible') void run();
      };
      window.addEventListener('online', onOnline);
      document.addEventListener('visibilitychange', onVisible);
      const interval = setInterval(() => void run(), 5 * 60_000);
      void run();
      return () => {
        window.removeEventListener('online', onOnline);
        document.removeEventListener('visibilitychange', onVisible);
        clearInterval(interval);
        if (scheduled) clearTimeout(scheduled);
      };
    },
  };
}

/** A client that never syncs, for tests that do not care about sync. */
export function createIdleSyncClient(pending = 0): SyncClient {
  const snapshot: SyncSnapshot = { status: 'idle', pending, lastSyncedAt: null };
  return {
    snapshot: () => snapshot,
    subscribe: () => () => undefined,
    run: () => Promise.resolve(),
  };
}
