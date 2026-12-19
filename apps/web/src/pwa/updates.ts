/**
 * New app versions (ADR 0004, spec section 12). The service worker is registered in
 * main.tsx; when a new version is waiting, it is announced here and only applied when the
 * learner asks, so a lesson in progress is never reloaded under them.
 */

type Listener = () => void;

let apply: (() => Promise<void>) | undefined;
const listeners = new Set<Listener>();

export function announceUpdate(applyUpdate: () => Promise<void>): void {
  apply = applyUpdate;
  for (const listener of listeners) listener();
}

export function subscribeToUpdates(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateIsReady(): boolean {
  return apply !== undefined;
}

export async function applyUpdate(): Promise<void> {
  await apply?.();
}

/** Screens where a reload would lose work: practice, Situation and review sessions. */
export function isSessionPath(pathname: string): boolean {
  return /\/(practice|situation)\/?$/.test(pathname) || pathname.startsWith('/review-session');
}

/** Only for tests. */
export function resetUpdatesForTests(): void {
  apply = undefined;
  for (const listener of listeners) listener();
}
