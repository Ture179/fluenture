# @fluenture/web

React + TypeScript + Vite PWA. See the root `CLAUDE.md` for commands.

## Notes

- **UI strings** live in `src/locales/es.json` and are read through `react-i18next`. Keys are typed: an unknown key fails the type check.
- **PWA**: `vite-plugin-pwa` generates the manifest, icons (from `public/favicon.svg`) and a service worker that precaches the app shell, so the app opens offline. `pnpm check:pwa` verifies the build output.
- **TypeScript 6.0**: held below 7.x until `typescript-eslint` supports it (see ADR 0002).
