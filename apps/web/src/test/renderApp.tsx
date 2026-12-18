import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render } from '@testing-library/react';

import type { Lesson } from '@fluenture/content-schema';

import type { Catalog } from '../content/catalog';
import { createAppRouter } from '../router';
import { ThemeProvider } from '../theme/ThemeProvider';
import { testCatalog, testLessons } from './catalogFixture';

/** Renders the whole app at a path, with in-memory history and a test catalog. */
export function renderApp(
  path = '/',
  catalog: Catalog = testCatalog,
  lessons: ReadonlyMap<string, Lesson> = testLessons,
) {
  const router = createAppRouter(
    { catalog, lessons },
    createMemoryHistory({ initialEntries: [path] }),
  );
  const result = render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
  return { router, ...result };
}
