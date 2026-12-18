# 0002. Monorepo and technology stack

- Status: Accepted
- Date: 2026-12-18

## Context

The product spec (section 13) proposes a direction: a React + TypeScript PWA, a Spring Boot + PostgreSQL backend, and content as JSON validated by a schema. Before scaffolding, we need to fix the repository layout, package manager, Java version and backend build tool.

Constraints:

- One developer, so tooling must be low-maintenance and well documented.
- The frontend and the content validator must share the exact same content types.
- The web app must work offline (spec section 12).

## Decision

### Repository layout: single monorepo

```
apps/web                  React + TypeScript + Vite PWA
apps/api                  Spring Boot + PostgreSQL backend
packages/content-schema   Zod schema and types for lessons and exercises
content                   Lessons and exercises as JSON
docs                      Product spec, ADRs
.github                   Workflows, templates, Dependabot
```

### JavaScript / TypeScript

- **Node.js 24 (LTS)**, pinned in `.nvmrc`.
- **pnpm workspaces** as package manager, activated through Corepack and pinned with the `packageManager` field in the root `package.json`.
- **React + TypeScript (strict) + Vite**, with `vite-plugin-pwa` for the service worker and manifest.
- **Zod** for the content schema, in `packages/content-schema`, consumed by both `apps/web` and the content validator.

### Backend

- **Java 21 (LTS)**, enforced with a Gradle toolchain so the local JDK version does not matter.
- **Spring Boot**, **PostgreSQL**, **Flyway** for migrations.
- **Gradle with Kotlin DSL** as build tool, with the Gradle wrapper committed.

## Alternatives considered

- **npm workspaces**: already installed, but slower installs and a looser dependency model (phantom dependencies). pnpm's strict `node_modules` catches missing dependencies earlier.
- **Separate repositories for web and api**: cleaner boundaries, but sharing the content schema and keeping CI consistent becomes harder for a single developer.
- **Java 25 (LTS)**: newer, but 21 has broader support across libraries and tooling today. Upgrading later is a small change.
- **Maven**: simpler and very common, but Gradle has first-class toolchain support, faster incremental builds and better fit with Spotless and Testcontainers setups in Kotlin DSL.
- **Content schema inside `apps/web`**: fewer packages, but the CI validator would depend on the web app.

## Consequences

- Contributors need Corepack enabled (`corepack enable`) to get the pinned pnpm version.
- CI needs both a Node and a JDK setup, split by path filters so each workflow only runs when its area changes.
- `packages/` is added to the repository structure in `CLAUDE.md`.
