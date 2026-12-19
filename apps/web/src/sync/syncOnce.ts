import type { AnswerEvent, EventStore } from '../storage/eventStore';

/** The two sync calls of the API (ADR 0011). */
export interface SyncApi {
  push: (events: readonly AnswerEvent[]) => Promise<{ accepted: string[]; rejected: string[] }>;
  pull: (after: number) => Promise<{ events: AnswerEvent[]; cursor: number; more: boolean }>;
}

export const PUSH_BATCH = 500;

export interface SyncResult {
  pushed: number;
  /** Events from other devices added to this one. */
  pulled: number;
}

/**
 * One full sync: push the outbox, then pull what other devices sent. Safe to repeat at any
 * time: the server ignores events it already has and the store ignores known ids.
 */
export async function syncOnce(
  store: EventStore,
  api: SyncApi,
  accountId: string,
): Promise<SyncResult> {
  // The log on this device belongs to one account. If another account synced here before
  // (a session that ended without logging out), start clean instead of mixing them.
  const state = await store.syncState();
  if (state.accountId !== null && state.accountId !== accountId) await store.clear();

  let pushed = 0;
  for (;;) {
    const batch = await store.pending(PUSH_BATCH);
    if (batch.length === 0) break;
    const { accepted, rejected } = await api.push(batch);
    const done = [...accepted, ...rejected];
    // Nothing settled: stop instead of resending the same batch forever.
    if (done.length === 0) break;
    await store.markPushed(done);
    pushed += accepted.length;
    if (batch.length < PUSH_BATCH) break;
  }

  let pulled = 0;
  let cursor = (await store.syncState()).cursor;
  for (;;) {
    const page = await api.pull(cursor);
    pulled += await store.merge(page.events);
    cursor = page.cursor;
    await store.setSyncState({ cursor, accountId });
    if (!page.more) break;
  }
  return { pushed, pulled };
}
