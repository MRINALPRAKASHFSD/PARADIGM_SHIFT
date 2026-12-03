# PARADIGM SHIFT, Phase 2 Transition Plan (Architecture & Database Foundation)

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_12_PHASE_02_TRANSITION_PLAN` |
| **Status** | Proposed Transition Plan, Do NOT begin until Phase 1 & `08_DEPENDENCY_APPROVAL_REQUEST.md` are approved |

---

## 1. Component Disposition Going Into Phase 2
- **Temporarily Retained (Reference & Fallback)**: Hardened `backend/utils/{validation,securityPolicy,startupConfig}.js`, `frontend-employee/` working HR UX flows, `frontend-admin/` component inventory.
- **Contained / Disabled in Phase 1 (To Be Replaced Cleanly)**: `/auth/google` (replace with verified OIDC), `/auth/register` & `/auth/setup-company` (replace with org provisioning + signed invites), `POST /employees` (invite onboarding), `POST/PUT /payslips` (Phase 14 payroll engine), `POST /documents` (Phase 6/11 S3/R2).
- **To Be Retired in Phase 2**: Legacy root `src/`, root `public/`, `dev-runner.js`, `test-workspace.js`, `backend/scratch.js`, 12+ dead frontend components, and `.github/workflows/apisec-inc/ethicalcheck-action`.

---

## 2. Target Phase 2 Monorepo & Modular Monolith Structure
```text
PARADIGM_SHIFT/
├── apps/
│   ├── api/          # NestJS (TypeScript) Modular Monolith + OpenAPI + Socket.IO Gateway
│   ├── worker/       # BullMQ deterministic background worker
│   └── web/          # Unified React 19 + TypeScript + Vite Enterprise Shell
├── packages/
│   ├── ui/           # @paradigm/ui (Tailwind v4, WCAG 2.2 AA, Zero AI Slop)
│   ├── contracts/    # Shared Zod schemas, DTOs, and OpenAPI types
│   └── config/       # Shared ESLint, TSConfig, and Vitest presets
├── docker-compose.yml # PostgreSQL 16 + Redis 7 + MinIO (S3-compatible)
└── pnpm-workspace.yaml & turbo.json
```

### NestJS Initial Module Boundaries
`AuthModule` · `TenancyModule` · `WorkspaceEngineModule` · `RbacModule` · `AuditModule` · `HrmsModule` · `FinanceModule` · `StorageModule` · `HealthModule`.

### Synthetic Demo Data Strategy
Because the owner confirmed existing MongoDB records are **synthetic demo data only**, Phase 2 should build a **deterministic, idempotent Prisma seed script** (`prisma/seed.ts`, gated strictly to non-production) rather than complex MongoDB-to-PostgreSQL ETL reconciliation.

### Prerequisites Required Before Starting Phase 2
1. Owner approval of Phase 1 containment results.
2. Owner approval of `08_DEPENDENCY_APPROVAL_REQUEST.md` (`pnpm`, `turbo`, `typescript`, `nestjs`, `prisma`, `vitest`, `supertest`, `playwright`).
3. Owner confirmation of `DEC-001`-`DEC-014` (`docs/audit/phase-00/28_OPEN_QUESTIONS_AND_DECISIONS.md`).
