# Phase 2D-2G, Monorepo, Turborepo, TypeScript, and ESLint Architecture

## 1. Workspace Topology
`pnpm-workspace.yaml` scopes the enterprise monorepo to `apps/*` and `packages/*` while isolating legacy MERN folders (`backend/`, `frontend-admin/`, `frontend-employee/`).
- `apps/api` (`@paradigm-shift/api`): NestJS 12.6.3 modular monolith
- `apps/web` (`@paradigm-shift/web`): React 19.3.1 + Vite 8.4.1 unified frontend
- `packages/tooling` (`@paradigm-shift/tooling`): Self-contained TypeScript (`tsconfig.{node,nestjs,react}.json`) and ESLint 10 flat configs (`eslint/{base,node,react}.mjs`)
- `packages/validation` (`@paradigm-shift/validation`): Zod 4.6.7 helpers & `SchemaValidationError`
- `packages/contracts` (`@paradigm-shift/contracts`): Shared API DTOs & response/error schemas
- `packages/config` (`@paradigm-shift/config`): Fail-closed API & web runtime config validation
- `packages/database` (`@paradigm-shift/database`): Prisma 7.10.1 client, PG pool adapter, and migrations
- `packages/ui` (`@paradigm-shift/ui`): Accessible enterprise UI primitives (`StatusBadge`, `SurfaceCard`, `KeyValueRow`, `ActionButton`)

## 2. Turborepo Task Pipeline (`turbo.json`)
- `build`: `dependsOn: ["^build"]`, `outputs: ["dist/**"]`
- `lint`, `typecheck`, `test`: `dependsOn: ["^build"]`
- `dev`: `cache: false`, `persistent: true`
- Root `pnpm check` runs `turbo run lint typecheck test build` across all 8 active workspace targets (28 tasks).
