import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

import type { AnswerRecord } from '../practice/practiceState';

/**
 * Local answer event log (spec section 8, ADR 0009). Append-only: events are never updated
 * or removed by the app's study flows; mastery, reviews and progress are derived from them.
 */

export const EVENT_SCHEMA_VERSION = 1;

export interface AnswerEvent extends AnswerRecord {
  /** Unique across devices, so sync can merge logs by id without conflicts (epic E5). */
  id: string;
  v: typeof EVENT_SCHEMA_VERSION;
  deviceId: string;
}

export interface EventStore {
  /** False when the device has no usable IndexedDB; practice still works, nothing is saved. */
  readonly available: boolean;
  append: (record: AnswerRecord) => Promise<void>;
  /** Every event, oldest first. */
  all: () => Promise<AnswerEvent[]>;

  // Sync with the account (ADR 0011).
  /** Events recorded on this device and not yet accepted by the server, oldest first. */
  pending: (limit: number) => Promise<AnswerEvent[]>;
  pendingCount: () => Promise<number>;
  /** The server has these events: they leave the outbox (never the log). */
  markPushed: (ids: readonly string[]) => Promise<void>;
  /** Adds events from other devices that are not on this one yet. Returns how many were new. */
  merge: (events: readonly AnswerEvent[]) => Promise<number>;
  /** Server sequence number of the last pulled event, and the account it belongs to. */
  syncState: () => Promise<SyncState>;
  setSyncState: (state: SyncState) => Promise<void>;
  /** Removes everything: used when the account logs out or is deleted. */
  clear: () => Promise<void>;
}

export interface SyncState {
  cursor: number;
  /** Account the synced events belong to, or null before the first sync. */
  accountId: string | null;
}

const EMPTY_SYNC_STATE: SyncState = { cursor: 0, accountId: null };

interface FluentureDb extends DBSchema {
  answerEvents: {
    key: string;
    value: AnswerEvent;
    indexes: { byAnsweredAt: number; byItem: string; byLesson: string };
  };
  /** Ids of events to push. */
  outbox: { key: string; value: { id: string; answeredAt: number } };
  meta: { key: string; value: SyncState };
}

export const DEFAULT_DB_NAME = 'fluenture';
const DB_VERSION = 2;
const SYNC_STATE_KEY = 'sync';
const DEVICE_ID_KEY = 'fluenture.deviceId';

function newId(): string {
  return crypto.randomUUID();
}

/** A random id for this device, created once and remembered. */
export function deviceId(storage: Pick<Storage, 'getItem' | 'setItem'> | undefined): string {
  try {
    const existing = storage?.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const created = newId();
    storage?.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return newId();
  }
}

function toEvent(record: AnswerRecord, device: string): AnswerEvent {
  return { ...record, id: newId(), v: EVENT_SCHEMA_VERSION, deviceId: device };
}

