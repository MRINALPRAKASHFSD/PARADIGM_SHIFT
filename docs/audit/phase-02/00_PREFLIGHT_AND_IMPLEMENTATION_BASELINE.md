# Phase 2 Preflight & Implementation Baseline

## 1. Repository & Git Baseline
- **Repository Path**: `/Users/mrinalprakash/Library/Mobile Documents/com~apple~CloudDocs/PARADIGM_SHIFT`
- **Active Branch**: `enterprise/development`
- **Base Commit**: `5d3ce68f5e7293f689ec4fc089c93518041cddd6` (`checkpoint: preserve Phase 1 containment with documented verification blockers`)
- **Working Tree State**: Clean (`## enterprise/development`)
- **Main Branch**: Preserved untouched at `807f5f269a3d75fd0882f0d40997d448ba3c9ecd`

## 2. Local Toolchain Verification
| Tool | Version / Path | Status |
|---|---|---|
| Node.js | `v24.13.1` | Active |
| npm | `11.8.0` | Active |
| Corepack | `0.34.6` (`/usr/local/bin/corepack`) | Available for `pnpm` activation |
| PostgreSQL CLI | `psql (PostgreSQL) 16.15 (Homebrew)` (`/opt/homebrew/bin/psql`) | Installed |
| PostgreSQL Daemon | `/tmp:5432 - no response` | Stopped at preflight; to be started and provisioned in Phase 2H |

## 3. Baseline Constraints & Architectural Freeze
1. **Architecture Freeze (`ADR-15-01` through `ADR-15-10`)**:
   - `pnpm` workspaces + Turborepo monorepo (`apps/*`, `packages/*`).
   - NestJS TypeScript modular monolith (`apps/api`).
   - Unified React 19 + TypeScript + Vite web application (`apps/web`).
   - PostgreSQL 16 + Prisma ORM (`packages/database`) with least-privilege runtime roles (`no SUPERUSER`, `no BYPASSRLS`) and separate migration role.
   - Strict legacy isolation: `backend/`, `frontend-admin/`, `frontend-employee/`, `src/`, `tests/`, and `docs/audit/phase-{00,01,01-5}/` remain preserved and excluded from the `pnpm` workspace.
2. **Phase 2 Scope Boundaries**:
   - No Phase 3+ features (no enterprise auth/login/JWT refresh/SSO, no organization onboarding/membership, no executive offices, no HRMS/payroll/CRM, no Redis/BullMQ/S3, no AI/LLM packages).
   - No production deployment, no Git push, and no merge to `main`.
