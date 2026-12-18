import { createRouter, type RouterHistory } from '@tanstack/react-router';

import type { Lesson, Situation } from '@fluenture/content-schema';

import type { Catalog } from './content/catalog';
import type { EventStore } from './storage/eventStore';
import { routeTree } from './routeTree.gen';

/** Passed to every route. Tests provide their own catalog instead of the real content. */
export interface RouterContext {
  catalog: Catalog;
  lessons: ReadonlyMap<string, Lesson>;
  situations: ReadonlyMap<string, Situation>;
  /** Where answer events are saved (IndexedDB in the app, in memory in tests). */
  events: EventStore;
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
