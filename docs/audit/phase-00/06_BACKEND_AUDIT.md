# PARADIGM SHIFT, Backend Engineering Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `06_BACKEND_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Scope** | `backend/server.js`, `backend/middleware/auth.js`, `backend/seed.js`, `backend/scratch.js`, 15 `backend/routes/*.js`, 14 `backend/models/*.js` |

---

## 1. Architecture & Separation of Concerns

`backend/` is a **CommonJS Express 5 + Mongoose 9 monolith** (`backend/package.json:6`) with **flat route handlers**:
- **Missing Layers**: Zero controllers, zero domain services, zero repository abstractions, zero DTOs, zero schema validation library (`zod`/`joi`), and zero Dependency Injection container. Every route file imports Mongoose models directly and executes inline queries + business mutations inside `async (req, res)` handlers.
- **Validation Strategy**: Relies almost exclusively on Mongoose schema validation on `.create()`, and **omits `{ runValidators: true }` on 11 of 13 `findByIdAndUpdate` / `findOneAndUpdate` calls** (only `PUT /auth/me` and `PUT /employees/:id` enable it). Almost all `POST` and `PUT` handlers pass raw `req.body` or `...req.body` directly into Mongoose (`SEC-009`, `SEC-017`).
- **Error Handling**: Every route wraps logic in `try/catch` and returns `res.status(500).json({ error: err.message })`, leaking internal Mongoose/MongoDB error strings to clients. Global error middleware (`server.js:133-136`) does the same (`SEC-023`).
- **Transaction Management**: **Zero** usage of `mongoose.startSession()` or ACID transactions, multi-document mutations (e.g., leave approval deducting `User.leaveBalances` + updating `Leave.status` in `leaves.js:45-67`, or announcement creation + bulk `Notification.insertMany` in `announcements.js:24-48`) are non-atomic.
- **API Versioning & Documentation**: No `/api/v1` prefix, no OpenAPI/Swagger spec, and `README.md` API docs contradict actual routes (`07_API_ENDPOINT_INVENTORY.md`).
- **Background Jobs**: **None**. Reminders (`Task.reminderDate` / `isReminderSent`) rely on client-side polling (`ReminderEngine.jsx`), and no async queue exists for payroll runs, CSV/PDF exports, email delivery, or malware scanning.
- **Hardcoded Config & Deployment Conflict**:
  - `server.js:99`: `const rp = process.env.NODE_ENV === 'production' ? '' : '/api';` strips `/api` in production for Vercel `experimentalServices`, **breaking `render.yaml` (`NODE_ENV: production`)**.
  - `server.js:60`: Global `express.json({ limit: '10mb' })` applies to unauthenticated auth routes.
  - `server.js:62`: `morgan('dev')` runs unconditionally in production.
  - `backend/routes/employees.js:49`: Hardcodes `'Welcome@123'` for all admin-created employees.
  - `backend/routes/expenses.js:37`: Hardcodes `EXP-2026-...` receipt prefix.

---

## 2. Scalability, Concurrency & Performance Bottlenecks

1. **Thundering Herd on `DATA_UPDATED`**: Nearly every mutation emits `io.emit('DATA_UPDATED')` globally (`auth.js:38,96`, `employees.js:62,92,104`, `tasks.js:29,45,56`, `leaves.js:30,69,81,94`, `expenses.js:39,51,63,74`, `attendance.js:73,103`, `meetings.js:29,47,61`), causing **every connected browser across all tenants** to fire 9 parallel `GET` requests (`dataStore.fetchAll(true)`).
2. **Zero Pagination**: 62 of 64 endpoints return unbounded `.find()` arrays.
3. **Zero Secondary Indexes**: None of the 14 models index `companyName`, `employee`, `assignee`, `status`, or `createdAt` (`08_DATABASE_AUDIT.md`).
4. **Race Conditions**:
   - `EMPxxx` ID generation (`auth.js:19-25,77-83`, `employees.js:37-43`) queries `lastUser` then inserts, non-atomic and collides immediately after `seed.js` `insertMany` (identical `createdAt`).
   - `Expense` receipt numbers (`expenses.js:31,37`) use `countDocuments() + 1`, races and duplicates after deletions.
   - `Leave` balance deduction (`leaves.js:56-59`) is read-modify-write without atomic `$inc` or transactions.
   - `GET /api/settings` (`settings.js:16-20`) auto-creates `CompanySettings` on `GET`, racing on unique `companyName` (`E11000`).

---

## 3. End-to-End Request Traces

1. **Employee Creation (`POST /api/employees`)**: `frontend-admin/EmployeeForm.jsx:86` -> `api.js` (Bearer token) -> `auth` + `authorize('admin','hr')` -> `employees.js:29-70` computes `EMPxxx` -> `User.create({ ..., password: 'Welcome@123' })` (**omits `companyName`!**) -> `201` -> global `io.emit('DATA_UPDATED')`.
2. **Leave Application & Approval**: `frontend-employee/LeaveManagement.jsx:59` posts to `/api/leaves/request` (**404 Not Found!**). If called via `dataStore.applyLeave` (`POST /api/leaves`), `leaves.js:23-35` creates `Leave` without `companyName` and allows `req.body.status = 'approved'`. Approval (`PUT /api/leaves/:id/approve`) lacks `companyName` check, deducts `casual` for WFH/Maternity, and skips deduction if balance < days.
3. **Attendance Clock-In/Out**: `ClockWidget.jsx:43,59` -> `POST /api/attendance/clock-in` (`attendance.js:54-78`) uses server-local `today.setHours(0,0,0,0)` and `toLocaleTimeString('en-US', { hour12: false })` -> `clock-out` (`L81-108`) fails with 404 on overnight shifts or writes negative `hoursWorked`.
4. **Workspace Chat**: `PeerChat.jsx:32` -> `socket.emit('chatMessage', data)` -> `server.js:33-51` trusts client `senderId` and `companyName` -> `Message.create` -> `io.to(companyName).emit('newMessage')`. Reloading fetches `GET /api/workspace/messages` (`workspace.js:78-80`) which sorts `createdAt: 1` **before** `.limit(100)`, hiding messages >100!
