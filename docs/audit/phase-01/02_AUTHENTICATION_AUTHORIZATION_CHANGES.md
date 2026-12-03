# PARADIGM SHIFT, Phase 1 Authentication & Authorization Changes

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_02_AUTHENTICATION_AUTHORIZATION_CHANGES` |
| **Modified Files** | `backend/middleware/auth.js`, `backend/routes/auth.js`, `backend/routes/employees.js`, `backend/routes/dashboard.js`, `backend/routes/tasks.js`, `backend/routes/meetings.js`, `backend/routes/notifications.js`, `backend/utils/securityPolicy.js`, `backend/utils/validation.js` |

---

## 1. Authentication Containment
1. **Unverified Google OAuth Disabled (`SEC-001`)**: `POST /api/auth/google` in `backend/routes/auth.js` now returns `403` (`'Google authentication is temporarily unavailable pending server-side identity token verification.'`). Frontend Google buttons and Firebase SDK initialization in `frontend-employee/src/config/firebase.js`, `src/config/firebase.js`, `Login.jsx`, `Register.jsx`, and `frontend-admin/src/components/Login.jsx` are disabled.
2. **Public Self-Registration Disabled (`SEC-002`)**: `POST /api/auth/register` now returns `403` until invitation-based organization onboarding is implemented in Phase 3.
3. **Self-Service Company Joining Disabled (`SEC-008`)**: `POST /api/auth/setup-company` now returns `403`.
4. **Hardened Login & JWT Middleware (`SEC-012`, `SEC-016`)**:
   - `POST /api/auth/login` validates `email` (`validateEmail`) and `password` (`validatePassword`) as strict bounded strings (rejecting `$ne` / array NoSQL operators), rejects `user.status !== 'Active'`, and returns generic `401` errors.
   - `auth` middleware (`backend/middleware/auth.js`) fails closed (`503`) if `JWT_SECRET` is missing, restricts `jwt.verify` to `{ algorithms: ['HS256'] }`, validates `ObjectId`, and rejects `user.status !== 'Active'` (`403`).
   - Default JWT TTL bounded to `'1h'` via `getBoundedJwtExpiresIn` (`backend/utils/startupConfig.js`).
5. **Profile Update Allowlist (`SEC-009`, `SEC-018`)**: `PUT /api/auth/me` uses `sanitizeProfileUpdate` (13 safe fields only, blocking `role`, `companyName`, `leaveBalances`, `salary`, `email`, `status`) and requires verified `currentPassword` for password changes.

---

## 2. Authorization Containment
- **Employees (`backend/routes/employees.js`)**: `GET /` projects safe directory fields only (`projectEmployeeDirectory`) for `employee` callers; `POST /` is disabled (`501`) to eliminate `'Welcome@123'`; `GET /:id` enforces `canAccessEmployeeRecord`; `PUT /:id` uses `sanitizeEmployeeUpdate` (blocking `hr -> admin` escalation); `DELETE /:id` performs controlled deactivation (`status: 'Inactive'`) instead of hard deletion.
- **Dashboard (`backend/routes/dashboard.js`)**: `GET /stats` now requires `authorize('admin', 'hr')`.
- **Tasks (`backend/routes/tasks.js`)**: `POST` and `DELETE` require `authorize('admin', 'hr')`; `PUT` restricts employees to `status`/`subtasks` on their own assigned tasks.
- **Meetings (`backend/routes/meetings.js`)**: `PUT` and `DELETE` require organizer or `admin`/`hr` role.
- **Notifications (`backend/routes/notifications.js`)**: `PUT /:id/read` enforces `user: req.user._id` ownership.
