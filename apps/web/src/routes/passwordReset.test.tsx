import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { createMemoryAuthClient } from '../account/auth';
import { ApiError } from '../account/http';
import es from '../locales/es.json';
import { createMemoryEventStore } from '../storage/eventStore';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp } from '../test/renderApp';

function renderSignedOut(path: string, failWith?: ApiError) {
  const auth = createMemoryAuthClient(null, failWith ? { failWith } : {});
  renderApp(path, testCatalog, testLessons, testSituations, createMemoryEventStore(), auth);
  return auth;
}

describe('Forgot password', () => {
  it('is linked from the login screen', async () => {
    renderSignedOut('/login');
    expect(await screen.findByRole('link', { name: es.auth.forgot.link })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });

  it('asks for a link and gives the same answer whether the account exists or not', async () => {
    const user = userEvent.setup();
    const auth = renderSignedOut('/forgot-password');

    await user.type(await screen.findByLabelText(es.auth.email), 'ana@example.com');
    await user.click(screen.getByRole('button', { name: es.auth.forgot.submit }));

    expect(await screen.findByText(es.auth.forgot.sent)).toBeInTheDocument();
    expect(auth.calls).toEqual(['reset-request:ana@example.com']);
  });
});

describe('Reset password', () => {
  it('sets the new password from the link and opens the app', async () => {
    const user = userEvent.setup();
    const auth = renderSignedOut('/reset-password?token=abc123');

    await user.type(
      await screen.findByLabelText(es.auth.reset.newPassword),
      'a brand new passphrase',
    );
    await user.click(screen.getByRole('button', { name: es.auth.reset.submit }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.home.title }),
    ).toBeInTheDocument();
    expect(auth.calls).toEqual(['reset:abc123']);
  });

  it('explains a used or expired link and offers a new one', async () => {
    const user = userEvent.setup();
    renderSignedOut('/reset-password?token=old', new ApiError('invalid_link', 410));

    await user.type(
      await screen.findByLabelText(es.auth.reset.newPassword),
      'a brand new passphrase',
    );
    await user.click(screen.getByRole('button', { name: es.auth.reset.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(es.auth.reset.invalidLink);
    expect(screen.getByRole('link', { name: es.auth.reset.askAgain })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });
});
