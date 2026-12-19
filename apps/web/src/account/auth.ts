import { ApiError, apiDelete, apiDownload, apiGet, apiPost } from './http';

/** The logged-in user. The device remembers it to open offline (ADR 0011). */
export interface Account {
  id: string;
  email: string;
}

export interface AuthClient {
  /** The account remembered on this device, or null before the first login. */
  current(): Account | null;
  register(email: string, password: string): Promise<Account>;
  logIn(email: string, password: string): Promise<Account>;
  logOut(): Promise<void>;
  /**
   * Checks the session with the API. Forgets the account when the session ended (401) and
   * returns false; keeps it when offline or on other errors.
   */
  verify(): Promise<boolean>;
  /** Emails a reset link when the account exists; the answer is the same either way. */
  requestPasswordReset(email: string): Promise<void>;
  /** Sets a new password from an emailed link and logs in. */
  resetPassword(token: string, password: string): Promise<Account>;
  /** Everything the server has about the account, as a JSON file (spec section 12). */
  exportData(): Promise<Blob>;
  /** Deletes the account and its answers on the server, then forgets it on the device. */
  deleteAccount(password: string): Promise<void>;
}

const STORAGE_KEY = 'fluenture.account';

function isAccount(value: unknown): value is Account {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Account).id === 'string' &&
    typeof (value as Account).email === 'string'
  );
}

export function createHttpAuthClient(storage: Storage = window.localStorage): AuthClient {
  const read = (): Account | null => {
    try {
      const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
      return isAccount(parsed) ? { id: parsed.id, email: parsed.email } : null;
    } catch {
      return null;
    }
  };
  const remember = (account: Account) => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ id: account.id, email: account.email }));
    return account;
  };
  const forget = () => {
    storage.removeItem(STORAGE_KEY);
  };

  const signInWith = async (path: string, body: unknown) => {
    const account = await apiPost<Account>(path, body);
    if (!isAccount(account)) throw new ApiError('unknown');
    return remember(account);
  };
  const signIn = (path: string, email: string, password: string) =>
    signInWith(path, { email: email.trim(), password });

  return {
    current: read,
    register: (email, password) => signIn('/api/auth/register', email, password),
    logIn: (email, password) => signIn('/api/auth/login', email, password),
    async logOut() {
      try {
        await apiPost('/api/auth/logout');
      } catch {
        // Offline: the cookie expires or is replaced on the next login; the device forgets now.
      }
      forget();
    },
    async requestPasswordReset(email) {
      await apiPost('/api/auth/password-reset', { email: email.trim() });
    },
    resetPassword: (token, password) =>
      signInWith('/api/auth/password-reset/confirm', { token, password }),
    exportData: () => apiDownload('/api/me/export'),
    async deleteAccount(password) {
      await apiDelete('/api/me', { password });
      forget();
    },
    async verify() {
      try {
        const account = await apiGet<Account>('/api/me');
        if (isAccount(account)) remember(account);
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.code === 'unauthenticated') {
          forget();
          return false;
        }
        return true;
      }
    },
  };
}

/** In-memory client for tests and previews. */
export function createMemoryAuthClient(
  initial: Account | null = null,
  options: { failWith?: ApiError } = {},
): AuthClient & { calls: string[] } {
  let account = initial;
  const calls: string[] = [];
  const signIn = (kind: string, email: string) => {
    calls.push(`${kind}:${email}`);
    if (options.failWith) return Promise.reject(options.failWith);
    account = { id: 'test-user', email: email.trim().toLowerCase() };
    return Promise.resolve(account);
  };
  return {
    calls,
    current: () => account,
    register: (email) => signIn('register', email),
    logIn: (email) => signIn('login', email),
    logOut() {
      calls.push('logout');
      account = null;
      return Promise.resolve();
    },
    verify: () => Promise.resolve(account !== null),
    requestPasswordReset(email) {
      calls.push(`reset-request:${email}`);
      return options.failWith ? Promise.reject(options.failWith) : Promise.resolve();
    },
    resetPassword(token) {
      calls.push(`reset:${token}`);
      if (options.failWith) return Promise.reject(options.failWith);
      account = { id: 'test-user', email: 'ana@example.com' };
      return Promise.resolve(account);
    },
    exportData() {
      calls.push('export');
      return Promise.resolve(new Blob(['{}'], { type: 'application/json' }));
    },
    deleteAccount(password) {
      calls.push(`delete:${password}`);
      if (options.failWith) return Promise.reject(options.failWith);
      account = null;
      return Promise.resolve();
    },
  };
}
