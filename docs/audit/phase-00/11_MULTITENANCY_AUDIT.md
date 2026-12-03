# PARADIGM SHIFT, Multi-Tenancy and Organizational Isolation Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `11_MULTITENANCY_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Verdict** | **Prototype Multi-Tenancy, Severely Broken Isolation (`SEC-002`, `SEC-003`, `SEC-005`, `SEC-006`, `SEC-008`)** |

---

## 1. Structural Multi-Tenancy Failures

1. **No `Organization` Entity or Immutable `organizationId`**: Tenants are identified solely by a mutable, free-text string `companyName` (`User.js:18`). Two companies differing only by case/whitespace (`"Acme"` vs `"acme"`) split into separate tenants, and renaming a company breaks all foreign references.
2. **No Verified Organization Membership**: Users cannot belong to multiple organizations (`User.email` is globally unique, `User.js:6`, with a single `companyName` string). `POST /api/auth/setup-company` (`auth.js:108-128`) ignores `joinCode` (`CompanySetupModal.jsx:11,26`), allowing any user to join any existing company by typing its name (`SEC-008`). `POST /api/auth/register` (`auth.js:31-33`) lets anonymous users self-assign `role: 'admin'` and any `companyName` (`SEC-002`).
3. **Conflicting `companyName` Defaults**:
   - `User.js:18` defaults `companyName` to `''`.
   - `POST /api/employees` (`employees.js:46-59`) omits `companyName`, creating orphaned employees with `companyName: ''`.
   - `seed.js:58-70` seeds all 12 users with `companyName: ''`.
   - 9 models (`Announcement`, `Attendance`, `Department`, `Document`, `Expense`, `Leave`, `Notification`, `Payslip`, `Task`) default `companyName` to `'Paradigm Shift Inc.'`.
   - 3 models (`Meeting`, `Message`, `CompanySettings`) mark `companyName: { required: true }`.
   - `WorkspaceNote.js` has **no `companyName` field**.
4. **Global Uniqueness Collisions**: `Department.js:4` enforces `{ name: { unique: true } }` globally, preventing two companies from both having an `"Engineering"` department. `User.js:9` enforces global `employeeId` uniqueness (`EMP001`).
5. **No Platform vs Org Super Admin Separation**: `User.role` only supports `'employee' | 'admin' | 'hr'` (`User.js:8`).

---

## 2. Tenant-Isolation Coverage Matrix (All 14 Models & 64 Endpoints)

| Domain / Route File | Model `companyName` | Read Tenant Isolation | Write / Mutate Tenant Isolation | Verdict & Defect |
|---|---|---|---|---|
| **Auth** (`auth.js`) | `User` (`''`) | N/A | **Broken** (`register` accepts `companyName`+`role`; `setup-company` unverified join) | `SEC-002`, `SEC-008` |
| **Employees** (`employees.js`) | `User` (`''`) | **NONE** (`GET /`, `GET /:id` return all orgs) | **NONE** (`POST` omits `companyName`; `PUT`/`DELETE` have no `companyName` filter) | `SEC-003`, `SEC-005` |
| **Payslips** (`payslips.js`) | `Payslip` (`'Paradigm Shift Inc.'`) | **Broken** (`?employee=` overrides self-filter; admin sees all orgs) | **NONE** (`POST`/`PUT` lack `companyName` filter) | `SEC-004`, `SEC-005` |
| **Leaves** (`leaves.js`) | `Leave` (`'Paradigm Shift Inc.'`) | Employee self-only; **Admin/HR sees all orgs** | `POST` omits `req.user.companyName`; `approve`/`reject` lack `companyName` filter | `SEC-005` |
| **Expenses** (`expenses.js`) | `Expense` (`'Paradigm Shift Inc.'`) | Employee self-only; **Admin/HR sees all orgs** | `POST` omits `req.user.companyName`; `approve`/`reject` lack `companyName` filter | `SEC-005` |
| **Documents** (`documents.js`) | `Document` (`'Paradigm Shift Inc.'`) | Employee self-only; **Admin/HR sees all orgs** | `POST` omits `req.user.companyName`; `verify`/`reject` lack `companyName` filter | `SEC-005` |
| **Attendance** (`attendance.js`) | `Attendance` (`'Paradigm Shift Inc.'`) | Employee self-only; **Admin/HR sees all orgs** | `POST /`, `PUT /:id` lack `companyName` filter | `SEC-005` |
| **Departments** (`departments.js`) | `Department` (`'Paradigm Shift Inc.'`) | **NONE** (`GET /` returns all orgs' budgets) | **NONE** (`POST`/`PUT`/`DELETE` lack `companyName`; global unique `name`) | `SEC-005` |
| **Announcements** (`announcements.js`) | `Announcement` (`'Paradigm Shift Inc.'`) | `GET /` filters `companyName` | `POST` sets `companyName`; **`PUT`/`DELETE` lack `companyName` filter** | `SEC-005` |
| **Tasks** (`tasks.js`) | `Task` (`'Paradigm Shift Inc.'`) | `GET /` filters `companyName` | `POST`/`PUT`/`DELETE` filter `companyName` (`PUT` allows overwriting `companyName`!) | `PARTIALLY IMPLEMENTED` |
| **Meetings** (`meetings.js`) | `Meeting` (`required`) | `GET /` filters `companyName` | `PUT`/`DELETE` filter `companyName` (but `POST` doesn't validate `participants` org) | `PARTIALLY IMPLEMENTED` |
| **Settings** (`settings.js`) | `CompanySettings` (`required, unique`) | `GET /` filters `companyName` | `PUT /` filters `companyName` | `VERIFIED, STATIC SOURCE` |
| **Dashboard** (`dashboard.js`) | Aggregates 6 models | Filters `companyName` | Read-only (missing `authorize('admin','hr')`) | `SEC-010` |
| **Notifications** (`notifications.js`) | `Notification` | `user: req.user._id` | **`PUT /:id/read` lacks `user` filter** | `SEC-010` |
| **Workspace** (`workspace.js`) | `WorkspaceNote` (none), `Message` (`req`) | Notes by `userId`; Messages by `companyName` | Socket `chatMessage` trusts client `companyName` (`SEC-006`) | `SEC-006` |

---

## 3. Target Enterprise Multi-Tenancy Requirements
1. Introduce immutable `Organization` (`id` UUID, `slug`, `name`, `status`, `plan`).
2. Decouple `User` from `Organization` via `OrganizationMembership` (`user_id`, `organization_id`, `status`, `joined_at`), enabling founders to hold accounts across multiple companies (`DEC-012`).
3. Derive `organization_id` exclusively from verified token/membership context (`X-Organization-Id` validated against active `OrganizationMembership`), **never** from `req.body` or `req.query`.
4. Enforce `organization_id` at both ORM/repository middleware and **PostgreSQL Row-Level Security (RLS)** (`23_DATABASE_MODERNIZATION_STRATEGY.md`).
5. Scope all unique constraints (`employee_code`, `department_slug`, `workspace_slug`) to `(organization_id, ...)`.
