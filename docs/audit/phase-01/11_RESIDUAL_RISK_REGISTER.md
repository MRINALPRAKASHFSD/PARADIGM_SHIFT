# PARADIGM SHIFT, Phase 1 Residual Risk Register

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_11_RESIDUAL_RISK_REGISTER` |

---

## 1. Remaining & Deferred Risks After Phase 1 Containment

| ID | Risk | Source / Reason Deferred | Target Phase |
|---|---|---|---|
| `RR-001` | **No Express HTTP / Live MongoDB / Socket.IO Runtime Execution**: `node_modules/` is absent (Phase 1 forbids `npm install`), so middleware wiring and Mongoose queries are statically verified only. | `08_DEPENDENCY_APPROVAL_REQUEST.md` | Post-Phase 1 (`npm ci`) & Phase 2 |
| `RR-002` | **String-Based `companyName` Isolation**: Temporary `companyName` filtering is not equivalent to immutable `organization_id` FKs + PostgreSQL RLS (`Department.name` global unique index remains). | `11_MULTITENANCY_AUDIT.md` | Phase 2 & Phase 3 |
| `RR-003` | **`localStorage` JWT Storage & No Token Revocation List**: Access JWTs (now `1h` default) remain in `localStorage`; logged-out tokens remain valid until expiry (unless account is set `Inactive`). | Requires `HttpOnly` refresh cookies + session table | Phase 3 |
| `RR-004` | **In-Memory `express-rate-limit`**: Does not share state across multiple API instances. | Requires Redis store | Phase 2 / Phase 6 |
| `RR-005` | **No Database Transactions / Floating-Point Money**: Mongoose models still use `Number` without replica-set transactions. | Replaced by PostgreSQL `NUMERIC(14,2)` | Phase 2 & Phase 14 |
| `RR-006` | **Disabled Legacy Flows**: Google OAuth, public signup, company setup, employee creation, payroll mutations, and document uploads are disabled until replaced safely. | Phase 1 containment | Phases 3, 6, 11, 13, 14 |
| `RR-007` | **Root Lockfile Missing Integrity Hashes (`SEC-022`) & No Audit Logs (`SEC-024`)**: Untouched per Phase 1 no-install/no-schema-migration rules. | Phase 2 `pnpm` + Phase 6 `AuditLog` | Phase 2 & Phase 6 |
