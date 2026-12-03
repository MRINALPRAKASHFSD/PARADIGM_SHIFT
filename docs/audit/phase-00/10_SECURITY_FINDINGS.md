# PARADIGM SHIFT, Security Findings & Compliance Gap Assessment

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `10_SECURITY_FINDINGS` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Standards Evaluated** | OWASP API Security Top 10 (2023), OWASP Top 10 (2021), SOC 2 TSC, ISO/IEC 27001, GDPR / India DPDP Act |

> **Compliance Disclaimer**: This assessment evaluates technical readiness gaps only. **PARADIGM SHIFT is NOT compliant with SOC 2, ISO 27001, GDPR, or DPDP**, and no certification or compliance claim is made.

---

## 1. Security Findings Register (`SEC-001` - `SEC-024`)

### `SEC-001`, Unauthenticated Account Takeover via `POST /api/auth/google`
- **Severity**: `CRITICAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/auth.js:68-105`, `frontend-employee/src/config/firebase.js:35-39`
- **Technical Explanation**: `POST /api/auth/google` accepts `{ email, name, photoURL }` directly from `req.body` without verifying any Google/Firebase ID token. Furthermore, `User.findOne({ email })` (`L73`) accepts MongoDB query objects (`{"email":{"$ne":null}}`).
- **Business Impact**: Any unauthenticated internet attacker can mint a valid 7-day Admin JWT for `admin@paradigmshift.com` or the first user in the database.
- **Recommended Remediation**: Require and cryptographically verify Google/Firebase ID tokens (`google-auth-library` or `firebase-admin`), verify `email_verified === true`, and validate `typeof email === 'string'`.
- **Required Regression Tests**: Reject requests missing a valid signed ID token with `401`; reject `{"email":{"$ne":null}}` with `400`.
- **Phase**: Phase 1.

### `SEC-002`, Self-Registration Privilege Escalation & Arbitrary Tenant Injection
- **Severity**: `CRITICAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/auth.js:13-46` (`L15, 31-33`)
- **Technical Explanation**: Public `POST /api/auth/register` passes `req.body.role` and `req.body.companyName` straight into `User.create`.
- **Business Impact**: Any anonymous user can register as `role: "admin"` inside any existing organization.
- **Recommended Remediation**: Remove `role` and `companyName` from public registration; support org creation only as `ORG_SUPER_ADMIN` of a new unique org, and joining existing orgs only via signed invite token.
- **Required Regression Tests**: Attempt `POST /register` with `role: 'admin'` and verify role is ignored or rejected (`400/403`).
- **Phase**: Phase 1.

### `SEC-003`, Cross-Tenant Salary, Bank Details & PII Exposure (`employees`)
- **Severity**: `CRITICAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/employees.js:8-26, 74-82`
- **Technical Explanation**: `GET /api/employees` and `GET /api/employees/:id` use `auth` only (omitting `authorize('admin','hr')` and `companyName` filtering), returning `salary`, `bankDetails`, `phone`, `address`, and `emergencyContact` for all users across all tenants.
- **Business Impact**: Severe employee privacy breach and cross-tenant financial data leak.
- **Recommended Remediation**: Enforce `authorize` + strict `organizationId` filtering; restrict `GET /employees/:id` to self or authorized HR/Admin; project non-sensitive fields for directory views.
- **Required Regression Tests**: Employee A (`Org 1`) receives `403` on admin list and `403/404` on `Org 2` or peer `salary`/`bankDetails`.
- **Phase**: Phase 1.

### `SEC-004`, Payslip BOLA via Query Parameter Overwrite
- **Severity**: `CRITICAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/payslips.js:8-19` (`L11-12`)
- **Technical Explanation**: `if (req.query.employee) filter.employee = req.query.employee;` overwrites `filter.employee = req.user._id`.
- **Business Impact**: Any employee can read every other employee's payslips across all companies by passing `?employee=<targetId>`.
- **Recommended Remediation**: Lock `filter.employee = req.user._id` unconditionally when caller lacks payroll-admin permission, and enforce `organizationId` scope.
- **Required Regression Tests**: Employee calling `GET /api/payslips?employee=<otherId>` only receives own payslips or `403`.
- **Phase**: Phase 1.

### `SEC-005`, Systemic Missing Tenant Isolation & `hr -> admin` Escalation
- **Severity**: `CRITICAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/{employees.js:29-108, leaves.js:9-86, expenses.js:8-68, documents.js:8-62, attendance.js:8-34,111-119, departments.js:9-47, payslips.js:22-40, announcements.js:61-89}`, `backend/models/Department.js:4`
- **Technical Explanation**: Admin/HR read and write endpoints query by `_id` alone without `companyName`/`organizationId` filters; `PUT /employees/:id` allows `hr` to set `role: 'admin'`; `POST /employees` omits `companyName`.
- **Business Impact**: Complete cross-tenant read/modify/delete by any company's HR/Admin, plus vertical escalation from `hr` to `admin`.
- **Recommended Remediation**: Derive `organizationId` strictly from verified server membership context on every query/mutation; prevent `hr` from assigning `admin` role.
- **Required Regression Tests**: Multi-tenant integration suite verifying 404/403 across all Org A vs Org B resource IDs.
- **Phase**: Phase 1 (containment) & Phase 3 (full `organizationId` schema).

