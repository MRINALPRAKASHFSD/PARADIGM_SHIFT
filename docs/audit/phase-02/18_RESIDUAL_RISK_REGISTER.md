# Phase 2, Residual Risk Register

| ID | Risk | Severity | Mitigation / Phase 3 Action |
|---|---|---|---|
| `R2-01` | Corepack `pnpm` shim not on global `$PATH` in non-interactive shells if user hasn't run `corepack enable` | Low | Document `corepack enable` in runbook; CI uses `pnpm/action-setup@v4`. |
| `R2-02` | `apps/web` initial bundle chunk is `754 kB` (React + Router + Zod) | Low | Acceptable for Phase 2 diagnostic shell; introduce route-level code splitting in Phase 3. |
| `R2-03` | Legacy MERN app (`backend/`, `frontend-*`) still present on disk | Info | Isolated from `pnpm-workspace.yaml` and preserved until Phase 3+ module migration completes. |
| `R2-04` | No authentication, tenant tables, or RLS policies active yet | Planned | Intentionally deferred to Phase 3 per Phase 2 scope boundary; role foundation is in place. |
