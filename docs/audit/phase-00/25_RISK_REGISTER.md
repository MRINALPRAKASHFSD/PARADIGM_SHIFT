# PARADIGM SHIFT, Enterprise Risk Register

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `25_RISK_REGISTER` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` (technical risks) / Architectural Risk Analysis |

---

## 1. Risk Register (`RISK-001` - `RISK-025`)

| ID | Category | Risk Statement | Evidence | Likelihood | Impact | Severity | Mitigation & Target Phase |
|---|---|---|---|---|---|---|---|
| `RISK-001` | Security | Unauthenticated admin account takeover via `POST /auth/google` | `SEC-001` | High | Critical | **CRITICAL** | Verify Google/OIDC ID tokens server-side (Phase 1) |
| `RISK-002` | Security | Privilege escalation to `admin` via self-registration or `hr` employee update | `SEC-002`, `SEC-005` | High | Critical | **CRITICAL** | Strip `role` from signup; enforce org-scoped role hierarchy (Phase 1) |
| `RISK-003` | Multi-Tenancy | Cross-tenant exfiltration of salaries, bank details, payslips, and PII | `SEC-003`, `004`, `005` | High | Critical | **CRITICAL** | Enforce `organization_id` in all queries + PostgreSQL RLS (Phase 1 & 3) |
| `RISK-004` | Real-Time | Unauthenticated Socket.IO room eavesdropping & chat forgery | `SEC-006` | High | Critical | **CRITICAL** | JWT handshake auth + server-derived rooms (Phase 1) |
| `RISK-005` | CORS / Network | Arbitrary `*.vercel.app` origins granted credentialed API access | `SEC-007` | High | High | **CRITICAL** | Exact origin allowlist via `CORS_ORIGIN` (Phase 1) |
| `RISK-006` | Data Loss | Silent `MongoMemoryServer` fallback in production wipes all writes on restart | `server.js:154-160` | Medium | Critical | **CRITICAL** | Fail-fast if `MONGODB_URI` / `DATABASE_URL` fails in prod (Phase 1) |
| `RISK-007` | Availability | Destructive `seed.js` `deleteMany({})` or double-connect failure on empty prod DB | `seed.js:21-37` | Medium | Critical | **HIGH** | Restrict seeding to explicit dev CLI command only (Phase 1) |
| `RISK-008` | Financial | Floating-point `Number` rounding & non-transactional payroll/leave mutations | `Payslip.js`, `leaves.js` | High | High | **HIGH** | PostgreSQL `NUMERIC(14,2)` + ACID ledger transactions (Phase 2 & 14) |
| `RISK-009` | Deployment | Serverless Vercel deployment breaks Socket.IO & Render `/api` prefix mismatch | `vercel.json`, `render.yaml` | High | High | **HIGH** | Host API + Socket.IO on persistent container compute (Phase 2 & 19) |
| `RISK-010` | Auth / Session | Deactivated employees retain access for 7 days via unrevocable JWTs | `SEC-012` | High | High | **HIGH** | Check `status === 'Active'` + 15m JWT + revocable refresh sessions (Phase 1 & 3) |
| `RISK-011` | Client Security | `localStorage` JWTs + persisted `_loaded: true` leaks User A data to User B | `SEC-013`, `dataStore.js` | High | High | **HIGH** | Clear stores on logout, stop persisting `_loaded`, move refresh to `HttpOnly` cookie (Phase 1 & 3) |
| `RISK-012` | Governance | Disabled modules only hidden in UI; backend APIs remain callable | `SEC-015` | High | High | **HIGH** | Backend `WorkspaceLifecycleGuard` & capability checks (Phase 5-6) |
| `RISK-013` | Document Sec | Metadata-only docs with no binary storage, malware scan, or ACLs | `SEC-019` | High | High | **HIGH** | Private S3/R2 presigned URLs + ClamAV scanning (Phase 6 & 11) |
| `RISK-014` | Quality / QA | Zero automated tests allow silent regressions during transformation | `19_TESTING` | High | High | **HIGH** | Mandatory Vitest + Supertest + Playwright gates from Phase 1 |
| `RISK-015` | Supply Chain | Root lockfile missing 210/372 integrity hashes; `legacy-peer-deps=true` | `SEC-022` | Medium | High | **MEDIUM** | Migrate to clean `pnpm-lock.yaml` after removing `react-query@3` (Phase 2) |
| `RISK-016` | DevEx | `dev-runner.js` serves broken root `src/` instead of `frontend-employee/` | `dev-runner.js:31-36` | High | Medium | **MEDIUM** | Retire root `src/` and unify workspace (Phase 2) |
| `RISK-017` | Migration | Orphaned `companyName: ''` records fail strict FK migration to Postgres | `seed.js`, `employees.js` | High | Medium | **MEDIUM** | Pre-migration data audit & org-assignment reconciliation (Phase 2) |
| `RISK-018` | Scope Creep | Building 45+ offices as hardcoded silos causes unmaintainable sprawl | Product vision | High | High | **HIGH** | Enforce metadata-driven Workspace Engine (`16_ENTERPRISE_WORKSPACE_FEASIBILITY.md`, Phase 5-6) |
| `RISK-019` | Architecture | Premature microservices/Kubernetes stalls solo/small-team velocity | Target eval | Medium | High | **MEDIUM** | Enforce Modular Monolith (`ADR-001`) until proven scale bottleneck |
| `RISK-020` | Compliance | Plaintext bank details & Aadhaar/PAN metadata without retention/audit logs | `SEC-024` | Medium | High | **MEDIUM** | Field-level encryption, audit log, retention policies (Phase 6 & 19) |
| `RISK-021` | Performance | Unbounded queries + 9-GET `DATA_UPDATED` broadcast storms crash DB under load | `dataStore.js`, `06_BACKEND` | Medium | Medium | **MEDIUM** | Cursor pagination, DB indexes, targeted socket events (Phase 2 & 6) |
| `RISK-022` | Accessibility | Zero ARIA semantics in `frontend-admin` blocks enterprise procurement | `05_UI_UX_AUDIT` | Medium | Medium | **MEDIUM** | WCAG 2.2 AA `@paradigm/ui` primitives + Playwright axe checks (Phase 7) |
| `RISK-023` | Policy Drift | AI-slop features or fake metrics creeping into R&D / Docs / Dashboards | `05_UI_UX_AUDIT` | Medium | Medium | **MEDIUM** | Enforce Zero AI Slop checklist in PR reviews (All phases) |
| `RISK-024` | CI/CD | `ethicalcheck.yml` gives false assurance by scanning external demo URL | `SEC-020` | Medium | Medium | **MEDIUM** | Replace with real repo SAST/SCA & OpenAPI checks (Phase 1-2) |
| `RISK-025` | Business Logic | Timezone/overnight attendance bugs & free-leave approval bugs distort payroll | `12_BUSINESS_LOGIC_AUDIT` | High | High | **HIGH** | UTC timestamps, shift rules, and ACID leave ledger (Phase 13-14) |
