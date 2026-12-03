# PARADIGM SHIFT, Phase 2 Implementation Specification

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_13_PHASE_02_SPECIFICATION` |
| **Status** | Proposed Scope, Do NOT begin without Owner Approval |

---

## 1. Phase 2 Scope (15 Deliverables)
1. **Enterprise Monorepo Foundation**: `pnpm-workspace.yaml` + `turbo.json` (`apps/{web,api,worker}`, `packages/{ui,database,contracts,validation,config,permissions}`).
2. **Shared TypeScript Configuration**: Strict `tsconfig.base.json`.
3. **Reproducible Dependency Management**: Clean `pnpm-lock.yaml` with full integrity hashes.
4. **Unified Web Application Bootstrap (`apps/web`)**: React 19 + TypeScript + Vite shell with routing and `@paradigm/ui`.
5. **NestJS Backend Bootstrap (`apps/api`)**: Modular Monolith (`AppModule`, `HealthModule`, `ConfigModule`) with `/api/v1` and OpenAPI.
6. **Shared API Contracts (`packages/contracts`, `packages/validation`)**: Zod schemas & typed DTOs.
7. **PostgreSQL Development Configuration**: Local Docker/Homebrew Postgres 16 config.
8. **Prisma Initialization (`packages/database`)**: Initial `schema.prisma` + connection pooling config.
9. **Database Migration Conventions**: `prisma migrate dev` / `deploy` workflow.
10. **Basic Health & Readiness Endpoints**: `/api/v1/health/live` & `/api/v1/health/ready` (`503` on DB down).
11. **Structured Configuration Validation**: Fail-closed Zod env validation at boot.
12. **Automated Unit & Integration Test Foundation**: `vitest` + `supertest` running against isolated test Postgres.
13. **Local Development Startup Workflow**: Single `pnpm dev` Turborepo command.
14. **Repository CI Verification**: GitHub Actions running `lint`, `typecheck`, `vitest`, and `build`.
15. **Legacy Coexistence Strategy**: Keep `backend/`, `frontend-employee/`, `frontend-admin/` intact in current dirs until Phase 3/7 parity cutover.

---

## 2. Explicit Exclusions (Not in Phase 2)
No complete enterprise auth/OIDC, no full multi-tenancy RLS rollout (Phase 3), no Super Admin UI (Phase 4), no executive offices, no HRMS/Payroll, no R&D Room, no Documentation Room, no CRM/Procurement, and no production deployment.

---

## 3. Acceptance Criteria
- `pnpm install --frozen-lockfile` succeeds with zero `legacy-peer-deps`.
- `pnpm build`, `pnpm typecheck`, `pnpm lint`, and `pnpm test` pass in CI against an isolated PostgreSQL 16 container.
- `apps/api` `/health/ready` returns `200` when Postgres is up and `503` when down.
