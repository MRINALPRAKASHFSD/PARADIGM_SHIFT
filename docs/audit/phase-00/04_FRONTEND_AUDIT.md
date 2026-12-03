# PARADIGM SHIFT, Frontend Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `04_FRONTEND_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Scope** | `frontend-employee/`, `frontend-admin/`, and legacy root `src/` |

---

## 1. Cross-Portal Architectural & Storage Findings

1. **Insecure Token & PII Retention (`localStorage`)**: `frontend-employee` stores `token`, `refresh_token`, `auth-storage`, and `employee-data` in `localStorage`. `frontend-admin` shares the **same origin** (`/admin` vs `/`) and stores `admin-auth-storage` in `localStorage`. An employee can copy their JWT into `admin-auth-storage` and access `frontend-admin` (`SEC-013`).
2. **Critical Cross-User Data Leak (`frontend-employee/src/store/dataStore.js:25,28,266-269`)**: `persist` has **no `partialize`**, so `_loaded: true` is saved to `localStorage['employee-data']`. On reload or user switch (since `authStore.logout()` never clears `employee-data`), `fetchAll()` returns early without fetching the new user's data.
3. **Missing `payslips` Initial State (`dataStore.js:14-25`)**: `payslips` is omitted from initial state, causing `Payslips.jsx:15` (`payslips.filter(...)`) to throw `TypeError` before `fetchAll()` completes.
4. **Refresh Token Broken Loop (`frontend-employee/src/services/api.js:63-86`)**: `Login.jsx:54,70` and `Register.jsx:68,84` omit `refreshToken` when calling `setUser()`, and `POST /api/auth/refresh` does not exist on the backend.
5. **`frontend-admin` Routing Escape (`frontend-admin/src/App.jsx:49`)**: `<Router>` omits `basename="/admin"` despite `vite.config.js:7` (`base: '/admin/'`). Combined with `window.location.href = action.route` in `Dashboard.jsx:117` and `window.location.href = '/'` in `api.js:39`, admins are ejected out of `/admin` into the Employee Portal.
6. **Feature Flags Only Hide Sidebar (`Layout.jsx:57-68`)**: Direct URL navigation and `Dashboard.jsx:165-174` Quick Access cards bypass disabled features.

---

## 2. `frontend-employee/` Route & Page Inventory (`frontend-employee/src/App.jsx:92-156`)

