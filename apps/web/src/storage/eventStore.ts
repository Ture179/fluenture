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
}

interface FluentureDb extends DBSchema {
  answerEvents: {
    key: string;
    value: AnswerEvent;
    indexes: { byAnsweredAt: number; byItem: string; byLesson: string };
  };
}

export const DEFAULT_DB_NAME = 'fluenture';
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
    db ??= openDB<FluentureDb>(dbName, 1, {
      upgrade(database) {
        const store = database.createObjectStore('answerEvents', { keyPath: 'id' });
        store.createIndex('byAnsweredAt', 'answeredAt');
        store.createIndex('byItem', 'itemIds', { multiEntry: true });
        store.createIndex('byLesson', 'lessonId');
      },
    });
    return db;
  };

  return {
    available,
    async append(record) {
      if (!available) return;
      try {
        await (await open()).add('answerEvents', toEvent(record, device));
      } catch (error) {
        // Losing one event must never break practice; it is reported for debugging only.
        console.error('Could not save the answer event', error);
      }
    },
    async all() {
      if (!available) return [];
      try {
        return await (await open()).getAllFromIndex('answerEvents', 'byAnsweredAt');
      } catch (error) {
        console.error('Could not read answer events', error);
        return [];
      }
    },
  };
}

/** In-memory store with the same contract, for tests. */
export function createMemoryEventStore(
  device = 'test-device',
): EventStore & { events: AnswerEvent[] } {
  const events: AnswerEvent[] = [];
  return {
    available: true,
    events,
    append(record) {
      events.push(toEvent(record, device));
      return Promise.resolve();
    },
    all() {
      return Promise.resolve([...events].sort((a, b) => a.answeredAt - b.answeredAt));
    },
  };
}
