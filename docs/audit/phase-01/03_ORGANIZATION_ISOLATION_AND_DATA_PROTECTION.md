# PARADIGM SHIFT, Phase 1 Temporary Organization Isolation & Data Protection

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_03_ORGANIZATION_ISOLATION_AND_DATA_PROTECTION` |
| **Disclaimer** | **Temporary legacy `companyName` containment ONLY, NOT equivalent to enterprise multi-tenancy (`organization_id` + PostgreSQL RLS).** |

---

## 1. Temporary Organization Isolation Matrix

Every organization-scoped route now enforces `requireCompanyContext` (`backend/middleware/auth.js`), which derives `req.companyName` strictly from `req.user.companyName` on the server and rejects empty/missing organization contexts with `403`.

| Route Module | Isolation Guarantee in Phase 1 | Remaining Limitation |
|---|---|---|
| `employees.js` | All queries/updates/deactivations filter `companyName: req.companyName`; `employee` role receives safe directory projection only | `companyName` is still a mutable string on `User` |
| `payslips.js` | `buildPayslipQueryFilter` locks `companyName: req.companyName` and forces `employee: req.user._id` for employees; `POST`/`PUT` disabled (`501`) | Legacy `Payslip` schema lacks `(employee, month)` unique index |
| `leaves.js` | All `GET`, `POST`, `approve`, `reject`, `DELETE` operations filter `companyName: req.companyName`; self-approval blocked | Non-transactional balance deduction until Phase 2 Postgres |
| `expenses.js` | All operations filter `companyName: req.companyName`; self-approval blocked; only `pending` claims deletable | No receipt binary storage until Phase 6/14 |
| `documents.js` | `GET`, `verify`, `reject`, `DELETE` filter `companyName: req.companyName`; `POST` disabled (`501`) | Metadata-only legacy records |
| `attendance.js` | All operations filter `companyName: req.companyName`; `POST` verifies target employee belongs to `req.companyName` | Server-local midnight `Date` matching |
| `departments.js` | `GET`, `POST`, `PUT`, `DELETE` filter `companyName: req.companyName` | `Department.js:4` global unique `name` index remains in Mongoose schema |
| `announcements.js` | `GET`, `POST`, `PUT`, `DELETE` filter `companyName: req.companyName` | None for single-string org |
| `tasks.js` | All operations filter `companyName: req.companyName`; `assignee` validated against `req.companyName` | None for single-string org |
| `meetings.js` | All operations filter `companyName: req.companyName`; `participants` validated against `req.companyName` | None for single-string org |
| `settings.js` | `GET`, `PUT` filter `companyName: req.companyName`; `requireFeature` enforces flags on backend | No config revision history or audit log |
| `dashboard.js` | `GET /stats` filters `companyName: req.companyName` (admin/hr only) | Unassigned seeded users blocked (`403`) |
| `workspace.js` | Notes scoped to `userId: req.user._id`; Messages scoped to `req.companyName` | `WorkspaceNote` model has no `companyName` field |

---

## 2. Why This Is Not Enterprise Multi-Tenancy
1. `companyName` is a case-sensitive string rather than an immutable UUID `organization_id` foreign key.
2. Users cannot belong to multiple organizations (`User.email` is globally unique with a single `companyName`).
3. No PostgreSQL Row-Level Security (RLS) defense-in-depth exists in MongoDB.
These limitations will be resolved in **Phase 2 & Phase 3** (`23_DATABASE_MODERNIZATION_STRATEGY.md`).
