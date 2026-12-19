import { describe, expect, it, vi } from 'vitest';

import { createMemoryAuthClient } from '../account/auth';
import { ApiError } from '../account/http';
import type { AnswerRecord } from '../practice/practiceState';
import { createMemoryEventStore } from '../storage/eventStore';
import { createFakeSyncServer } from './fakeSyncServer';
import { createSyncer } from './syncer';

const ANA = { id: 'ana', email: 'ana@example.com' };

const record: AnswerRecord = {
  lessonId: 'en.test.lesson',
  language: 'en',
  exerciseId: 'ex-1',
  exerciseType: 'multiple-choice',
  phase: 'use',
  itemIds: ['en.test.for'],
  response: 'for',
  correct: true,
  nearMiss: false,
  answeredAt: 1_790_000_000_000,
  responseTimeMs: 900,
};

describe('createSyncer', () => {
  it('counts pending answers and reports offline without calling the API', async () => {
    const server = createFakeSyncServer();
    const syncer = createSyncer({
      store: createMemoryEventStore(),
      api: server.apiFor('ana'),
      auth: createMemoryAuthClient(ANA),
      isOnline: () => false,
    });
    await syncer.trackedStore.append(record);

    await syncer.run();

    expect(syncer.snapshot()).toMatchObject({ status: 'offline', pending: 1 });
    expect(server.eventsOf('ana')).toEqual([]);
  });

  it('syncs, clears the pending count and announces answers from other devices', async () => {
    const server = createFakeSyncServer();
    const phone = createMemoryEventStore('phone');
    await phone.append(record);
    await createSyncer({
      store: phone,
      api: server.apiFor('ana'),
      auth: createMemoryAuthClient(ANA),
      isOnline: () => true,
    }).run();

    const onNewEvents = vi.fn();
    const computer = createSyncer({
      store: createMemoryEventStore('computer'),
      api: server.apiFor('ana'),
      auth: createMemoryAuthClient(ANA),
      isOnline: () => true,
      onNewEvents,
    });
    await computer.run();

    expect(onNewEvents).toHaveBeenCalledOnce();
    expect(computer.snapshot()).toMatchObject({ status: 'idle', pending: 0 });
    expect(computer.snapshot().lastSyncedAt).not.toBeNull();
  });

  it('does nothing without an account and joins a sync in progress', async () => {
    const push = vi.fn(() => Promise.resolve({ accepted: [], rejected: [] }));
    const pull = vi.fn(() => Promise.resolve({ events: [], cursor: 0, more: false }));
    const signedOut = createSyncer({
      store: createMemoryEventStore(),
      api: { push, pull },
      auth: createMemoryAuthClient(null),
      isOnline: () => true,
    });
    await signedOut.run();
    expect(pull).not.toHaveBeenCalled();

    const signedIn = createSyncer({
      store: createMemoryEventStore(),
      api: { push, pull },
      auth: createMemoryAuthClient(ANA),
      isOnline: () => true,
    });
    await Promise.all([signedIn.run(), signedIn.run()]);
    expect(pull).toHaveBeenCalledOnce();
  });

  it('reports an ended session instead of an error', async () => {
    const onSignedOut = vi.fn();
    const syncer = createSyncer({
      store: createMemoryEventStore(),
      api: {
        push: () => Promise.reject(new ApiError('unauthenticated', 401)),
        pull: () => Promise.reject(new ApiError('unauthenticated', 401)),
      },
      auth: createMemoryAuthClient(ANA),
      isOnline: () => true,
      onSignedOut,
    });

    await syncer.run();

    expect(onSignedOut).toHaveBeenCalledOnce();
    expect(syncer.snapshot().status).toBe('idle');
  });
});
