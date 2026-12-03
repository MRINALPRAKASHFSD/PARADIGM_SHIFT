# PARADIGM SHIFT

> **Phase 2 Status**: The TypeScript enterprise monorepo foundation (`apps/api`, `apps/web`, `packages/*`) and PostgreSQL 16 + Prisma 7 infrastructure are now in place alongside the preserved legacy MERN prototype (`backend/`, `frontend-employee/`, `frontend-admin/`).
>
> **Do not deploy to production yet.** Identity, authentication, multi-tenant RLS policies, and business modules are scheduled for Phase 3+.

## Workspace Structure

| Surface | Stack | Purpose |
|---|---|---|
| `apps/api` | NestJS 12, TypeScript, Pino, Helmet, Swagger | Modular monolith API (`/api/v1/health/live`, `/api/v1/health/ready`, `/api/v1/system/info`) |
| `apps/web` | React 19, TypeScript, Vite 8, React Router | Unified frontend showing live API and PostgreSQL readiness |
| `packages/database` | Prisma 7, `@prisma/adapter-pg`, `pg` | PostgreSQL client, migrations, and least-privilege role setup |
| `packages/config` | Zod 4 | Fail-closed runtime environment validation |
| `packages/contracts` | Zod 4 | Shared API DTOs and error response schemas |
| `packages/validation` | Zod 4 | Shared schema validation helpers |
| `packages/ui` | React 19 | Reusable UI primitives |
| `packages/tooling` | TypeScript 5.9, ESLint 10 | Shared `tsconfig` presets and flat ESLint configs |
| `backend/`, `frontend-*` | Legacy Express 5 + Mongoose + React | Preserved Phase 1 containment build (excluded from `pnpm` workspace) |

## Quick Start

1. Install dependencies with Corepack (`pnpm@10.34.9`):
   ```bash
   pnpm install --frozen-lockfile
   ```
2. Copy `.env.example` to `.env` in `packages/database/`, `apps/api/`, and `apps/web/`.
3. Generate the Prisma client and apply migrations:
   ```bash
   pnpm db:generate
   pnpm db:migrate:deploy
   ```
4. Run lint, typecheck, unit/integration tests, and production builds:
   ```bash
   pnpm check
   ```
5. Run the legacy Phase 1 regression suite:
   ```bash
   pnpm legacy:test
   ```

## Audit and Architecture Documentation

- Phase 0 Audit: `docs/audit/phase-00/29_MASTER_AUDIT_REPORT.md`
- Phase 1 Security Containment: `docs/audit/phase-01/13_PHASE_01_COMPLETION_REPORT.md`
- Phase 1.5 Runtime Verification: `docs/audit/phase-01-5/15_PHASE_01_5_COMPLETION_REPORT.md`
- Phase 2 Enterprise Foundation: `docs/audit/phase-02/22_PHASE_02_COMPLETION_REPORT.md`
- Multi-Tenant RLS Design: `docs/architecture/TENANCY_AND_RLS_DESIGN.md`
