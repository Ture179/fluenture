import 'fake-indexeddb/auto';

import { openDB } from 'idb';
import { describe, expect, it, vi } from 'vitest';

import type { AnswerRecord } from '../practice/practiceState';
import { createIndexedDbEventStore, deviceId, EVENT_SCHEMA_VERSION } from './eventStore';

function record(answeredAt: number, correct = true): AnswerRecord {
  return {
    lessonId: 'en.test.lesson',
    language: 'en',
    exerciseId: `ex-${String(answeredAt)}`,
    exerciseType: 'multiple-choice',
    phase: 'recognize',
    itemIds: ['en.test.item'],
    response: 'for',
    correct,
    nearMiss: false,
    answeredAt,
    responseTimeMs: 1200,
  };
}

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

let dbCounter = 0;
const freshDb = () => `fluenture-test-${String((dbCounter += 1))}`;

describe('IndexedDB event store', () => {
  it('saves events with id, version and device, oldest first', async () => {
    const store = createIndexedDbEventStore(freshDb(), memoryStorage());
    await store.append(record(2000));
    await store.append(record(1000, false));

    const events = await store.all();
    expect(events.map((event) => event.answeredAt)).toEqual([1000, 2000]);
    expect(events[0]).toMatchObject({ ...record(1000, false), v: EVENT_SCHEMA_VERSION });
    expect(events[0]?.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(events[0]?.id).not.toBe(events[1]?.id);
    expect(events[0]?.deviceId).toBe(events[1]?.deviceId);
  });

  it('keeps events after the app restarts', async () => {
    const name = freshDb();
    const storage = memoryStorage();
    await createIndexedDbEventStore(name, storage).append(record(1000));

    const reopened = createIndexedDbEventStore(name, storage);
    expect(await reopened.all()).toHaveLength(1);
  });

  it('only appends: no way to change or delete one event, only to clear everything', () => {
    const store = createIndexedDbEventStore(freshDb(), memoryStorage());
    expect(Object.keys(store).sort()).toEqual([
      'all',
      'append',
      'available',
      'clear',
      'markPushed',
      'merge',
      'pending',
      'pendingCount',
      'setSyncState',
      'syncState',
    ]);
  });

  it('keeps working without IndexedDB', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = createIndexedDbEventStore(freshDb(), memoryStorage());
    expect(store.available).toBe(false);
    await expect(store.append(record(1000))).resolves.toBeUndefined();
    expect(await store.all()).toEqual([]);
  });
});

describe('deviceId', () => {
  it('is created once and remembered', () => {
    const storage = memoryStorage();
    const first = deviceId(storage);
    expect(deviceId(storage)).toBe(first);
    expect(deviceId(memoryStorage())).not.toBe(first);
  });

  it('still returns an id when storage fails', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => undefined,
    };
    expect(deviceId(broken)).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('IndexedDB event store: sync', () => {
  it('keeps new events in the outbox until the server has them', async () => {
    const store = createIndexedDbEventStore(freshDb(), memoryStorage());
    await store.append(record(2000));
    await store.append(record(1000));

    const pending = await store.pending(10);
    expect(pending.map((event) => event.answeredAt)).toEqual([1000, 2000]);
    expect(await store.pending(1)).toHaveLength(1);

    await store.markPushed([pending[0]?.id ?? '']);
    expect(await store.pendingCount()).toBe(1);
    // Pushing never removes anything from the log.
    expect(await store.all()).toHaveLength(2);
  });

  it('merges events from other devices once, without putting them in the outbox', async () => {
    const store = createIndexedDbEventStore(freshDb(), memoryStorage());
    await store.append(record(1000));
    const [own] = await store.all();
    if (!own) throw new Error('no event');
    const remote = { ...own, id: 'remote-1', deviceId: 'phone', answeredAt: 500 };

    expect(await store.merge([remote, own])).toBe(1);
    expect(await store.merge([remote])).toBe(0);
    expect((await store.all()).map((event) => event.id)).toEqual(['remote-1', own.id]);
    expect(await store.pendingCount()).toBe(1);
  });

  it('remembers the sync state and clears everything on demand', async () => {
    const store = createIndexedDbEventStore(freshDb(), memoryStorage());
    expect(await store.syncState()).toEqual({ cursor: 0, accountId: null });
    await store.append(record(1000));
    await store.setSyncState({ cursor: 42, accountId: 'u1' });
    expect(await store.syncState()).toEqual({ cursor: 42, accountId: 'u1' });

    await store.clear();

    expect(await store.all()).toEqual([]);
    expect(await store.pendingCount()).toBe(0);
    expect(await store.syncState()).toEqual({ cursor: 0, accountId: null });
  });

  it('puts answers saved before accounts existed in the outbox when upgrading', async () => {
    const name = freshDb();
    const old = await openDB(name, 1, {
      upgrade(database) {
        const events = database.createObjectStore('answerEvents', { keyPath: 'id' });
        events.createIndex('byAnsweredAt', 'answeredAt');
        events.createIndex('byItem', 'itemIds', { multiEntry: true });
        events.createIndex('byLesson', 'lessonId');
      },
    });
    await old.add('answerEvents', {
      ...record(1000),
      id: 'before-accounts',
      v: EVENT_SCHEMA_VERSION,
      deviceId: 'd',
    });
    old.close();

    const store = createIndexedDbEventStore(name, memoryStorage());

    expect((await store.pending(10)).map((event) => event.id)).toEqual(['before-accounts']);
  });
});