export function createIndexedDbEventStore(
  dbName = DEFAULT_DB_NAME,
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.localStorage,
): EventStore {
  const available = typeof indexedDB !== 'undefined';
  const device = deviceId(storage);
  let db: Promise<IDBPDatabase<FluentureDb>> | undefined;

  const open = () => {
    db ??= openDB<FluentureDb>(dbName, DB_VERSION, {
      upgrade(database, oldVersion, _newVersion, transaction) {
        if (oldVersion < 1) {
          const store = database.createObjectStore('answerEvents', { keyPath: 'id' });
          store.createIndex('byAnsweredAt', 'answeredAt');
          store.createIndex('byItem', 'itemIds', { multiEntry: true });
          store.createIndex('byLesson', 'lessonId');
        }
        if (oldVersion < 2) {
          const outbox = database.createObjectStore('outbox', { keyPath: 'id' });
          database.createObjectStore('meta');
          // Answers saved before accounts existed are uploaded on the first login. Only
          // requests on this upgrade transaction run here, so it stays open until they finish.
          void transaction
            .objectStore('answerEvents')
            .getAll()
            .then((events) =>
              Promise.all(
                events.map((event) => outbox.put({ id: event.id, answeredAt: event.answeredAt })),
              ),
            );
        }
      },
    });
    return db;
  };

  /** Runs a read, returning the fallback when IndexedDB is missing or fails. */
  const read = async <T>(fallback: T, run: (database: IDBPDatabase<FluentureDb>) => Promise<T>) => {
    if (!available) return fallback;
    try {
      return await run(await open());
    } catch (error) {
      console.error('Could not read the local answer log', error);
      return fallback;
    }
  };

  return {
    available,
    async append(record) {
      if (!available) return;
      try {
        const event = toEvent(record, device);
        const tx = (await open()).transaction(['answerEvents', 'outbox'], 'readwrite');
        await Promise.all([
          tx.objectStore('answerEvents').add(event),
          tx.objectStore('outbox').add({ id: event.id, answeredAt: event.answeredAt }),
          tx.done,
        ]);
      } catch (error) {
        // Losing one event must never break practice; it is reported for debugging only.
        console.error('Could not save the answer event', error);
      }
    },
    all: () => read([], (database) => database.getAllFromIndex('answerEvents', 'byAnsweredAt')),
    pending: (limit) =>
      read([], async (database) => {
        const tx = database.transaction(['outbox', 'answerEvents']);
        const entries = await tx.objectStore('outbox').getAll();
        entries.sort((a, b) => a.answeredAt - b.answeredAt);
        const events = await Promise.all(
          entries.slice(0, limit).map((entry) => tx.objectStore('answerEvents').get(entry.id)),
        );
        return events.filter((event): event is AnswerEvent => event !== undefined);
      }),
    pendingCount: () => read(0, (database) => database.count('outbox')),
    async markPushed(ids) {
      await read(undefined, async (database) => {
        const tx = database.transaction('outbox', 'readwrite');
        await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]);
      });
    },
    merge: (events) =>
      read(0, async (database) => {
        const tx = database.transaction('answerEvents', 'readwrite');
        let added = 0;
        for (const event of events) {
          if ((await tx.store.getKey(event.id)) === undefined) {
            await tx.store.add(event);
            added += 1;
          }
        }
        await tx.done;
        return added;
      }),
    syncState: () =>
      read(
        EMPTY_SYNC_STATE,
        async (database) => (await database.get('meta', SYNC_STATE_KEY)) ?? EMPTY_SYNC_STATE,
      ),
    async setSyncState(state) {
      await read(undefined, (database) => database.put('meta', state, SYNC_STATE_KEY));
    },
    async clear() {
      await read(undefined, async (database) => {
        const tx = database.transaction(['answerEvents', 'outbox', 'meta'], 'readwrite');
        await Promise.all([
          tx.objectStore('answerEvents').clear(),
          tx.objectStore('outbox').clear(),
          tx.objectStore('meta').clear(),
          tx.done,
        ]);
      });
    },
  };
}

/** In-memory store with the same contract, for tests. */
export function createMemoryEventStore(
  device = 'test-device',
): EventStore & { events: AnswerEvent[] } {
  const events: AnswerEvent[] = [];
  const outbox = new Set<string>();
  let state: SyncState = EMPTY_SYNC_STATE;
  const byTime = (list: AnswerEvent[]) => [...list].sort((a, b) => a.answeredAt - b.answeredAt);
  return {
    available: true,
    events,
    append(record) {
      const event = toEvent(record, device);
      events.push(event);
      outbox.add(event.id);
      return Promise.resolve();
    },
    all: () => Promise.resolve(byTime(events)),
    pending: (limit) =>
      Promise.resolve(byTime(events.filter((event) => outbox.has(event.id))).slice(0, limit)),
    pendingCount: () => Promise.resolve(outbox.size),
    markPushed(ids) {
      for (const id of ids) outbox.delete(id);
      return Promise.resolve();
    },
    merge(incoming) {
      const known = new Set(events.map((event) => event.id));
      const fresh = incoming.filter((event) => !known.has(event.id));
      events.push(...fresh);
      return Promise.resolve(fresh.length);
    },
    syncState: () => Promise.resolve(state),
    setSyncState(next) {
      state = next;
      return Promise.resolve();
    },
    clear() {
      events.length = 0;
      outbox.clear();
      state = EMPTY_SYNC_STATE;
      return Promise.resolve();
    },
  };
}
