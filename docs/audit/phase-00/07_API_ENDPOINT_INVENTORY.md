# PARADIGM SHIFT, Complete API Endpoint Inventory

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `07_API_ENDPOINT_INVENTORY` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Total Actual Endpoints** | **64** (`1` in `server.js` + `63` across `backend/routes/*.js`) |
| **Route Prefix Note** | `${rp}` is `/api` when `NODE_ENV !== 'production'`, and `''` when `NODE_ENV === 'production'` (`backend/server.js:99`). |

---

## 1. Cross-Cutting Defaults
Across all 64 endpoints: **Rate Limiting = None** (`express-rate-limit` unused); **Transactions = None**; **Pagination = None** (except `.limit(50)` on `GET /notifications` and broken `.limit(100)` on `GET /workspace/messages`).

---

## 2. Complete 64-Endpoint Inventory

| # | Method | Path (`${rp}...`) | Source (`file:lines`) | Auth / Roles | Ownership / Tenant Scope | Validation / DB Op | Socket / Notif | Security & Logic Issues (`SEC-*`) | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `GET` | `/health` | `server.js:118-125` | Public | N/A | Checks `mongoose.connection.readyState` |, | Always returns HTTP 200 `{status:'ok'}` even when DB disconnected | `PARTIALLY IMPLEMENTED` |
| 2 | `POST` | `/auth/register` | `auth.js:13-46` | Public | None (trusts `companyName`) | User schema; `User.create` | Global `io.emit` (`NEW_USER`) | `SEC-002` (`role` & `companyName` from `req.body`), `EMPxxx` seed collision, `SEC-016` | `PARTIALLY IMPLEMENTED` |
| 3 | `POST` | `/auth/login` | `auth.js:49-65` | Public | N/A | Checks `email` & `password`; `User.findOne` + `bcrypt` |, | `SEC-012` (allows `Inactive` users), `SEC-016` (`$ne`), `SEC-014` (no rate limit) | `PARTIALLY IMPLEMENTED` |
| 4 | `POST` | `/auth/google` | `auth.js:68-105` | Public | None | Checks `email` only; `findOne`/`create` | Global `io.emit` (`NEW_USER`) | `SEC-001` (zero token verification -> full admin takeover), `SEC-016` | `PARTIALLY IMPLEMENTED` |
| 5 | `POST` | `/auth/setup-company` | `auth.js:108-128` | `auth` (any) | Self (`_id`); no join verification | Checks `companyName`; `user.save()` | Global `io.emit` (`COMPANY_JOIN`) | `SEC-008` (ignores `joinCode`; join any org by name; creator not made admin) | `PARTIALLY IMPLEMENTED` |
| 6 | `GET` | `/auth/me` | `auth.js:131-133` | `auth` (any) | Self | Returns `req.user` |, | `SEC-012` (no `Active` status check in `auth` middleware) | `VERIFIED, STATIC SOURCE` |
| 7 | `PUT` | `/auth/me` | `auth.js:136-165` | `auth` (any) | Self | Blacklist (`8` fields) + `runValidators: true` | `io.to(companyName).emit` | `SEC-009` (`leaveBalances` writable!), `SEC-018` (no currentPassword / email verify) | `PARTIALLY IMPLEMENTED` |
| 8 | `GET` | `/employees` | `employees.js:8-26` | `auth` (**NO `authorize`**) | **NONE (all companies)** | `User.find({role:'employee',...})` |, | `SEC-003` (any employee reads all orgs' salaries & bank details), `SEC-016` ReDoS | `PARTIALLY IMPLEMENTED` |
| 9 | `POST` | `/employees` | `employees.js:29-71` | `auth`, `admin,hr` | **Sets `companyName: ''`** | `User.create` (`Welcome@123`) | Global `io.emit` | `SEC-005` (tenant orphan), `SEC-011` (`Welcome@123`), `EMPxxx` collision | `PARTIALLY IMPLEMENTED` |
| 10 | `GET` | `/employees/:id` | `employees.js:74-82` | `auth` (**NO `authorize`**) | **NONE (BOLA + cross-tenant)** | `User.findById` |, | `SEC-003` (any user reads any user/admin salary & bankDetails) | `PARTIALLY IMPLEMENTED` |
| 11 | `PUT` | `/employees/:id` | `employees.js:85-96` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate(..., runValidators: true)` | Global `io.emit` | `SEC-005` (cross-tenant BOLA; `hr` can promote self to `admin`) | `PARTIALLY IMPLEMENTED` |
| 12 | `DELETE` | `/employees/:id` | `employees.js:99-108` | `auth`, `admin` | **NONE (cross-tenant)** | `User.findByIdAndDelete` | Global `io.emit` | `SEC-005` (cross-tenant delete; hard-delete leaves orphans; allows self-delete) | `PARTIALLY IMPLEMENTED` |
| 13 | `GET` | `/tasks` | `tasks.js:8-23` | `auth` | `companyName` + `assignee` if `employee` | `Task.find(filter).populate(...)` |, | Seeded users have `companyName:''`, seeded tasks have `'Paradigm Shift Inc.'` | `PARTIALLY IMPLEMENTED` |
| 14 | `POST` | `/tasks` | `tasks.js:26-34` | `auth` (**NO `authorize`**) | Sets `companyName` | `Task.create({...req.body, companyName})` | Global `io.emit` | `SEC-010` (any employee can assign tasks to anyone) | `PARTIALLY IMPLEMENTED` |
| 15 | `PUT` | `/tasks/:id` | `tasks.js:37-50` | `auth` (**NO ownership**) | `companyName` only | `findOneAndUpdate` (no `runValidators`) | Global `io.emit` | `SEC-010` (any employee edits any company task; can overwrite `companyName`) | `PARTIALLY IMPLEMENTED` |
| 16 | `DELETE` | `/tasks/:id` | `tasks.js:53-61` | `auth` (**NO `authorize`**) | `companyName` only | `findOneAndDelete` (no 404) | Global `io.emit` | `SEC-010` (any employee deletes any company task) | `PARTIALLY IMPLEMENTED` |
| 17 | `GET` | `/leaves` | `leaves.js:9-20` | `auth` | `employee` for emp; **NONE for admin/hr** | `Leave.find(filter).populate(...)` |, | `SEC-005` (admin/hr see all companies' leaves) | `PARTIALLY IMPLEMENTED` |
| 18 | `POST` | `/leaves` | `leaves.js:23-35` | `auth` | Sets `employee`; **omits `companyName`** | `Leave.create({...req.body, ...})` | Global `io.emit` | `SEC-009` (self-approval via `status:'approved'`, negative `days` balance inflation) | `PARTIALLY IMPLEMENTED` |
| 19 | `PUT` | `/leaves/:id/approve` | `leaves.js:38-74` | `auth`, `admin,hr` | **NONE (cross-tenant)** | Deducts `leaveBalances`, saves `Leave` | Global `io.emit` (no notif) | `SEC-005`, wrong bucket for WFH/Maternity, allows free leave if balance < days | `PARTIALLY IMPLEMENTED` |
| 20 | `PUT` | `/leaves/:id/reject` | `leaves.js:77-86` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` | Global `io.emit` | `SEC-005`; rejects already-approved leaves without refunding balance | `PARTIALLY IMPLEMENTED` |
| 21 | `DELETE` | `/leaves/:id` | `leaves.js:89-99` | `auth` | `employee` + `status:'pending'` | `findOneAndDelete` | Global `io.emit` | Functional self-cancel | `VERIFIED, STATIC SOURCE` |
| 22 | `GET` | `/expenses` | `expenses.js:8-26` | `auth` | `employee` for emp; **NONE for admin/hr** | `Expense.find(filter)` |, | `SEC-005` (admin/hr see all companies' expenses) | `PARTIALLY IMPLEMENTED` |
| 23 | `POST` | `/expenses` | `expenses.js:29-44` | `auth` | Sets `employee`; **omits `companyName`** | `Expense.create({...req.body, ...})` | Global `io.emit` | `SEC-009` (`status:'approved'` injection), negative `amount`, `EXP-2026-` race | `PARTIALLY IMPLEMENTED` |
| 24 | `PUT` | `/expenses/:id/approve` | `expenses.js:47-56` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` | Global `io.emit` | `SEC-005`, self-approval allowed, no pending-state guard | `PARTIALLY IMPLEMENTED` |
| 25 | `PUT` | `/expenses/:id/reject` | `expenses.js:59-68` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` | Global `io.emit` | `SEC-005`, no pending-state guard | `PARTIALLY IMPLEMENTED` |
| 26 | `DELETE` | `/expenses/:id` | `expenses.js:71-79` | `auth` | `employee` | `findOneAndDelete` (no 404) | Global `io.emit` | Allows deleting approved/rejected expenses | `PARTIALLY IMPLEMENTED` |
| 27 | `GET` | `/documents` | `documents.js:8-25` | `auth` | `employee` for emp; **NONE for admin/hr** | `Doc.find(filter)` |, | `SEC-005` (admin/hr see all companies' docs) | `PARTIALLY IMPLEMENTED` |
| 28 | `POST` | `/documents` | `documents.js:28-40` | `auth` | Sets `employee`; **omits `companyName`** | `Doc.create({...req.body, ...})` |, | `SEC-019` (metadata-only, no binary upload), `SEC-009` (`status:'verified'` injection) | `PARTIALLY IMPLEMENTED` |
| 29 | `PUT` | `/documents/:id/verify` | `documents.js:43-51` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` |, | `SEC-005`, self-verification allowed | `PARTIALLY IMPLEMENTED` |
| 30 | `PUT` | `/documents/:id/reject` | `documents.js:54-62` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` |, | `SEC-005` | `PARTIALLY IMPLEMENTED` |
| 31 | `DELETE` | `/documents/:id` | `documents.js:65-72` | `auth` | `employee` | `findOneAndDelete` (no 404) |, | Allows deleting verified compliance records | `PARTIALLY IMPLEMENTED` |
| 32 | `GET` | `/attendance` | `attendance.js:8-23` | `auth` | `employee` for emp; **NONE for admin/hr** | `Attendance.find(filter)` |, | `SEC-005`; UTC vs local midnight date filter mismatch (`L12`) | `PARTIALLY IMPLEMENTED` |
| 33 | `POST` | `/attendance` | `attendance.js:26-34` | `auth`, `admin,hr` | **NONE** | `Attendance.create(req.body)` |, | `SEC-005` (admin can mark attendance in other orgs) | `PARTIALLY IMPLEMENTED` |
| 34 | `GET` | `/attendance/today` | `attendance.js:37-51` | `auth` | `employee` | `Attendance.findOne({employee, date: today})` |, | Server local timezone dependency | `VERIFIED, STATIC SOURCE` |
| 35 | `POST` | `/attendance/clock-in` | `attendance.js:54-78` | `auth` | `employee`, `companyName` | `Attendance.create` | Global `io.emit` | Server timezone; `"24:xx"` midnight bug; `11000` race -> 500 | `PARTIALLY IMPLEMENTED` |
| 36 | `POST` | `/attendance/clock-out` | `attendance.js:81-108` | `auth` | `employee` | Updates `checkOut`, `hoursWorked` | Global `io.emit` | Overnight shift 404 / negative hours bug | `PARTIALLY IMPLEMENTED` |
| 37 | `PUT` | `/attendance/:id` | `attendance.js:111-119` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` (no `runValidators`) |, | `SEC-005`; doesn't recalculate `hoursWorked` | `PARTIALLY IMPLEMENTED` |
| 38 | `GET` | `/departments` | `departments.js:9-16` | `auth` | **NONE (all companies)** | `Department.find().sort({name:1})` |, | `SEC-005` (leaks all orgs' departments & budgets) | `PARTIALLY IMPLEMENTED` |
| 39 | `POST` | `/departments` | `departments.js:19-26` | `auth`, `admin` | **NONE** | `Department.create(req.body)` |, | `SEC-005`, global `Department.name` unique blocks 2 orgs from `"Engineering"` | `PARTIALLY IMPLEMENTED` |
| 40 | `PUT` | `/departments/:id` | `departments.js:29-37` | `auth`, `admin` | **NONE (cross-tenant)** | `findByIdAndUpdate` |, | `SEC-005` | `PARTIALLY IMPLEMENTED` |
| 41 | `DELETE` | `/departments/:id` | `departments.js:40-47` | `auth`, `admin` | **NONE (cross-tenant)** | `findByIdAndDelete` |, | `SEC-005`, no 404 | `PARTIALLY IMPLEMENTED` |
| 42 | `GET` | `/announcements` | `announcements.js:10-17` | `auth` | `companyName` | `Announcement.find({companyName})` |, | Seeded users (`''`) miss `'Paradigm Shift Inc.'` announcements | `VERIFIED, STATIC SOURCE` |
| 43 | `POST` | `/announcements` | `announcements.js:20-58` | `auth`, `admin,hr` | `companyName` | `Announcement.create` + `Notification.insertMany` | `io.to(companyName).emit` + Notifs | Omits `hr` from notifications; leaves `link: ''` | `VERIFIED, STATIC SOURCE` |
| 44 | `PUT` | `/announcements/:id` | `announcements.js:61-74` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` | `io.to(companyName).emit` | `SEC-005` (cross-tenant overwrite) | `PARTIALLY IMPLEMENTED` |
| 45 | `DELETE` | `/announcements/:id` | `announcements.js:77-89` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndDelete` (no 404) | `io.to(companyName).emit` | `SEC-005` (cross-tenant delete) | `PARTIALLY IMPLEMENTED` |
| 46 | `GET` | `/payslips` | `payslips.js:8-19` | `auth` | **BROKEN (`?employee=` overrides role)** | `Payslip.find(filter).populate(...)` |, | `SEC-004` (any employee reads any employee's payslips across all orgs!) | `PARTIALLY IMPLEMENTED` |
| 47 | `POST` | `/payslips` | `payslips.js:22-29` | `auth`, `admin,hr` | **NONE** | `Payslip.create(req.body)` |, | `SEC-005`, no `netPay` calculation/validation, no duplicate month check | `PARTIALLY IMPLEMENTED` |
| 48 | `PUT` | `/payslips/:id` | `payslips.js:32-40` | `auth`, `admin,hr` | **NONE (cross-tenant)** | `findByIdAndUpdate` |, | `SEC-005`, allows mutating `'paid'` payslips | `PARTIALLY IMPLEMENTED` |
| 49 | `GET` | `/notifications` | `notifications.js:8-16` | `auth` | `user: req.user._id` | `find().limit(50)` + `unreadCount` |, | Functional | `VERIFIED, STATIC SOURCE` |
| 50 | `PUT` | `/notifications/:id/read` | `notifications.js:19-26` | `auth` | **NONE (BOLA)** | `Notification.findByIdAndUpdate` |, | `SEC-010` (mark anyone's notification read) | `PARTIALLY IMPLEMENTED` |
| 51 | `PUT` | `/notifications/read-all` | `notifications.js:29-36` | `auth` | `user: req.user._id` | `Notification.updateMany` |, | Functional | `VERIFIED, STATIC SOURCE` |
| 52 | `DELETE` | `/notifications/:id` | `notifications.js:39-46` | `auth` | `user: req.user._id` | `findOneAndDelete` |, | Functional (no 404) | `VERIFIED, STATIC SOURCE` |
| 53 | `GET` | `/dashboard/stats` | `dashboard.js:13-69` | `auth` (**NO `authorize`**) | `companyName` | 8 counts + `User`/`Expense` aggregations |, | `SEC-010` (leaks `totalPayroll` & `expenseTotals` to employees) | `PARTIALLY IMPLEMENTED` |
| 54 | `GET` | `/meetings` | `meetings.js:8-18` | `auth` | `companyName` | `Meeting.find({companyName}).populate(...)` |, | Leaks private meeting links to non-participants | `PARTIALLY IMPLEMENTED` |
| 55 | `POST` | `/meetings` | `meetings.js:21-35` | `auth` | Sets `organizer`, `companyName` | `Meeting.create` | Global `io.emit` | Fails 500 for seeded users (`companyName: ''`) | `PARTIALLY IMPLEMENTED` |
| 56 | `PUT` | `/meetings/:id` | `meetings.js:38-53` | `auth` (**NO owner check**) | `companyName` only | `findOneAndUpdate` | Global `io.emit` | `SEC-010` (any employee edits any company meeting) | `PARTIALLY IMPLEMENTED` |
| 57 | `DELETE` | `/meetings/:id` | `meetings.js:56-67` | `auth` (**NO owner check**) | `companyName` only | `findOneAndDelete` | Global `io.emit` | `SEC-010` (any employee deletes any company meeting) | `PARTIALLY IMPLEMENTED` |
| 58 | `GET` | `/settings` | `settings.js:9-26` | `auth` | `companyName` | Finds or creates `CompanySettings` |, | Fails 400 for seeded users (`companyName:''`); `GET` mutates DB | `PARTIALLY IMPLEMENTED` |
| 59 | `PUT` | `/settings` | `settings.js:30-60` | `auth`, `admin` | `companyName` | Updates `theme`, `features`, `maintenanceMode` | `io.to(companyName).emit` | `SEC-015` (flags & maintenanceMode never enforced by backend) | `PARTIALLY IMPLEMENTED` |
| 60 | `GET` | `/workspace/notes` | `workspace.js:11-18` | `auth` | `userId: req.user._id` | `WorkspaceNote.find` |, | Functional | `VERIFIED, STATIC SOURCE` |
| 61 | `POST` | `/workspace/notes` | `workspace.js:21-37` | `auth` | `userId: req.user._id` | `WorkspaceNote.create` |, | Functional | `VERIFIED, STATIC SOURCE` |
| 62 | `PUT` | `/workspace/notes/:id` | `workspace.js:40-54` | `auth` | `userId: req.user._id` | `findOneAndUpdate(..., req.body)` |, | `req.body` allows overwriting `userId` | `PARTIALLY IMPLEMENTED` |
| 63 | `DELETE` | `/workspace/notes/:id` | `workspace.js:57-66` | `auth` | `userId: req.user._id` | `findOneAndDelete` |, | Functional | `VERIFIED, STATIC SOURCE` |
| 64 | `GET` | `/workspace/messages` | `workspace.js:71-85` | `auth` | `companyName` | `Message.find().sort({createdAt:1}).limit(100)` |, | Sorts ascending before `.limit(100)` -> hides messages >100 | `PARTIALLY IMPLEMENTED` |

---

## 3. Phantom Endpoints (Documented in `README.md` or Called by Frontend, Missing in Backend)

| Phantom / Broken Endpoint | Referenced In | Backend Status |
|---|---|---|
| `POST /api/auth/firebase`, `POST /api/auth/logout` | `README.md:607,610` | `NOT IMPLEMENTED` |
| `POST /api/auth/refresh` | `README.md:609`, `frontend-employee/src/services/api.js:69` | `NOT IMPLEMENTED` (returns 404) |
| `POST/GET/PATCH /api/proofs/*` | `README.md:664-666` | `NOT IMPLEMENTED` (`SubmitProof.jsx` uses `/documents`) |
| `GET/POST /api/payroll/runs/*`, `/api/payslips/me`, `/api/payslips/:id/download` | `README.md:681-685` | `NOT IMPLEMENTED` |
| `GET /api/analytics`, `GET /api/reports/*` | `README.md:701-705` | `NOT IMPLEMENTED` |
| `GET /api/leaves/my-requests`, `POST /api/leaves/request` | `frontend-employee/src/pages/LeaveManagement.jsx:46,59` | `NOT IMPLEMENTED` (returns 404) |
