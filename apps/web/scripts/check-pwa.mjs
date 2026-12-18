// Verifies that the production build is an installable PWA:
// a valid web manifest with the required icons and a generated service worker.
import { existsSync, readFileSync } from 'node:fs';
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

if (!existsSync(join(dist, 'sw.js'))) errors.push('dist/sw.js (service worker) is missing');

const html = existsSync(join(dist, 'index.html'))
  ? readFileSync(join(dist, 'index.html'), 'utf8')
  : '';
if (!html.includes('manifest.webmanifest')) errors.push('index.html does not link the manifest');
if (!html.includes('registerSW')) errors.push('index.html does not register the service worker');

if (errors.length > 0) {
  console.error('PWA check failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('PWA check passed: manifest, icons and service worker are present.');
