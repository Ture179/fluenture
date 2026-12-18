# 0006. Section metadata file

- Status: Accepted
- Date: 2026-12-18

## Context

The area screen lists the sections of an area in a suggested order, with a title (spec section 3). Lessons know which section they belong to (`section` is the folder id, e.g. `for-since`), but nothing stores the section's title or its order, and repeating them in every lesson of the section would let them drift apart.

## Decision

Each section folder has a metadata file:

```
content/<language>/<area>/<section>/_section.json
```

```json
{
  "schemaVersion": 1,
  "id": "for-since",
  "language": "en",
  "area": "verb-tenses",
  "title": "For y since",
  "order": 1
}
```

- `title` is shown in the instruction language; `order` is the suggested order inside the area, starting at 1. It never locks anything.
- The leading underscore keeps the file first in the folder and tells it apart from lessons.
- The schema lives in `packages/content-schema` (`sectionSchema`) with its own `schemaVersion`.

Validator rules:

- The folder matches the file's `language`, `area` and `id`.
- Every lesson's folder has a section file, and every section has at least one lesson.
- Sections of the same language and area have different `order` values.

The list of areas moves to a plain module (`@fluenture/content-schema/areas`) so the web app can use it without bundling Zod.

## Alternatives considered

- **Section title and order inside every lesson:** no new file, but duplicated data that can disagree between lessons of the same section.
- **One index file per area listing its sections:** a single place for the order, but every new section edits a shared file, and the folder no longer describes itself.
- **Order from folder names (`01-for-since`):** no metadata needed, but the order becomes part of the id, and ids must never change.

## Consequences

- Adding a section means adding its folder with `_section.json` and at least one lesson.
- Reordering sections only touches `order` values, never ids.
