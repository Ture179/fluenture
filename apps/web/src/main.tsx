import '@fontsource-variable/nunito';
import './styles/theme.css';
import './i18n';

import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { loadCatalog } from './content/loadCatalog';
import { createAppRouter } from './router';
import { ThemeProvider } from './theme/ThemeProvider';

const router = createAppRouter({ catalog: loadCatalog() });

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
