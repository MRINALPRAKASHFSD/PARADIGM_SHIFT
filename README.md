# ParadigmShift (Legacy HRMS Prototype — Phase 1 Security Containment)

> **Status Notice (Phase 1 Containment)**: PARADIGM SHIFT is an **offline legacy MERN prototype** currently undergoing controlled enterprise modernization toward a configurable **Digital Corporate Headquarters & Enterprise Operating System** (see `docs/audit/phase-00/` and `docs/audit/phase-01/`).
>
> **Do not deploy this legacy build to production or expose it to untrusted multi-tenant traffic.** Full architectural modernization (TypeScript, NestJS Modular Monolith, PostgreSQL + Prisma, unified React shell, private S3/R2 storage, and verified OIDC) is scheduled for Phases 2–20.

---

## Current Repository Reality

| Component | Actual Implementation | Notes |
|---|---|---|
| **Employee Portal** | `frontend-employee/` (React 19 + Vite + JavaScript + Zustand + CSS) | Authoritative employee frontend (`vercel.json`) |
| **Admin Console** | `frontend-admin/` (React 19 + Vite + JavaScript + Zustand + CSS) | Mounted at `/admin/` (`basename="/admin"`) |
| **Legacy Root `src/`** | `src/` (stale prototype duplicate) | Deprecated; scheduled for retirement in Phase 2 |
| **Backend API** | `backend/` (CommonJS Express 5 + Mongoose 9 + Socket.IO 4.8) | Flat route handlers + Phase 1 security policy/validation helpers |
| **Database** | MongoDB (`MONGODB_URI`) | Ephemeral `MongoMemoryServer` disabled by default; requires `ALLOW_IN_MEMORY_DB=true` in dev |

---

## Temporarily Disabled Legacy Features (Phase 1 Security Containment)

To eliminate critical security vulnerabilities (`SEC-001`–`SEC-019`) without introducing unauthorized dependencies:

- **Google OAuth (`POST /api/auth/google`)**: Temporarily disabled (`403`) pending server-side OIDC/Google ID token verification.
- **Public Self-Registration (`POST /api/auth/register`) & Self-Service Company Join (`POST /api/auth/setup-company`)**: Temporarily disabled (`403`) pending invitation-based organization onboarding.
- **Admin Employee Creation (`POST /api/employees`)**: Temporarily disabled (`501`) to eliminate shared default passwords (`Welcome@123`).
- **Legacy Payroll Mutations (`POST /api/payslips`, `PUT /api/payslips/:id`)**: Temporarily disabled (`501`); `GET /api/payslips` is strictly locked to the authenticated employee's own records.
- **Metadata-Only Document Upload (`POST /api/documents`)**: Temporarily disabled (`501`) pending private S3-compatible object storage & malware scanning.
- **Automatic Startup Seeding**: Removed from `backend/server.js`. Explicit dev seeding requires `NODE_ENV !== 'production'` and `ALLOW_SEED=true`.

---

## Configuration Requirements

No `.env` files are committed. Before running the backend locally (once dependencies are approved and installed):

- `JWT_SECRET` — **Required** (minimum 32 characters in production; server fails closed if missing).
- `JWT_EXPIRES_IN` — Optional (defaults to `1h`).
- `MONGODB_URI` — **Required** in production; defaults to `mongodb://127.0.0.1:27017/paradigm_shift` in development.
- `CORS_ORIGIN` — Comma-separated explicit origin allowlist for production.
- `ALLOW_IN_MEMORY_DB` — Set to `true` only for explicit local dev/testing without MongoDB.
- `ALLOW_SEED` — Set to `true` only when explicitly running `backend/seed.js` in non-production.

---

## Testing & Verification Limitations

- Native Node.js (`node --test`) security and policy regression tests are located under `tests/security/` and `tests/unit/`.
- Full Express HTTP integration tests, Vite production builds, and ESLint checks are **blocked** until dependency installation (`node_modules/`) is explicitly authorized by the repository owner (`docs/audit/phase-01/08_DEPENDENCY_APPROVAL_REQUEST.md`).

---

## Audit & Modernization Documentation

- **Phase 0 Comprehensive Engineering Audit**: `docs/audit/phase-00/29_MASTER_AUDIT_REPORT.md`
- **Phase 1 Security Containment & Verification**: `docs/audit/phase-01/13_PHASE_01_COMPLETION_REPORT.md`
- **Phase 2 Transition Plan**: `docs/audit/phase-01/12_PHASE_02_TRANSITION_PLAN.md`
