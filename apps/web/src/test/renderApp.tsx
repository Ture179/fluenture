import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render } from '@testing-library/react';

import type { Lesson, Situation } from '@fluenture/content-schema';

import { createMemoryAuthClient, type AuthClient } from '../account/auth';
import type { Catalog } from '../content/catalog';
import { createAppRouter } from '../router';
import { createMemoryEventStore, type EventStore } from '../storage/eventStore';
import { createIdleSyncClient, type SyncClient } from '../sync/syncer';
import { ThemeProvider } from '../theme/ThemeProvider';
import { testCatalog, testLessons, testSituations } from './catalogFixture';

export const TEST_ACCOUNT = { id: 'test-user', email: 'ana@example.com' };

/** Renders the whole app at a path, with in-memory history and a test catalog. */
export function renderApp(
  path = '/',
  catalog: Catalog = testCatalog,
  lessons: ReadonlyMap<string, Lesson> = testLessons,
  situations: ReadonlyMap<string, Situation> = testSituations,
  events: EventStore = createMemoryEventStore(),
  // Screens are tested signed in unless a test passes its own client.
  auth: AuthClient = createMemoryAuthClient(TEST_ACCOUNT),
  sync: SyncClient = createIdleSyncClient(),
) {
  const router = createAppRouter(
    { catalog, lessons, situations, events, auth, sync },
    createMemoryHistory({ initialEntries: [path] }),
  );
  const result = render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
  return { router, events, auth, ...result };
}
