# PARADIGM SHIFT, Architecture Freeze & ADRs (Phase 2 Baseline)

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_12_ARCHITECTURE_FREEZE_AND_ADRS` |
| **Policy** | Strict Zero AI Slop · Modular Monolith · Dual Control Planes · Configurable Workspaces |

---

## 1. Architecture Decision Records (`ADR-15-01` - `ADR-15-10`)

| ID | Title | Decision | Status | Owner Approval |
|---|---|---|---|---|
| `ADR-15-01` | **Monorepo & Package Manager** | `pnpm` + Turborepo (`apps/web`, `apps/api`, `apps/worker`, `packages/{ui,database,contracts,validation,config,permissions}`). Legacy apps retained in place during initial Phase 2 until cutover. | **APPROVED** (direction) / **REQUIRES OWNER APPROVAL** (exact `pnpm`/`turbo` install) | Required (`14_PHASE_02_DEPENDENCY_APPROVAL_REQUEST.md`) |
| `ADR-15-02` | **Node.js & TypeScript Baseline** | Node.js `v22` LTS or `v24` (`v24.13.1` verified locally), TypeScript `5.x` strict mode (`strict: true`, `noUncheckedIndexedAccess: true`). | **PROPOSED** | Confirm Node LTS target |
| `ADR-15-03` | **Backend Modular Monolith** | NestJS (`^11`) on Express adapter, `/api/v1` URI versioning, Zod validation pipes, OpenAPI 3.1 generation. | **APPROVED** (NestJS direction) | Required for Phase 2 install |
| `ADR-15-04` | **Primary Database & Tenant Isolation** | PostgreSQL `16+` (`16.15` installed locally) + Prisma (`^6`). Immutable `organization_id` FK on every tenant table + **PostgreSQL Row-Level Security (RLS)** via transaction-scoped `SET LOCAL app.current_org_id` (and dedicated migration role bypassing RLS). | **APPROVED** (Postgres+Prisma direction) | Confirm RLS connection-pooler mode |
| `ADR-15-05` | **Conceptual Enterprise Data Model** | Separate `User` (global identity), `Organization`, `OrganizationMembership`, `LegalEntity`, `Branch`, `Department`, `Position` (multi-hat executive positions), `Role`/`Permission`/`RoleAssignment`, `Workspace`/`WorkspaceTemplate`/`WorkspaceMembership`, `ExecutiveOffice`, `Capability`/`OrganizationCapability`/`FeatureFlag`, `ResponsibilityDelegation`, `ConfigurationVersion`, `AuditEvent`. | **APPROVED** |, |
| `ADR-15-06` | **Dual Super Admin Control Planes** | **Platform Super Admin** (tenants, plans, global templates, health, zero-trust default on customer records) vs **Organization Super Admin** (offices, departments, rooms, roles, delegations, config versions, org audit). | **APPROVED** | Confirm break-glass policy (`DEC-007`) |
| `ADR-15-07` | **Workspace Lifecycle State Machine** | 6 states (`NOT_CONFIGURED`, `OPERATIONAL`, `SUSPENDED`, `READ_ONLY`, `UNDER_MAINTENANCE`, `ARCHIVED`) + **fail-closed** on unknown state. Disabling an office (e.g. `CFO Office`) preserves historical data and delegates capabilities (e.g. Payroll). | **APPROVED** |, |
| `ADR-15-08` | **Enterprise Design System (`packages/ui`)** | Accessible WCAG 2.2 AA primitives, light/dark tokens, real DB-driven dashboards, keyboard nav, zero fake metrics, zero AI slop. | **APPROVED** |, |
| `ADR-15-09` | **Identity, OIDC, Jobs & Storage** | Short-lived JWT + `HttpOnly` rotating refresh sessions, OIDC verification, Redis + BullMQ workers, private S3/R2 object storage. | **DEFERRED** (Phases 3 & 6) | Deferred |
| `ADR-15-10` | **Deployment, Observability & Backups** | Dockerized persistent containers, OpenTelemetry + Pino structured logs, Postgres PITR backups. | **DEFERRED** (Phase 19) | Deferred |
