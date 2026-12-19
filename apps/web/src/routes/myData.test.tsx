import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { createMemoryAuthClient } from '../account/auth';
import { ApiError } from '../account/http';
import es from '../locales/es.json';
import { createMemoryEventStore } from '../storage/eventStore';
import { createIdleSyncClient } from '../sync/syncer';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp, TEST_ACCOUNT } from '../test/renderApp';

function renderProfile(failWith?: ApiError) {
  const events = createMemoryEventStore();
  const auth = createMemoryAuthClient(TEST_ACCOUNT, failWith ? { failWith } : {});
  renderApp(
    '/profile',
    testCatalog,
    testLessons,
    testSituations,
    events,
    auth,
    createIdleSyncClient(),
  );
  return { events, auth };
}

describe('My data in Profile', () => {
  it('downloads the export as a file', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => 'blob:export');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const { auth } = renderProfile();

    await user.click(await screen.findByRole('button', { name: es.myData.download }));

    expect(auth.calls).toContain('export');
    expect(click).toHaveBeenCalledOnce();
  });

  it('deletes the account after confirming the password and clears the device', async () => {
    const user = userEvent.setup();
    const { auth, events } = renderProfile();
    await events.merge([
      {
        id: 'e1',
        v: 1,
        deviceId: 'd',
        lessonId: 'l',
        language: 'en',
        exerciseId: 'x',
        exerciseType: 'multiple-choice',
        phase: 'use',
        itemIds: ['i'],
        response: 'r',
        correct: true,
        nearMiss: false,
        answeredAt: 1,
        responseTimeMs: 1,
      },
    ]);

    await user.click(await screen.findByRole('button', { name: es.myData.delete }));
    expect(screen.getByText(es.myData.deleteWarning)).toBeInTheDocument();
    await user.type(screen.getByLabelText(es.myData.confirmPassword), 'correct horse battery');
    await user.click(screen.getByRole('button', { name: es.myData.deleteForever }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.auth.welcome.title }),
    ).toBeInTheDocument();
    expect(auth.calls).toContain('delete:correct horse battery');
    expect(await events.all()).toEqual([]);
  });

  it('keeps everything when the password is wrong', async () => {
    const user = userEvent.setup();
    const { auth } = renderProfile(new ApiError('invalid_credentials', 401));

    await user.click(await screen.findByRole('button', { name: es.myData.delete }));
    await user.type(screen.getByLabelText(es.myData.confirmPassword), 'nope');
    await user.click(screen.getByRole('button', { name: es.myData.deleteForever }));

    expect(await screen.findByRole('alert')).toHaveTextContent(es.myData.wrongPassword);
    expect(auth.current()).not.toBeNull();
  });
});
