# PARADIGM SHIFT, Authentication & Authorization Security Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `09_AUTHENTICATION_AUTHORIZATION_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Scope** | `backend/middleware/auth.js`, `backend/routes/auth.js`, `backend/routes/*.js`, `frontend-employee/src/config/firebase.js`, `frontend-admin/src/config/firebase.js`, stores & API clients |

---

## 1. Verification Matrix of Suspected IAM Vulnerabilities

| # | Suspected Vulnerability | Status | Exact Source Evidence | Technical Finding |
|---|---|---|---|---|
| 1 | Client-controlled role assignment during registration | **CONFIRMED** (`SEC-002`) | `backend/routes/auth.js:15, 31-33` | `POST /api/auth/register` reads `role` and `companyName` from `req.body` and passes `role: role \|\| 'employee'` straight to `User.create`. |
| 2 | Google login trusting unverified email addresses | **CONFIRMED** (`SEC-001`) | `backend/routes/auth.js:68-105`; `frontend-employee/src/config/firebase.js:35-39` | Frontend posts `{ email, name, photoURL }` without an ID token; backend queries `User.findOne({ email })` and issues an Admin/Employee JWT with zero verification. |
| 3 | Missing identity-token verification | **CONFIRMED** (`SEC-001`) | `backend/routes/auth.js:68-105` | `firebase-admin` is not installed anywhere; `POST /api/auth/google` never verifies any Google/Firebase JWT or OAuth code. |
| 4 | Shared default employee passwords | **CONFIRMED** (`SEC-011`) | `backend/routes/employees.js:49`; `backend/seed.js:40-41, 204-207` | Admin-created employees all get `'Welcome@123'` with no forced reset; seeded employees share `'password123'`, seeded admins `'admin123'`. |
| 5 | Missing active-account validation | **CONFIRMED** (`SEC-012`) | `backend/middleware/auth.js:14-21`; `backend/routes/auth.js:54-57, 73` | Neither `auth` middleware nor `/login` nor `/google` checks `user.status === 'Active'`. `Inactive` employees retain access. |
| 6 | Missing session revocation | **CONFIRMED** (`SEC-012`) | `backend/routes/auth.js:9-10`; `backend/middleware/auth.js:13` | Stateless JWTs only; no session table, no `tokenVersion`, no logout endpoint, no refresh rotation (`POST /api/auth/refresh` does not exist). |
| 7 | Long-lived access tokens | **CONFIRMED** (`SEC-012`) | `backend/routes/auth.js:10`; `render.yaml:18` | Default `JWT_EXPIRES_IN` is `'7d'` (168 hours). |
| 8 | Insecure browser token storage | **CONFIRMED** (`SEC-013`) | `frontend-employee/src/store/authStore.js:21-22,46`; `frontend-admin/src/store/authStore.js:28` | JWTs and user objects are persisted in `localStorage` (`token`, `auth-storage`, `admin-auth-storage`), exposed to XSS and shared across `/` and `/admin` on the same origin. |
| 9 | Mass assignment | **CONFIRMED** (`SEC-009`) | `auth.js:141-155`; `leaves.js:25`; `expenses.js:32`; `documents.js:30`; `workspace.js:42` | `PUT /auth/me` leaves `leaveBalances` writable; `POST /leaves`, `/expenses`, `/documents` accept `status: 'approved'`/`'verified'` via `...req.body`. |
| 10 | Broken object-level authorization (BOLA) | **CONFIRMED** (`SEC-003,004,005,010`) | `employees.js:76,89,101`; `payslips.js:12`; `tasks.js:39,55`; `meetings.js:40,58`; `notifications.js:21` | Users can read any employee/payslip, edit/delete any company task or meeting, mark others' notifications read, and admins/HR can mutate other companies' records. |
| 11 | Broken function-level authorization (BFLA) | **CONFIRMED** (`SEC-003,010`) | `employees.js:8,74`; `tasks.js:26,37,53`; `dashboard.js:13` | Employee-accessible endpoints lack `authorize('admin','hr')`, leaking `totalPayroll`, all employee salaries/bank details, and allowing task creation/deletion. |
| 12 | Privilege escalation | **CONFIRMED** (`SEC-002,005`) | `auth.js:31`; `employees.js:85-96` | Unauthenticated `register` accepts `role: 'admin'`; `hr` can call `PUT /api/employees/:id` with `{ role: 'admin' }` on themselves. |
| 13 | Unrestricted employee record access | **CONFIRMED** (`SEC-003`) | `employees.js:8-26, 74-82` | `GET /api/employees` and `GET /api/employees/:id` return full `User` documents (`salary`, `bankDetails`, `emergencyContact`, `address`, `phone`) to any logged-in user. |
| 14 | Unauthorized payroll or payslip access | **CONFIRMED** (`SEC-004,010`) | `payslips.js:11-12`; `dashboard.js:42-43,59` | `GET /api/payslips?employee=<id>` overwrites `req.user._id` filter; `GET /api/dashboard/stats` exposes `totalPayroll` to employees. |

---

## 2. Authentication Boundaries & Remediation Priorities

1. **Auth Environment Variables**: `JWT_SECRET` has **no startup guard**, if undefined, `jwt.sign`/`verify` fails at runtime (`backend/server.js`). Hardcoded Firebase Web API key (`AIzaSy...[REDACTED]`) in `frontend-employee/src/config/firebase.js:11-19` should be moved to env vars or eliminated by replacing Firebase popup auth with backend OIDC verification.
2. **Password Reset & Account Activation**: `resetPassword()` in `frontend-employee/src/config/firebase.js:130-132` is a fake stub returning success with zero API call. No email verification, invitation token, or account activation workflow exists (`NOT IMPLEMENTED`).
3. **Immediate Phase 1 Remediation**:
   - Remove `role` and `companyName` from `POST /api/auth/register` (or restrict public signup to verified org creation); enforce invite tokens for joining existing orgs.
   - Disable or replace `POST /api/auth/google` with verified Google/Firebase ID token verification (`google-auth-library` / `firebase-admin`) and reject unverified emails.
   - Check `user.status === 'Active'` in `middleware/auth.js` and login handlers; validate `email` & `password` as strict strings (`typeof === 'string'`) to block `$ne` operator injection.
   - Add `express-rate-limit` to `/auth/*`, shorten access tokens (`15m`), add `HttpOnly` rotating refresh sessions, and enforce explicit field allowlists on every route.