### `SEC-006`, Unauthenticated Socket.IO Server, Room Spoofing & Global PII Broadcasts
- **Severity**: `CRITICAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/server.js:12-54`, `backend/routes/auth.js:38, 96`
- **Technical Explanation**: Socket.IO uses `cors: { origin: '*' }`, performs zero JWT handshake verification, trusts any client-supplied `companyName` in `joinCompanyRoom`, persists forged `chatMessage` `senderId`/`companyName` values, and `auth.js` broadcasts `NEW_USER` globally.
- **Business Impact**: Unauthenticated eavesdropping and chat spoofing in any company's workspace room.
- **Recommended Remediation**: Authenticate Socket.IO `io.use()` handshake with JWT, derive rooms from server-verified org membership, and restrict `io.emit` to `io.to(orgRoom)`.
- **Required Regression Tests**: Unauthenticated socket handshake rejected; socket cannot join another org's room.
- **Phase**: Phase 1.

### `SEC-007`, Wildcard `*.vercel.app` Credentialed CORS Trust
- **Severity**: `CRITICAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/server.js:69-88` (`L78, 79, 87`)
- **Technical Explanation**: `origin.endsWith('.vercel.app')` with `credentials: true` allows any attacker-hosted `*.vercel.app` site to issue credentialed cross-origin requests; dev mode uses `origin.includes('localhost')`.
- **Business Impact**: Cross-origin API abuse and credentialed request forgery from arbitrary third-party Vercel apps.
- **Recommended Remediation**: Enforce exact origin allowlist from `CORS_ORIGIN` env var (`https://...`) and exact localhost port matching in dev.
- **Required Regression Tests**: `Origin: https://evil.vercel.app` rejected without `Access-Control-Allow-Origin`.
- **Phase**: Phase 1.

### `SEC-008`, Unverified Organization Join via `POST /api/auth/setup-company`
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/auth.js:108-128`, `frontend-employee/src/components/CompanySetupModal.jsx:11,23-27`
- **Technical Explanation**: Endpoint ignores `mode` and `joinCode`, letting any user without `companyName` join any existing company by name.
- **Business Impact**: Unauthorized entry into private company rooms, announcements, meetings, and tasks.
- **Recommended Remediation**: Require cryptographic invite tokens to join existing organizations.
- **Required Regression Tests**: Joining an existing org without valid invite token returns `403`.
- **Phase**: Phase 1 / Phase 3.

### `SEC-009`, Mass Assignment Self-Approval & Leave Balance Tampering
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/auth.js:141-155`, `leaves.js:25-29`, `expenses.js:32-38`, `documents.js:30-35`
- **Technical Explanation**: `PUT /auth/me` omits `leaveBalances` from its blacklist; `POST /leaves`, `/expenses`, `/documents` spread `...req.body`, allowing `status: 'approved'`/`'verified'` and negative `days`/`amount`.
- **Business Impact**: Employees self-approve expenses/leaves/documents and inflate paid leave balances.
- **Recommended Remediation**: Strict field allowlists (Zod/DTO) on every endpoint; force initial `status: 'pending'` server-side.
- **Required Regression Tests**: Submitting `status: 'approved'` or `leaveBalances` via employee endpoints is ignored/rejected.
- **Phase**: Phase 1.

### `SEC-010`, BFLA & BOLA on Tasks, Meetings, Dashboard Stats & Notifications
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `tasks.js:26-61`, `meetings.js:38-67`, `dashboard.js:13-69`, `notifications.js:19-26`
- **Technical Explanation**: Any employee can create/edit/delete any company task or meeting, mark any user's notification read, and query `GET /api/dashboard/stats` to read company-wide `totalPayroll`.
- **Business Impact**: Unauthorized disclosure of payroll totals and destruction/tampering of operational records.
- **Recommended Remediation**: Add `authorize` and ownership checks (`organizer`, `assignee`, `user`) across all 4 route files.
- **Required Regression Tests**: Employee receives `403` on `/dashboard/stats` and task/meeting deletion.
- **Phase**: Phase 1.

