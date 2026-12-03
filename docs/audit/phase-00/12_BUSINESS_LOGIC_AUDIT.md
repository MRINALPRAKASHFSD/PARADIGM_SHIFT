# PARADIGM SHIFT, Business Logic Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `12_BUSINESS_LOGIC_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Objective** | Distinguish basic CRUD / static mockups from complete, invariant-enforcing enterprise workflows across all 11 modules |

---

## 1. Domain-by-Domain Evaluation

| # | Module | Classification | Verified Implementation & Critical Business Logic Defects |
|---|---|---|---|
| 1 | **Employee Management** | **Basic CRUD (Broken Tenant)** | `employees.js:29-108` creates users with `'Welcome@123'`, omits `companyName`, generates `EMPxxx` non-atomically (collides after `seed.js`), and hard-deletes users (`findByIdAndDelete`), leaving orphaned records across 10 collections. No onboarding invite, probation, offboarding, or deactivation workflow. |
| 2 | **Attendance** | **Partial Workflow** | `clock-in`/`clock-out` (`attendance.js:54-108`) prevents same-day duplicate clock-in via `{ employee, date }` unique index, but uses **server local midnight** (`setHours(0,0,0,0)`), formats `checkIn` with `en-US` `hour12: false` (can emit `"24:xx"`), **fails 404 on overnight shifts** (`clock-out` queries `today`), and produces **negative `hoursWorked`** if `out < in`. Admin `AttendanceReport.jsx` ignores backend completely (hardcoded 10 rows). |
| 3 | **Leave Management** | **Broken Workflow** | **Frontend-Backend Mismatch**: `frontend-employee/LeaveManagement.jsx:46,59` calls `/leaves/my-requests` & `/leaves/request` (`404`). **Backend Defects (`leaves.js:23-86`)**: (1) `POST` allows `status: 'approved'` & negative `days` (`-100` adds balance!); (2) no `from <= to`, overlap, or holiday/weekend exclusion; (3) WFH & Maternity fall back to `'casual'` balance (`L55`); (4) empty `else` (`L60-62`) approves leave with **0 deduction** when balance < days; (5) `reject` lacks `status === 'pending'` check, burning deducted days on previously approved leaves; (6) non-transactional. |
| 4 | **Payroll** | **Stub CRUD / Static Admin UI** | `frontend-admin/Payroll.jsx` is **100% hardcoded mock data**. `backend/routes/payslips.js` is bare CRUD with **no salary calculation engine**, no statutory rules, no `netPay` verification, no duplicate `(employee, month)` guard, and `SEC-004` BOLA leak. `frontend-employee/Payslips.jsx` crashes on initial `undefined` state and hardcodes `Rajesh Kumar` in `.txt` downloads (`L29-32`). |
| 5 | **Expenses** | **Basic CRUD** | `Expenses.jsx` + `expenses.js` work end-to-end for basic create/approve/reject/delete, but lack receipt file uploads, allow `status: 'approved'` and negative `amount` on `POST`, race on `EXP-2026-xxx` (`countDocuments() + 1`), allow deleting approved claims, and fail in admin `ExpenseApprovals.jsx` due to capitalized `'Pending'`/`'Approved'`/`'Rejected'` counters (`(0)`) and dead `Export CSV` button. |
| 6 | **Tasks & Projects** | **Basic CRUD (Broken UI)** | Zero `Project` model exists. Employee `Tasks.jsx:252` lacks Create/View/Edit modals, hardcodes `'Rajesh Kumar'` filter (`L40`), and `toggleSubtask` (`dataStore.js:134-141`) never persists to API. `PriorityTasksWidget` filters `'in-progress'` vs `'inProgress'` and sorts with `new Date(Infinity)` (`NaN`). Admin `TaskAssignment.jsx` `"Done"` filter checks `'done'` vs `'completed'` (always empty). Backend `tasks.js` allows any employee to create/edit/delete any company task. |
| 7 | **Documents** | **Metadata Stub (Broken)** | Zero file upload or object storage (`14_DOCUMENT_STORAGE_AUDIT.md`). `Documents.jsx` modal has no `<input type="file">` so upload always aborts (`L39`), and `RecentDocsWidget` creates records missing `fileName`, crashing `Documents.jsx:33`. `SubmitProof.jsx` piggybacks on `/documents` with `blob:` preview URLs only. |
| 8 | **Meetings & Calendar** | **Basic CRUD / Static Calendar** | `Meetings.jsx` + `meetings.js` support list/create/delete, but any employee can edit/delete any company meeting (`L38-67`), and seeded users (`companyName: ''`) hit `500 ValidationError`. `Calendar.jsx` is 100% hardcoded and unreachable from Sidebar. No recurrence or timezone handling. |
| 9 | **Notifications** | **Incomplete Trigger Coverage** | Persistent `Notification` records are **only** created on `POST /announcements` (`announcements.js:38-48`, omitting `hr`). Task assignment, leave decisions, expense decisions, payslip generation, and document verification **never create notifications**. `PUT /:id/read` lacks ownership check. |
| 10 | **Workspace** | **Mixed (Partial)** | `PersonalNotes` persists to `/workspace/notes`. `PeerChat` persists via Socket.IO `chatMessage`, but `GET /workspace/messages` (`workspace.js:78-80`) sorts ascending before `.limit(100)`, hiding messages >100. `FocusTimer` & `TimeTracker` are local-only (zero backend persistence). `ReminderEngine` polls client-side even when logged out. `SpotifyWidget` has fake animation. |
| 11 | **Reporting & Analytics** | **Static Mockups (Broken Stats)** | `frontend-admin/Reports.jsx`, `frontend-employee/Reports.jsx`, and `Analytics.jsx` (quality score `96%`, `timeRange` unused, dead PDF/Download buttons) are static/local facades. `GET /api/dashboard/stats` (`dashboard.js`) runs real MongoDB aggregations, **but** fails for seeded users (`companyName: ''`) and is overwritten with `undefined` by `frontend-admin/src/store/dataStore.js:47,95`! |

---

## 2. Summary Verdict
**Zero modules currently implement a complete, auditable enterprise workflow.** Even the most complete modules (`Expenses`, `Announcements`, `WorkspaceNotes`) lack state-machine guards, atomic transactions, validation schemas, audit trails, and proper tenant isolation.