| Route | Component (`pages/`) | Guard | API / Store | Functional Status | Critical Defects & Mock Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/`, `/landing` | `LandingPage.jsx` | Public | Local `darkMode` | `PARTIALLY IMPLEMENTED` | Hardcoded stats (`10K+`, `99%`); `"Login to Dashboard"` (`L233`) navigates to `/` (self-loop). |
| `/login` | `Login.jsx` | Public | `POST /auth/login`, `/auth/google` | `PARTIALLY IMPLEMENTED` | Drops `refreshToken`; `rememberMe` ignored; `"Forgot password?"` fake alert (`L174`); Apple stub. |
| `/register` | `Register.jsx` | Public | `POST /auth/register`, `/auth/google` | `PARTIALLY IMPLEMENTED` | `"Log in"` navigates to `/` instead of `/login`; drops `refreshToken`; `"Terms"` uses `alert()`. |
| `/profile-setup` | `ProfileSetup.jsx` | **NONE (Bug)** | Calls `updateProfile` | **Broken (`CRASH`)** | Unprotected route; calls `useAuthStore.updateProfile` (`L19,61`) which does not exist (`updateUser` only). |
| `/dashboard` | `Dashboard.jsx` | `Layout` | `dataStore.fetchAll()`, `ClockWidget` | `PARTIALLY IMPLEMENTED` | Hardcoded `TEAM_MEMBERS` (`L26-33`), `Day Streak: 5` (`L146`), `max` leaves; Quick Access bypasses feature flags. |
| `/workspace` | `Workspace.jsx` | `Layout` | Notes API, Socket chat | `PARTIALLY IMPLEMENTED` | `PriorityTasksWidget` filters `'in-progress'` vs `'inProgress'` & `new Date(Infinity)` sort bug; `RecentDocsWidget` crashes `/documents`; `SpotifyWidget` fake visualizer; `FocusTimer` local-only. |
| `/teams` | `Teams.jsx` | `Layout` | Raw `axios` `/api/departments`, `/api/employees` | **Broken** | Raw `axios` omits JWT & fails without Vite proxy (`L21-22`); rogue `io()` socket (`L35`). |
| `/tasks` | `Tasks.jsx` | `Layout` | `useDataStore` (`/tasks`) | `PARTIALLY IMPLEMENTED` | **All Create/View/Edit modals missing (`L252`)**; `"My Tasks"` hardcoded to `'Rajesh Kumar'` (`L40`); `toggleSubtask` unpersisted. |
| `/time-tracker` | `TimeTracker.jsx` | `Layout` | Local `useDataStore` only | `PARTIALLY IMPLEMENTED` | **Zero backend persistence**; timer resets on route change; hardcoded `PROJECTS` & Thursday insight. |
| `/submit-proof` | `SubmitProof.jsx` | `Layout` | `POST /documents` | `PARTIALLY IMPLEMENTED` | Never uploads file bytes (`blob:` preview only, `L81`); Eye/Download buttons have no `onClick` (`L333-338`). |
| `/reports` | `Reports.jsx` | `Layout` | None | `NOT IMPLEMENTED` (Mock) | 100% static `STATIC_*` constants; `Week/Month/Year`, `Filter`, `Download` all dead. |
| `/analytics` | `Analytics.jsx` | `Layout` | Reads `useDataStore` | `PARTIALLY IMPLEMENTED` | `timeRange` buttons unused; hardcoded `96%` Quality Score & skills; `"Export Detailed PDF"` dead (`L269`). |
| `/settings` | `Settings.jsx` | `Layout` | `PUT /auth/me` | `PARTIALLY IMPLEMENTED` | **3 of 7 tabs render blank (`L104-106`)**; Security & Alerts tabs have no Save; error banner shows `"System Updated Successfully"` (`L168-171`). |
| `/notifications` | `Notifications.jsx` | `Layout` | `useDataStore` | `VERIFIED, STATIC SOURCE` | Functional read/read-all/delete; `"Alert Archive"` link (`L178`) dead. |
| `/leave` | `LeaveManagement.jsx` | `Layout` | `GET /leaves/my-requests`, `POST /leaves/request` | **Broken (`404`)** | Calls endpoints that do not exist on backend; hardcoded `balances` (`L26-31`); no cancel UI. |
| `/payslips` | `Payslips.jsx` | `Layout` | `useDataStore.payslips` | `PARTIALLY IMPLEMENTED` | Crashes if `payslips` `undefined` (`L15`); `.txt` download hardcodes `Rajesh Kumar` (`L29-32`); dead sidebar links. |
| `/expenses` | `Expenses.jsx` | `Layout` | `useDataStore` (`/expenses`) | `VERIFIED, STATIC SOURCE` | Functional CRUD; unguarded `statusConfig[expense.status]` (`L106`); no receipt upload. |
| `/documents` | `Documents.jsx` | `Layout` | `useDataStore` (`/documents`) | **Broken** | Upload modal has **no `<input type="file">`** (`fileName` always `''` -> aborts `L39`); crashes if `fileName` missing (`L33`); View/Download dead. |
| `/profile` | `Profile.jsx` | `Layout` | `useAuthStore(user)` | `NOT IMPLEMENTED` (Mock) | 95% hardcoded stats/skills; `"Edit"`/`"Save"` button (`L66`) renders zero inputs and persists nothing. |
| `/calendar` | `Calendar.jsx` | `Layout` | None | `NOT IMPLEMENTED` (Mock) | Unreachable from Sidebar; 100% hardcoded recurring mock events. |
| `/meetings` | `Meetings.jsx` | `Layout` | `/meetings` API | `VERIFIED, STATIC SOURCE` | Functional list/create/delete; any employee can delete any meeting. |

---

## 3. `frontend-admin/` Route & Component Inventory (`frontend-admin/src/App.jsx:51-83`)

| Route | Component (`components/`) | API / Store | Functional Status | Critical Defects & Mock Data |
| :--- | :--- | :--- | :--- | :--- |
| `/` (unauth) | `Login.jsx` | `POST /auth/login` | `PARTIALLY IMPLEMENTED` | Client-side role check only (`firebase.js:20`); Google button always errors; shows demo passwords (`L192-195`). |
| `/dashboard` | `Dashboard.jsx` | `useDataStore` | `PARTIALLY IMPLEMENTED` | `presentToday` always `0` & `activities` always fallback mock due to duplicate `dashboardStats` key (`dataStore.js:47,95`); `window.location.href` breaks `/admin` (`L117`). |
| `/employees` | `Employees.jsx` | `useDataStore` | `VERIFIED, STATIC SOURCE` | Filter tabs omit `'Engineering'` & `'Design'` (`L14`); `selectedEmployee` unused; `₹NaNL` if salary missing. |
| `/employees/add`, `/edit/:id` | `EmployeeForm.jsx` | `POST/PUT /employees` | `PARTIALLY IMPLEMENTED` | Dept dropdown omits `'Engineering'`, `'Design'`, `'R&D'`, `'Legal'` (`L45`); uses `alert()`; white card with dark-mode inputs. |
| `/leaves` | `LeaveManagement.jsx` | `useDataStore` | `VERIFIED, STATIC SOURCE` | Functional approve/reject; missing dots in `.stat-pill approved` CSS (`L48-49`). |
| `/attendance` | `AttendanceReport.jsx` | None | `NOT IMPLEMENTED` (Mock) | Ignores `dataStore.attendance`; 10 hardcoded rows; leaks global `table`/`thead` CSS across app! |
| `/reports` | `Reports.jsx` | None | `NOT IMPLEMENTED` (Mock) | 100% static; all 6 Generate & 4 Download buttons have zero `onClick` handlers. |
| `/payroll` | `Payroll.jsx` | None | `NOT IMPLEMENTED` (Mock) | Ignores `/api/payslips`; 6 hardcoded rows; `Process All Pending`, `View`, `Download` all dead. |
| `/departments` | `Departments.jsx` | None | `NOT IMPLEMENTED` (Mock) | Ignores `dataStore.departments`; `Add`, `View`, `Edit` buttons all dead. |
| `/announcements` | `Announcements.jsx` | `useDataStore` | `PARTIALLY IMPLEMENTED` | Renders `NaN` total views (`L78`); `'High'` vs `'high'` always `0`; Share/Edit buttons dead. |
| `/expense-approvals` | `ExpenseApprovals.jsx` | `useDataStore` | `PARTIALLY IMPLEMENTED` | Status counters compare `'Pending'` vs `'pending'` -> always `(0)`; `Export CSV` button dead (`L54`). |
| `/document-verification` | `DocumentVerification.jsx` | `useDataStore` | `PARTIALLY IMPLEMENTED` | Reads `docName`/`dept`/`empId` instead of `name`/`department` -> search broken; Download button dead. |
| `/task-assignment` | `TaskAssignment.jsx` | `useDataStore` | `PARTIALLY IMPLEMENTED` | `"Done"` filter compares `'completed' === 'done'` -> always empty (`L82`); missing `'review'` status option. |
| `/settings` | `CompanySettings.jsx` | `GET/PUT /settings` | **Broken for Seeded Admin** | Seeded admin (`companyName: ''`) gets `400` -> infinite spinner (`L43`)! `frontend-admin` ignores `theme` & `maintenanceMode`. |

---

## 4. Legacy Root `src/` Summary (`src/App.jsx:40-113`)
100% static prototype with **0 backend data fetching**, fatal `setUser` crash on login/register (`src/store/authStore.js` mismatch), `DashboardPro.css` casing bug, `TimeTracker.jsx:70-79` interval leak (Pause never stops timer), and `alert()`-only Settings. **Must be retired immediately.**
