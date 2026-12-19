import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { createMemoryAuthClient } from '../account/auth';
import { ApiError } from '../account/http';
import es from '../locales/es.json';
import { createMemoryEventStore } from '../storage/eventStore';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp, TEST_ACCOUNT } from '../test/renderApp';

function renderSignedOut(path: string, failWith?: ApiError) {
  const auth = createMemoryAuthClient(null, failWith ? { failWith } : {});
  renderApp(path, testCatalog, testLessons, testSituations, createMemoryEventStore(), auth);
  return auth;
}

async function fill(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(es.auth.email), email);
  await user.type(screen.getByLabelText(es.auth.password), password);
  return user;
}

describe('Account required', () => {
  it('sends a new device to the welcome screen', async () => {
    renderSignedOut('/progress');

    expect(
      await screen.findByRole('heading', { level: 1, name: es.auth.welcome.title }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: es.auth.welcome.createAccount })).toHaveAttribute(
      'href',
      '/signup',
    );
    expect(screen.getByRole('link', { name: es.auth.welcome.haveAccount })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('opens the app directly when the device remembers the account', async () => {
    renderApp('/welcome');
    expect(
      await screen.findByRole('heading', { level: 1, name: es.home.title }),
    ).toBeInTheDocument();
  });
});

describe('Sign up', () => {
  it('creates the account and opens the home screen', async () => {
    const auth = renderSignedOut('/signup');
    const user = await fill('ana@example.com', 'correct horse battery');

    await user.click(screen.getByRole('button', { name: es.auth.signup.submit }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.home.title }),
    ).toBeInTheDocument();
    expect(auth.calls).toEqual(['register:ana@example.com']);
  });

  it('checks the fields before calling the API', async () => {
    const auth = renderSignedOut('/signup');
    const user = await fill('ana@', 'short');

    await user.click(screen.getByRole('button', { name: es.auth.signup.submit }));

    expect(screen.getByText(es.auth.errors.emailInvalid)).toBeInTheDocument();
    expect(screen.getByText(es.auth.errors.passwordLength)).toBeInTheDocument();
    expect(screen.getByLabelText(es.auth.email)).toHaveAttribute('aria-invalid', 'true');
    expect(auth.calls).toEqual([]);
  });

  it('explains when the email already has an account', async () => {
    renderSignedOut('/signup', new ApiError('email_taken', 409));
    const user = await fill('ana@example.com', 'correct horse battery');

    await user.click(screen.getByRole('button', { name: es.auth.signup.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(es.auth.errors.emailTaken);
  });

  it('explains that the first login needs a connection', async () => {
    renderSignedOut('/signup', new ApiError('offline'));
    const user = await fill('ana@example.com', 'correct horse battery');

    await user.click(screen.getByRole('button', { name: es.auth.signup.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(es.auth.errors.offline);
  });
});

describe('Log in', () => {
  it('gives one generic message for wrong credentials', async () => {
    renderSignedOut('/login', new ApiError('invalid_credentials', 401));
    const user = await fill('ana@example.com', 'wrong');

    await user.click(screen.getByRole('button', { name: es.auth.login.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(es.auth.errors.invalidCredentials);
  });

  it('asks to wait after too many attempts', async () => {
    renderSignedOut('/login', new ApiError('too_many_requests', 429));
    const user = await fill('ana@example.com', 'whatever');

    await user.click(screen.getByRole('button', { name: es.auth.login.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(es.auth.errors.tooMany);
  });
});

describe('Profile', () => {
  it('shows the account and logs out to the welcome screen', async () => {
    const user = userEvent.setup();
    const { auth } = renderApp('/profile');

    expect(await screen.findByText(TEST_ACCOUNT.email)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: es.profile.logOut }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.auth.welcome.title }),
    ).toBeInTheDocument();
    expect(auth.current()).toBeNull();
  });
});
