# PARADIGM SHIFT, Phase 2 Minimal Dependency Approval Request

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_14_PHASE_02_DEPENDENCY_APPROVAL_REQUEST` |
| **Status** | **Awaiting Explicit Owner Authorization** (None installed in Phase 1.5) |

---

## 1. Minimal Phase 2 Foundation Packages Only

*(Redis, BullMQ, S3 SDKs, TipTap, Playwright, OIDC libraries, and OpenTelemetry are intentionally DEFERRED to Phases 3-19.)*

| Package | Version / Range | Runtime | Class | Purpose & Deliverable | Alternatives | Security / Install Command | Essential? |
|---|---|---|---|---|---|---|---|
| `pnpm` | `^9.15` (via Corepack) | Node `>=20` | Dev | Monorepo workspace & strict lockfile integrity | npm workspaces | `corepack enable && corepack prepare pnpm@latest --activate` | **Essential** |
| `turbo` | `^2.4` | Node `>=20` | Dev | Cached monorepo task orchestration (`build`, `test`, `lint`) | Nx | `pnpm add -Dw turbo` (`pnpm-workspace.yaml`, `package.json`) | **Essential** |
| `typescript` + `tsx` + `@types/node` | `~5.7` / `^4.19` | Node `>=20` | Dev | Strict TS compilation & dev execution | Babel | `pnpm add -Dw typescript tsx @types/node` | **Essential** |
| `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/config`, `@nestjs/swagger`, `reflect-metadata`, `rxjs` | `^11.0` | Node `>=20` | Prod | Modular Monolith API bootstrap, DI, Guards, OpenAPI | Express TS + tsyringe | `pnpm --filter @paradigm/api add ...` (`apps/api/package.json`) | **Essential** |
| `prisma`, `@prisma/client`, `pg`, `@types/pg` | `^6.3` / `^8.13` | Node `>=20` | Prod + Dev | PostgreSQL 16 schema, migrations, parameterized queries | Drizzle ORM | `pnpm --filter @paradigm/database add ...` | **Essential** |
| `zod` | `^3.24` | Node/Browser | Prod | Shared request/env validation (`packages/validation`) | class-validator | `pnpm --filter @paradigm/validation add zod` | **Essential** |
| `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `react-router-dom` | `^19.2` / `^8.1` / `^7.18` | Browser | Prod + Dev | Unified `apps/web` SPA bootstrap | Next.js | `pnpm --filter @paradigm/web add ...` | **Essential** |
| `vitest`, `supertest`, `@types/supertest` | `^3.0` / `^7.0` | Node `>=20` | Dev | Unit & HTTP integration testing | Jest | `pnpm add -Dw vitest supertest @types/supertest` | **Essential** |
