# @fluenture/web

React + TypeScript + Vite PWA. See the root `CLAUDE.md` for commands and ADR 0004 for the design decisions.

## Structure

```
src/
  styles/theme.css     Design tokens (light and dark) and Tailwind setup
  theme/               Light/dark mode: pure logic (theme.ts), hook and provider
  components/          Base components: Button, AreaTile, AreaHeader, Icon, Mascot, AppShell, ThemeSettings
  content/             Catalog (language > area > section > lesson) built from content/ at build time
  routes/              File-based routes (TanStack Router)
  practice/            Practice and Situation screens: exercise player, feedback, summary
  storage/             Local answer event log in IndexedDB (ADR 0009)
  routeTree.gen.ts     Generated from routes/ by the router plugin. Do not edit; it is committed
                       so the type check works before the first build.
  locales/es.json      UI strings
```

## Notes

- **Design tokens** live in `src/styles/theme.css`. Components use semantic classes (`bg-surface`, `text-muted`, `bg-primary`) that switch with the `.dark` class, so they rarely need `dark:` variants. Area colors are `area-<area>`.
- **Theme:** follows the system by default; a manual choice (Perfil > Tema) is saved in `localStorage`. An inline script in `index.html` applies it before the first paint to avoid a flash.
- **Content:** `src/content/loadContent.ts` bundles every file under `content/` with `import.meta.glob`, so browsing works offline. Files are validated in CI, so they are not parsed again at runtime and Zod stays out of the bundle. The catalog and the full lessons reach routes through the router context, which lets tests pass their own content.
- **Routing:** links are type-checked. `src/routes.typecheck.tsx` makes the type check fail if a link to an unknown route ever compiles.
- **UI strings** come from `src/locales/es.json` through `react-i18next`, with typed keys.
- **PWA:** `vite-plugin-pwa` precaches the app shell and the self-hosted Nunito font, so the app and its text work offline. `pnpm check:pwa` verifies the build output.
- **TypeScript 6.0:** held below 7.x until `typescript-eslint` supports it (ADR 0002).
