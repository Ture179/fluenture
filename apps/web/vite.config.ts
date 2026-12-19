/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const CONTENT_DIR = resolve(import.meta.dirname, '../../content');
const CONTENT_LOADER = resolve(import.meta.dirname, 'src/content/loadContent.ts');

/**
 * content/ lives outside the Vite root, so the dev server does not see lesson files being
 * added or removed. Watch it, re-run the loader's import.meta.glob and reload the page.
 */
function watchContent(): Plugin {
  return {
    name: 'fluenture:watch-content',
    apply: 'serve',
    configureServer(server) {
      server.watcher.add(CONTENT_DIR);
      const onChange = (file: string) => {
        if (!file.startsWith(CONTENT_DIR) || !file.endsWith('.json')) return;
        for (const module of server.moduleGraph.getModulesByFile(CONTENT_LOADER) ?? []) {
          server.moduleGraph.invalidateModule(module);
        }
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

/** The API runs on :8080 (apps/api); the app calls it on its own origin (ADR 0011). */
const API_PROXY = { '/api': 'http://localhost:8080' };

export default defineConfig({
  server: { proxy: API_PROXY },
  preview: { proxy: API_PROXY },
  plugins: [
    // Generates src/routeTree.gen.ts from src/routes. Must run before the React plugin.
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      // Component tests live next to the routes they test.
      routeFileIgnorePattern: '\\.test\\.tsx?$',
    }),
    react(),
    tailwindcss(),
    watchContent(),
    VitePWA({
      // New versions wait for the learner (src/pwa/updates.ts); registered in main.tsx.
      registerType: 'prompt',
      injectRegister: false,
      // Icons are generated at build time from the source SVG.
      pwaAssets: {
        image: 'public/favicon.svg',
        preset: 'minimal-2023',
        overrideManifestIcons: true,
      },
      manifest: {
        name: 'Fluenture',
        short_name: 'Fluenture',
        description: 'Aprendé inglés con lecciones explicadas y práctica adaptativa.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#1f6feb',
      },
      workbox: {
        // Precache the app shell so it opens without connection.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: '/index.html',
        // API calls must reach the network, never the app shell.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
