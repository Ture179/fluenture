import { describe, expect, it } from 'vitest';

import type { AnswerRecord } from '../practice/practiceState';
import { createMemoryEventStore } from '../storage/eventStore';
import { createFakeSyncServer } from './fakeSyncServer';
import { syncOnce } from './syncOnce';

function record(n: number): AnswerRecord {
  return {
    lessonId: 'en.test.lesson',
    language: 'en',
    exerciseId: `ex-${String(n)}`,
    exerciseType: 'multiple-choice',
    phase: 'use',
    itemIds: ['en.test.for'],
    response: 'for',
    correct: true,
    nearMiss: false,
    answeredAt: 1_790_000_000_000 + n,
    responseTimeMs: 900,
  };
}

describe('syncOnce', () => {
  it('brings the answers of one device to another device of the same account', async () => {
    const server = createFakeSyncServer();
    const phone = createMemoryEventStore('phone');
    const computer = createMemoryEventStore('computer');
    for (let n = 0; n < 10; n += 1) await phone.append(record(n));

    expect(await syncOnce(phone, server.apiFor('ana'), 'ana')).toEqual({ pushed: 10, pulled: 0 });
    expect(await syncOnce(computer, server.apiFor('ana'), 'ana')).toEqual({
      pushed: 0,
      pulled: 10,
    });

    expect(await computer.all()).toHaveLength(10);
    expect(await phone.pendingCount()).toBe(0);
    // Answers that came from the server never go back into the outbox.
    expect(await computer.pendingCount()).toBe(0);
  });

  it('keeps offline answers in the outbox and uploads them once when the connection returns', async () => {
    const server = createFakeSyncServer();
    const store = createMemoryEventStore();
    await store.append(record(1));
    await store.append(record(2));

    server.setOffline(true);
    await expect(syncOnce(store, server.apiFor('ana'), 'ana')).rejects.toMatchObject({
      code: 'offline',
    });
    expect(await store.pendingCount()).toBe(2);

    server.setOffline(false);
    await syncOnce(store, server.apiFor('ana'), 'ana');
    await syncOnce(store, server.apiFor('ana'), 'ana');

    expect(server.eventsOf('ana')).toHaveLength(2);
    expect(await store.all()).toHaveLength(2);
  });

  it('pulls every page and remembers where it stopped', async () => {
    const server = createFakeSyncServer();
    const phone = createMemoryEventStore('phone');
    for (let n = 0; n < 5; n += 1) await phone.append(record(n));
    await syncOnce(phone, server.apiFor('ana'), 'ana');

    const computer = createMemoryEventStore('computer');
    await syncOnce(computer, server.apiFor('ana', 2), 'ana');

    expect(await computer.all()).toHaveLength(5);
    expect(await computer.syncState()).toEqual({ cursor: 5, accountId: 'ana' });
  });

  it('drops rejected events from the outbox instead of resending them forever', async () => {
    const server = createFakeSyncServer();
    const store = createMemoryEventStore();
    await store.append(record(1));
    const [bad] = await store.all();
    server.rejectIds([bad?.id ?? '']);

    expect(await syncOnce(store, server.apiFor('ana'), 'ana')).toMatchObject({ pushed: 0 });
    expect(await store.pendingCount()).toBe(0);
  });

  it('starts clean when another account synced on this device before', async () => {
    const server = createFakeSyncServer();
    const store = createMemoryEventStore();
    await store.append(record(1));
    await syncOnce(store, server.apiFor('ana'), 'ana');

    await syncOnce(store, server.apiFor('ben'), 'ben');

    expect(await store.all()).toEqual([]);
    expect(server.eventsOf('ben')).toEqual([]);
    expect(await store.syncState()).toEqual({ cursor: 0, accountId: 'ben' });
  });
});
