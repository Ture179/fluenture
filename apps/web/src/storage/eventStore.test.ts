import 'fake-indexeddb/auto';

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

  it('only appends: there is no way to change or delete an event', () => {
    const store = createIndexedDbEventStore(freshDb(), memoryStorage());
    expect(Object.keys(store).sort()).toEqual(['all', 'append', 'available']);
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
