# PARADIGM SHIFT, Phase 1 Changed Files Register

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_10_CHANGED_FILES_REGISTER` |
| **Modified Tracked Files** | `36` |
| **New Code / Test Files** | `7` (`3` backend utils + `4` test files) |
| **New Phase 1 Audit Docs** | `17` files in `docs/audit/phase-01/` |

---

## 1. Modified Tracked Application & Config Files (`36` Files)

| File | Rationale |
|---|---|
| `backend/middleware/auth.js` | Fail-closed `JWT_SECRET`, `HS256` lock, `Active` status check, `requireCompanyContext`, `requireFeature` |
| `backend/routes/auth.js` | Disable `/register`, `/google`, `/setup-company`; validate login; allowlist `/me` + `currentPassword` check |
| `backend/routes/employees.js` | Tenant scoping, directory projection, disable `POST` (`Welcome@123`), allowlist `PUT`, deactivate on `DELETE` |
| `backend/routes/payslips.js` | Lock `employee: req.user._id` (`SEC-004`), org scope, disable `POST`/`PUT` (`501`) |
| `backend/routes/dashboard.js` | Add `authorize('admin','hr')` + `requireCompanyContext` |
| `backend/routes/tasks.js` | Add `authorize('admin','hr')` on `POST`/`DELETE`, assignee-only `PUT`, org validation |
| `backend/routes/leaves.js` | Org scoping, allowlists, positive `days`, prevent self-approval & insufficient-balance free leave |
| `backend/routes/expenses.js` | Org scoping, allowlists, positive `amount`, prevent self-approval & deleting processed claims |
| `backend/routes/documents.js` | Disable metadata-only `POST` (`501`), org scoping, block deleting `verified` docs |
| `backend/routes/attendance.js` | Org scoping, validated queries/updates, prevent negative hours |
| `backend/routes/departments.js` | Org scoping, allowlisted fields, `ObjectId` checks |
| `backend/routes/announcements.js` | Org scoping on `PUT`/`DELETE`, validated fields, room-scoped `io.to(companyName)` |
| `backend/routes/meetings.js` | Org scoping, participant org validation, organizer/admin check on `PUT`/`DELETE` |
| `backend/routes/notifications.js` | Ownership check on `PUT /:id/read`, `ObjectId` validation |
| `backend/routes/settings.js` | Org scoping, strict `theme`/`features`/`maintenanceMode` validation |
| `backend/routes/workspace.js` | Allowlisted notes `PUT`, fix `GET /messages` sort order, add `POST /messages` REST fallback |
| `backend/server.js` | JWT Socket.IO auth, exact CORS allowlist, `express-rate-limit`, `1mb` JSON limit, `503` readiness, disable prod `MongoMemoryServer` & auto-seed |
| `backend/seed.js` | Refuse prod execution, require `ALLOW_SEED=true`, add `companyName` to seeded users |
| `frontend-employee/src/config/firebase.js` | Remove hardcoded Firebase init & disable Google/register/resetPassword stubs |
| `frontend-employee/src/store/authStore.js` | Clear `employee-data` on logout |
| `frontend-employee/src/store/dataStore.js` | Exclude `_loaded` from persist, init `payslips: []`, add `resetStore()` |
| `frontend-employee/src/services/api.js` | Remove broken `/auth/refresh` loop, clear `employee-data` on 401 |
| `frontend-employee/src/services/socket.js` | `autoConnect: false`, attach JWT token in `auth` |
| `frontend-employee/src/App.jsx` | Connect socket only when auth, re-join room, guard `/profile-setup` & `<ReminderEngine />` |
| `frontend-employee/src/components/CompanySetupModal.jsx` | Disable unverified org join form, add Sign Out button |
| `frontend-employee/src/components/Layout.jsx` | Call `resetStore()` & `socket.disconnect()` on logout |
| `frontend-employee/src/pages/Login.jsx` | Disable Google button & fake reset message |
| `frontend-employee/src/pages/Register.jsx` | Disable public registration submit & Google button |
| `frontend-employee/src/pages/Teams.jsx` | Use authenticated `api` and shared `socket` |
| `frontend-admin/src/App.jsx` | Add `basename="/admin"`, enforce `admin`/`hr` role in `ProtectedRoute`, join socket room |
| `frontend-admin/src/components/Login.jsx` | Disable Google login button |
| `frontend-admin/src/services/api.js` | Fix `127.0.0.1` + `VITE_API_URL`, redirect 401 to `'/admin/'` |
| `frontend-admin/src/services/socket.js` | `autoConnect: false`, attach JWT from `admin-auth-storage` |
| `src/config/firebase.js` | Disable legacy root Google/Firebase auth & remove hardcoded key usage |
| `.github/workflows/ethicalcheck.yml` | Replace external demo API scan with native Node syntax + `node --test` workflow |
| `README.md` | Remove false production claims; document Phase 1 containment accurately |

---

## 2. New Source & Test Files Added (`7` Files)
- `backend/utils/validation.js`, `backend/utils/securityPolicy.js`, `backend/utils/startupConfig.js`
- `tests/helpers/fixtures.js`, `tests/security/auth_and_input.test.js`, `tests/security/authorization_and_tenancy.test.js`, `tests/unit/startup_and_database_safety.test.js`
