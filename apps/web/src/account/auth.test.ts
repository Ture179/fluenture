import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createHttpAuthClient } from './auth';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  document.cookie = 'XSRF-TOKEN=csrf-123';
});

afterEach(() => {
  fetchMock.mockReset();
  document.cookie = 'XSRF-TOKEN=; max-age=0';
});

describe('createHttpAuthClient', () => {
  it('registers, sends the CSRF token and remembers the account on the device', async () => {
    fetchMock.mockResolvedValue(json(201, { id: 'u1', email: 'ana@example.com' }));
    const auth = createHttpAuthClient(window.localStorage);

    await auth.register(' ana@example.com ', 'correct horse battery');

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/register');
    expect(new Headers(init?.headers).get('X-XSRF-TOKEN')).toBe('csrf-123');
    expect(JSON.parse(init?.body as string)).toEqual({
      email: 'ana@example.com',
      password: 'correct horse battery',
    });
    expect(createHttpAuthClient(window.localStorage).current()).toEqual({
      id: 'u1',
      email: 'ana@example.com',
    });
  });

  it('turns API errors into codes and does not remember anything', async () => {
    fetchMock.mockResolvedValue(json(401, { error: 'invalid_credentials' }));
    const auth = createHttpAuthClient(window.localStorage);

    await expect(auth.logIn('ana@example.com', 'wrong')).rejects.toMatchObject({
      code: 'invalid_credentials',
      status: 401,
    });
    expect(auth.current()).toBeNull();
  });

  it('reports a network failure as offline', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(
      createHttpAuthClient(window.localStorage).logIn('a@b.co', 'x'),
    ).rejects.toMatchObject({ code: 'offline' });
  });

  it('forgets the account when the session ended, but not when offline', async () => {
    window.localStorage.setItem('fluenture.account', JSON.stringify({ id: 'u1', email: 'a@b.co' }));
    const auth = createHttpAuthClient(window.localStorage);

    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    expect(await auth.verify()).toBe(true);
    expect(auth.current()).not.toBeNull();

    fetchMock.mockResolvedValueOnce(json(401, { error: 'unauthenticated' }));
    expect(await auth.verify()).toBe(false);
    expect(auth.current()).toBeNull();
  });

  it('logs out on the device even without connection', async () => {
    window.localStorage.setItem('fluenture.account', JSON.stringify({ id: 'u1', email: 'a@b.co' }));
    fetchMock.mockRejectedValue(new TypeError('offline'));
    const auth = createHttpAuthClient(window.localStorage);

    await auth.logOut();

    expect(auth.current()).toBeNull();
  });
});