### `SEC-011`, Hardcoded Default Password & Unconditional Auto-Seed
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/employees.js:49`, `backend/server.js:168-184`, `backend/seed.js:40-41,58-70`
- **Technical Explanation**: All created employees share `'Welcome@123'`; empty DBs auto-seed predictable admin credentials (`admin123`) even in production.
- **Business Impact**: Trivial credential stuffing on newly provisioned accounts and production DBs.
- **Recommended Remediation**: Replace default passwords with time-limited onboarding invite links; gate seeding behind `NODE_ENV !== 'production'` and explicit CLI flag.
- **Required Regression Tests**: Production startup never executes `seed.js`.
- **Phase**: Phase 1.

### `SEC-012`, Missing Active-Account Check, 7-Day Non-Revocable JWTs & Unchecked `JWT_SECRET`
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/middleware/auth.js:13-21`, `backend/routes/auth.js:10,54-57`
- **Technical Explanation**: `auth` middleware ignores `user.status === 'Inactive'`; JWTs live 7 days with no revocation or refresh rotation; missing `JWT_SECRET` is not validated at boot.
- **Business Impact**: Deactivated/terminated employees retain API access for up to 7 days.
- **Recommended Remediation**: Fail fast if `JWT_SECRET` missing; reject `status !== 'Active'`; move to 15m access tokens + revocable refresh sessions.
- **Required Regression Tests**: Deactivated user JWT returns `401/403` immediately.
- **Phase**: Phase 1.

### `SEC-013`, Insecure `localStorage` Token Storage, Unwiped `employee-data` & Same-Origin Admin Token Reuse
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `frontend-employee/src/store/authStore.js:21,46`, `dataStore.js:25,28,266-269`, `frontend-admin/src/App.jsx:24-27`
- **Technical Explanation**: Tokens and PII sit in `localStorage`; `dataStore` persists `_loaded: true` so User B sees User A's cached data after logout; `/` and `/admin` share origin storage.
- **Business Impact**: XSS token theft, local multi-user PII leakage, and client-side admin UI bypass.
- **Recommended Remediation**: Clear all stores on logout, exclude `_loaded` from persistence, enforce server-side RBAC, and transition refresh tokens to `HttpOnly; Secure; SameSite=Lax` cookies.
- **Phase**: Phase 1 / Phase 3.

