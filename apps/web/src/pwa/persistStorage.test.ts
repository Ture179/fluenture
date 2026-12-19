import { describe, expect, it, vi } from 'vitest';

import { requestPersistentStorage } from './persistStorage';

describe('requestPersistentStorage', () => {
  it('does not ask again when storage is already persistent', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    const storage = { persisted: () => Promise.resolve(true), persist };
    expect(await requestPersistentStorage(storage)).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('asks once and returns the browser decision', async () => {
    const storage = {
      persisted: () => Promise.resolve(false),
      persist: () => Promise.resolve(false),
    };
    expect(await requestPersistentStorage(storage)).toBe(false);
  });

  it('is a no-op when the API is missing or fails', async () => {
    expect(await requestPersistentStorage(undefined)).toBe(false);
    const failing = {
      persisted: () => Promise.reject(new Error('x')),
      persist: () => Promise.resolve(true),
    };
    expect(await requestPersistentStorage(failing)).toBe(false);
  });
});
