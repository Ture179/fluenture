# @fluenture/content-schema

Zod schema, TypeScript types and validator for lesson content under `content/`. Used by the web app (types) and by CI (validator). The format and its rules are described in [ADR 0003](../../docs/adr/0003-content-format.md) and, for the lesson intro, [ADR 0005](../../docs/adr/0005-lesson-intro-format.md).

```
pnpm content:validate                               # from the repo root
pnpm --filter @fluenture/content-schema test        # validator unit tests
```

The CLI runs TypeScript directly with Node's type stripping, so the source uses only erasable syntax (no enums or namespaces).