### `SEC-014`, Unused `express-rate-limit` & Global `10mb` JSON Body Limit
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/package.json:17`, `backend/server.js:60`
- **Technical Explanation**: `express-rate-limit` is installed but never mounted; `10mb` JSON parser runs on public auth routes.
- **Business Impact**: Brute-force password attacks and JSON payload memory DoS.
- **Recommended Remediation**: Mount strict rate limiters on `/auth/*` and global API; reduce default JSON limit to `100kb`-`1mb`.
- **Phase**: Phase 1.

### `SEC-015`, Frontend-Only Feature Flags & Maintenance Mode
- **Severity**: `HIGH` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/settings.js`, `frontend-employee/src/components/Layout.jsx:57-68,162-179`
- **Technical Explanation**: Disabling modules or enabling `maintenanceMode` only hides sidebar buttons or renders a UI overlay; all API routes remain accessible.
- **Business Impact**: Violates Requirement 3.1 ("Disabled functionality must be enforced at the backend").
- **Recommended Remediation**: Add backend feature/lifecycle enforcement middleware checking `CompanySettings` / `OrganizationWorkspace` state.
- **Phase**: Phase 5 / Phase 6.

### `SEC-016`, NoSQL Query Operator Injection & Unescaped `$regex` ReDoS
- **Severity**: `MEDIUM` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/auth.js:16,54,73`, `backend/routes/employees.js:15-19`
- **Technical Explanation**: Raw JSON objects in `email` and unescaped regex strings in `search` are passed straight to Mongoose queries.
- **Recommended Remediation**: Validate string primitives with Zod and escape regex metacharacters.
- **Phase**: Phase 1.

### `SEC-017`, Missing `runValidators: true` & Unfiltered Updates
- **Severity**: `MEDIUM` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: 11 route files (`tasks.js`, `leaves.js`, `expenses.js`, `documents.js`, `attendance.js`, `departments.js`, `announcements.js`, `payslips.js`, `meetings.js`, `notifications.js`, `workspace.js`)
- **Technical Explanation**: `findByIdAndUpdate`/`findOneAndUpdate` calls omit `{ runValidators: true }` and accept raw `req.body`.
- **Recommended Remediation**: Replace raw updates with validated DTOs and `runValidators: true`.
- **Phase**: Phase 1.

### `SEC-018`, Unverified Password & Email Changes in `PUT /api/auth/me`
- **Severity**: `MEDIUM` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/routes/auth.js:147-155`
- **Technical Explanation**: Allows password and email changes without `currentPassword` verification or email confirmation.
- **Recommended Remediation**: Require `currentPassword` for password/email changes and send verification tokens for new email addresses.
- **Phase**: Phase 1 / Phase 3.

### `SEC-019`, Metadata-Only Document Storage & Unprotected Deletion of Verified Records
- **Severity**: `MEDIUM` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/models/Document.js`, `backend/routes/documents.js:28-72`
- **Technical Explanation**: No binary upload/storage/scanning exists; employees can delete `verified` compliance documents.
- **Recommended Remediation**: Block deletion of verified/locked records; implement private S3/R2 presigned uploads + malware scan (`14_DOCUMENT_STORAGE_AUDIT.md`).
- **Phase**: Phase 6 / Phase 11.

### `SEC-020`, Misconfigured Security CI & Unedited `SECURITY.md`
- **Severity**: `MEDIUM` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `.github/workflows/ethicalcheck.yml:60-62`, `SECURITY.md:1-21`
- **Technical Explanation**: CI scans `http://netbanking.apisec.ai:8080/v2/api-docs` instead of PARADIGM SHIFT; `SECURITY.md` is an unedited GitHub template.
- **Recommended Remediation**: Replace with real SAST/dependency/secret scanning targeting this repo and publish a real disclosure policy.
- **Phase**: Phase 1 / Phase 2.

### `SEC-021`, Hardcoded Firebase Config in Source & Fake `resetPassword` Stub
- **Severity**: `MEDIUM` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `frontend-employee/src/config/firebase.js:11-19,130-132`
- **Technical Explanation**: Firebase project keys (`AIzaSy...[REDACTED]`) are hardcoded in JS; `resetPassword` returns fake success without calling backend.
- **Recommended Remediation**: Move client config to env vars or remove Firebase SDK in favor of backend OIDC; implement real token-based password reset.
- **Phase**: Phase 1 / Phase 3.

### `SEC-022`, Root `package-lock.json` Missing 210/372 Integrity Hashes & `legacy-peer-deps=true`
- **Severity**: `MEDIUM` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `package-lock.json`, `.npmrc:1`, `frontend-employee/.npmrc:1`
- **Technical Explanation**: 56.5% of root lockfile entries lack `resolved` URLs and `integrity` hashes; `.npmrc` disables peer-dependency checks due to unused `react-query@3.39.3`.
- **Recommended Remediation**: Retire root package, remove `react-query@3.39.3`, remove `legacy-peer-deps=true`, and regenerate clean lockfiles (`18_DEPENDENCY_AUDIT.md`).
- **Phase**: Phase 2.

### `SEC-023`, Raw Internal & Mongoose Error Message Leakage
- **Severity**: `LOW` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: `backend/server.js:133-136` and all 15 `backend/routes/*.js` catch blocks
- **Technical Explanation**: `err.message` is returned directly in HTTP 500 JSON responses, exposing schema paths and DB internals.
- **Recommended Remediation**: Return generic sanitized error messages in production with correlation IDs logged server-side.
- **Phase**: Phase 1 / Phase 2.

### `SEC-024`, Zero Immutable Audit Logs, Soft-Deletion, Retention, or Field-Level Encryption
- **Severity**: `INFORMATIONAL` | **Confidence**: High | **Status**: `VERIFIED, STATIC SOURCE`
- **Affected Files**: All 14 `backend/models/*.js`
- **Technical Explanation**: No `AuditLog` table, no soft-delete flags, and plaintext storage of `bankDetails.accountNumber` / `ifscCode` in MongoDB.
- **Recommended Remediation**: Implement append-only `AuditLog`, soft-deletes, retention schedules, and envelope/column encryption for banking & government IDs.
- **Phase**: Phase 6 / Phase 19.

---

## 2. OWASP, SOC 2, ISO 27001 & Privacy Readiness Summary

| Framework | Current Gap Summary |
|---|---|
| **OWASP API Top 10 (2023)** | Direct hits on **API1 (BOLA)** (`SEC-003,004,005,010`), **API2 (Broken Auth)** (`SEC-001,011,012`), **API3 (BOPLA / Mass Assignment)** (`SEC-009`), **API4 (Unrestricted Resource Consumption)** (`SEC-014`, missing pagination), **API5 (BFLA)** (`SEC-002,010`), **API8 (Security Misconfiguration)** (`SEC-007,020,023`). |
| **SOC 2 / ISO 27001** | **Not Ready**: Missing logical access isolation (`CC6.1/CC6.3`), change/config audit trails (`CC8.1`), encryption at rest for sensitive fields, vulnerability management (`ethicalcheck.yml` misconfigured), and backup/DR testing. |
| **GDPR / India DPDP Act** | **Not Ready**: Plaintext bank details & unverified document uploads (`Aadhaar`/`PAN`), cross-tenant PII leaks (`SEC-003`), no data retention/erasure/export workflows, and no consent/policy acknowledgement tracking. |
