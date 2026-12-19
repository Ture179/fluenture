import '@fontsource-variable/nunito';
import './styles/theme.css';
import './i18n';

import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';

import { createHttpAuthClient } from './account/auth';
import { loadContent } from './content/loadContent';
import { requestPersistentStorage } from './pwa/persistStorage';
import { announceUpdate } from './pwa/updates';
import { createAppRouter } from './router';
import { httpSyncApi } from './sync/httpSyncApi';
import { createSyncer } from './sync/syncer';
import { createIndexedDbEventStore } from './storage/eventStore';
import { ThemeProvider } from './theme/ThemeProvider';

// A new version waits until the learner taps "Actualizar" (no reload in the middle of a lesson).
const updateServiceWorker = registerSW({
  onNeedRefresh() {
    announceUpdate(() => updateServiceWorker(true));
  },
});

void requestPersistentStorage();

const auth = createHttpAuthClient();
const syncer = createSyncer({
  store: createIndexedDbEventStore(),
  api: httpSyncApi,
  auth,
  // Answers from other devices change mastery, reviews and progress: recompute the screens.
  onNewEvents: () => void router.invalidate(),
  onSignedOut: () => {
    void auth.verify().then((valid) => {
      if (!valid) void router.navigate({ to: '/login' });
    });
  },
});

const router = createAppRouter({
  ...loadContent(),
  events: syncer.trackedStore,
  auth,
  sync: syncer,
});
syncer.start();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>,
);
