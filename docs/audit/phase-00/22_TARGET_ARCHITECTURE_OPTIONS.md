# PARADIGM SHIFT, Target Enterprise Architecture Options & ADRs

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `22_TARGET_ARCHITECTURE_OPTIONS` |
| **Verification Status** | `NOT IMPLEMENTED` (Candidate Architecture Evaluation) |

---

## 1. Strategic Comparison: Hardened MERN vs Incremental Modernization

| Criterion | Option 1: Retain & Harden Existing MERN (JS + Express + Mongo + 2 SPAs) | Option 2: Incremental Modernization to TypeScript Modular Monolith (Recommended) |
|---|---|---|
| **Maintainability & Type Safety** | Low, 3 frontend trees, 21k lines CSS, untyped JS, flat route files | **High**, End-to-end TypeScript, `pnpm` + Turborepo, shared `@paradigm/ui` & `@paradigm/contracts` |
| **Multi-Tenant & Financial Integrity** | High risk, no ACID multi-doc guarantees without replica set; string `companyName` | **High**, PostgreSQL 16 + Prisma ACID ledgers + Row-Level Security (`organization_id`) |
| **Backend Scalability & Modularity** | Flat `routes/*.js` becomes unmanageable across 45+ offices/rooms | **High**, NestJS modular monolith enforces strict module boundaries & declarative guards |
| **Operational Simplicity** | Simple only if no background jobs or real-time scaling needed | **Balanced**, Single API container + Worker container + Postgres + Redis (no K8s/microservices) |

### NestJS vs Modularized Express 5 (TypeScript)
- **NestJS (Recommended)**: Standardizes DI, module encapsulation, `Guards` (`TenantGuard`, `WorkspaceLifecycleGuard`, `PermissionGuard`), `Interceptors` (`AuditLogInterceptor`), Zod/DTO pipes, and OpenAPI generation across 15+ engineers or 20+ modules.
- **Modularized Express 5 (TS) Alternative**: Lower initial boilerplate and closer to `backend/server.js`, viable if the team strongly prefers minimal abstractions, requires disciplined manual enforcement of module boundaries, DI, and OpenAPI.

---

## 2. Architecture Decision Records (`ADR-001` - `ADR-008`)

- **`ADR-001`, Modular Monolith Over Microservices/Kubernetes**: Reject microservices, Kafka, and Kubernetes in Phases 1-20. A single well-structured Modular Monolith + separate BullMQ worker process maximizes velocity, transactional consistency, and operational simplicity while remaining cleanly extractable later.
- **`ADR-002`, `pnpm` Workspaces + Turborepo & Unified React 19 + TypeScript + Vite App**: Retire root `src/` and merge `frontend-employee` + `frontend-admin` into one unified `apps/web` shell with `@paradigm/ui` (Tailwind v4 + accessible primitives), eliminating 21k lines of duplicated CSS and enabling multi-hat founders to switch workspaces in one session.
- **`ADR-003`, NestJS (TypeScript) Modular Monolith Backend**: Adopt NestJS on Express adapter with strict domain modules (`auth`, `tenancy`, `workspaces`, `rbac`, `audit`, `hrms`, `finance`, `rnd`, `docs`, `files`) and Zod/DTO validation.
- **`ADR-004`, PostgreSQL 16 + Prisma Primary Transactional Database**: Replace MongoDB for all transactional, relational, financial, and multi-tenant data (`23_DATABASE_MODERNIZATION_STRATEGY.md`).
- **`ADR-005`, First-Party Auth + OIDC Verification & Dual-Plane RBAC/ABAC**: Short-lived JWTs (`15m`), `HttpOnly` rotating refresh cookies, Argon2id/bcrypt, direct Google/OIDC ID-token verification (`SEC-001`), and Platform vs Organization Super Admin separation.
- **`ADR-006`, Redis + BullMQ & Authenticated Socket.IO on Persistent Compute**: Move API + Socket.IO off Vercel Serverless onto Dockerized persistent containers; authenticate Socket.IO handshakes via JWT; use `@socket.io/redis-adapter` and BullMQ for payroll, exports, notifications, and malware scans.
- **`ADR-007`, Private S3-Compatible Object Storage & Malware Scanning**: Store all documents, proofs, datasets, and Data Room files in private S3/R2 buckets using presigned URLs, magic-byte validation, and ClamAV quarantine workers (`14_DOCUMENT_STORAGE_AUDIT.md`).
- **`ADR-008`, OpenAPI, Vitest + Playwright, OpenTelemetry + Pino & Docker CI/CD**: Generate OpenAPI 3.1 specs, enforce Vitest (unit/integration/tenant-isolation) + Playwright (E2E) in GitHub Actions, and ship structured Pino logs + OpenTelemetry traces.
