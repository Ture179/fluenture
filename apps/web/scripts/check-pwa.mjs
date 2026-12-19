// Verifies that the production build is an installable PWA:
// a valid web manifest with the required icons and a generated service worker.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(import.meta.dirname, '..', 'dist');
const errors = [];

const manifestPath = join(dist, 'manifest.webmanifest');
if (!existsSync(manifestPath)) {
  errors.push('dist/manifest.webmanifest is missing');
} else {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  for (const field of ['name', 'short_name', 'start_url', 'display', 'lang']) {
    if (!manifest[field]) errors.push(`manifest is missing "${field}"`);
  }
  const sizes = new Set((manifest.icons ?? []).map((icon) => icon.sizes));
  for (const size of ['192x192', '512x512']) {
    if (!sizes.has(size)) errors.push(`manifest has no ${size} icon`);
  }
  for (const icon of manifest.icons ?? []) {
    if (!existsSync(join(dist, icon.src))) errors.push(`icon file ${icon.src} is missing`);
  }
}

const swPath = join(dist, 'sw.js');
if (!existsSync(swPath)) {
  errors.push('dist/sw.js (service worker) is missing');
} else if (!/\.woff2/.test(readFileSync(swPath, 'utf8'))) {
  // Fonts are self-hosted (ADR 0004) and must be precached so text renders offline.
  errors.push('the service worker does not precache any .woff2 font');
}

if (existsSync(swPath)) {
  // Workbox refuses to install when one URL is listed twice with different revisions,
  // which silently breaks offline use.
  const urls = [...readFileSync(swPath, 'utf8').matchAll(/\{url:"([^"]+)",revision:/g)].map(
    (match) => match[1],
  );
  const duplicates = urls.filter((url, index) => urls.indexOf(url) !== index);
  if (duplicates.length > 0) {
    errors.push(
      `the service worker precaches some URLs twice: ${[...new Set(duplicates)].join(', ')}`,
    );
  }
}

const html = existsSync(join(dist, 'index.html'))
  ? readFileSync(join(dist, 'index.html'), 'utf8')
  : '';
if (!html.includes('manifest.webmanifest')) errors.push('index.html does not link the manifest');
// The service worker is registered from the app bundle (src/main.tsx, registerType "prompt").
const assets = join(dist, 'assets');
const registers = existsSync(assets)
  ? readdirSync(assets)
      .filter((file) => file.endsWith('.js'))
      .some((file) => readFileSync(join(assets, file), 'utf8').includes('serviceWorker.register'))
  : false;
if (!registers) errors.push('no script registers the service worker');

if (errors.length > 0) {
  console.error('PWA check failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('PWA check passed: manifest, icons, service worker and offline fonts are present.');
