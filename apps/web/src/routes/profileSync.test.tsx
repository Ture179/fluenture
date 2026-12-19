import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { createMemoryAuthClient } from '../account/auth';
import es from '../locales/es.json';
import type { AnswerRecord } from '../practice/practiceState';
import { createMemoryEventStore } from '../storage/eventStore';
import { createIdleSyncClient } from '../sync/syncer';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp, TEST_ACCOUNT } from '../test/renderApp';

const record: AnswerRecord = {
  lessonId: 'en.test.for-since',
  language: 'en',
  exerciseId: 'en.test.for-since.ex-01',
  exerciseType: 'multiple-choice',
  phase: 'recognize',
  itemIds: ['en.test.for'],
  response: 'for',
  correct: true,
  nearMiss: false,
  answeredAt: Date.now(),
  responseTimeMs: 1000,
};

async function renderProfile(pendingAnswers: number) {
  const events = createMemoryEventStore();
  for (let n = 0; n < pendingAnswers; n += 1) await events.append(record);
  const auth = createMemoryAuthClient(TEST_ACCOUNT);
  renderApp(
    '/profile',
    testCatalog,
    testLessons,
    testSituations,
    events,
    auth,
    createIdleSyncClient(pendingAnswers),
  );
  return { events, auth };
}

describe('Sync in Profile', () => {
  it('says everything is synced', async () => {
    await renderProfile(0);
    expect(await screen.findByText(es.sync.upToDate)).toBeInTheDocument();
  });

  it('shows how many answers are waiting', async () => {
    await renderProfile(3);
    expect(await screen.findByText('3 respuestas sin sincronizar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: es.sync.now })).toBeInTheDocument();
  });

  it('logs out and clears the device when nothing is left to sync', async () => {
    const user = userEvent.setup();
    const { events, auth } = await renderProfile(0);
    await events.merge([{ ...record, id: 'from-server', v: 1, deviceId: 'phone' }]);

    await user.click(await screen.findByRole('button', { name: es.profile.logOut }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.auth.welcome.title }),
    ).toBeInTheDocument();
    expect(await events.all()).toEqual([]);
    expect(auth.current()).toBeNull();
  });

  it('warns before losing unsynced answers', async () => {
    const user = userEvent.setup();
    const { events, auth } = await renderProfile(2);

    await user.click(await screen.findByRole('button', { name: es.profile.logOut }));

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'Tenés 2 respuestas sin sincronizar. Si cerrás sesión ahora, se pierden.',
    );
    await user.click(screen.getByRole('button', { name: es.sync.stay }));
    expect(auth.current()).not.toBeNull();
    expect(await events.pendingCount()).toBe(2);

    await user.click(screen.getByRole('button', { name: es.profile.logOut }));
    await user.click(await screen.findByRole('button', { name: es.sync.logOutAnyway }));
    expect(
      await screen.findByRole('heading', { level: 1, name: es.auth.welcome.title }),
    ).toBeInTheDocument();
    expect(await events.all()).toEqual([]);
  });
});
