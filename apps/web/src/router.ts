import { createRouter, type RouterHistory } from '@tanstack/react-router';

import type { Lesson, Situation } from '@fluenture/content-schema';

import type { AuthClient } from './account/auth';
import type { Catalog } from './content/catalog';
import type { EventStore } from './storage/eventStore';
import type { SyncClient } from './sync/syncer';
import { routeTree } from './routeTree.gen';

/** Passed to every route. Tests provide their own catalog instead of the real content. */
export interface RouterContext {
  catalog: Catalog;
  lessons: ReadonlyMap<string, Lesson>;
  situations: ReadonlyMap<string, Situation>;
  /** Where answer events are saved (IndexedDB in the app, in memory in tests). */
  events: EventStore;
  /** The account on this device and the API calls to change it. */
  auth: AuthClient;
  /** Sync state of the answer log with the account. */
  sync: SyncClient;
}

export function createAppRouter(context: RouterContext, history?: RouterHistory) {
  return createRouter({
    routeTree,
    context,
    scrollRestoration: true,
    ...(history ? { history } : {}),
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
