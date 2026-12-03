# PARADIGM SHIFT, Phase 1 Frontend & Legacy Feature Containment

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_06_FRONTEND_AND_LEGACY_FEATURE_CONTAINMENT` |

---

## 1. Frontend Security Alignment

1. **Disabled Unverified Google Auth & Public Registration**:
   - `frontend-employee/src/config/firebase.js` & `src/config/firebase.js`: Removed Firebase client SDK initialization/API key usage; `signInWithGooglePlatform`, `registerWithEmail`, and `resetPassword` return explicit unavailable errors.
   - `frontend-employee/src/pages/Login.jsx`, `Register.jsx`, and `frontend-admin/src/components/Login.jsx`: Disabled Google login buttons and public registration submit button.
2. **Session & Cache Clearing (`SEC-013`)**:
   - `frontend-employee/src/store/dataStore.js`: Added `partialize: (state) => ({ timeEntries: state.timeEntries })` so `_loaded: true` and sensitive employee records (`payslips`, `expenses`, `documents`, `messages`) are no longer persisted across sessions; initialized `payslips: []`; added `resetStore()`.
   - `frontend-employee/src/store/authStore.js` & `Layout.jsx`: `logout` clears `employee-data`, calls `resetStore()`, and disconnects `socket`.
   - `frontend-employee/src/services/api.js`: Removed broken `POST /auth/refresh` retry loop; clears storage on `401` (except `/auth/login` errors).
3. **Socket & Route Alignment**:
   - `frontend-employee/src/services/socket.js` & `frontend-admin/src/services/socket.js`: Changed `autoConnect: false` and attached JWT token via `auth` callback.
   - `frontend-employee/src/App.jsx`: Connected socket only when authenticated, re-emits `joinCompanyRoom` on reconnect, guarded `/profile-setup` and `<ReminderEngine />` behind `isAuthenticated`.
   - `frontend-employee/src/pages/Teams.jsx`: Replaced raw `axios` & rogue `io()` with authenticated `api` and shared `socket`.
   - `frontend-employee/src/components/CompanySetupModal.jsx`: Replaced unverified `setup-company` form with disabled notice and a working **Sign Out** button so users without `companyName` are never trapped.
   - `frontend-admin/src/App.jsx` & `services/api.js`: Added `basename="/admin"`, enforced `role === 'admin' || role === 'hr'` in `ProtectedRoute`, added `joinCompanyRoom` on socket connect, and fixed `401` redirect to `'/admin/'`.
4. **Residual Client Risk**: Access JWTs remain in `localStorage` in this legacy build (`HttpOnly` cookie + CSRF migration deferred to Phase 3).

---

## 2. Legacy Feature Containment Decisions

| Legacy Feature | Phase 1 Decision | Target Replacement Phase |
|---|---|---|
| Google OAuth login & Public Registration | **Temporarily Disabled** (`403` + UI disabled) | Phase 3 (Verified OIDC + Invite Onboarding) |
| Self-service Company Join (`setup-company`) | **Temporarily Disabled** (`403` + Modal Sign Out) | Phase 3 (Organization Provisioning & Invites) |
| Admin Employee Creation (`Welcome@123`) | **Temporarily Disabled** (`501`) | Phase 3 / Phase 13 |
| Payroll Mutations (`POST`/`PUT /payslips`) | **Temporarily Disabled** (`501`) | Phase 14 (Payroll Engine) |
| Metadata-Only Document Upload (`POST /documents`) | **Temporarily Disabled** (`501`) | Phase 6 / Phase 11 (S3/R2 + ClamAV) |
| Employee `DELETE` | **Converted to Controlled Deactivation** (`status: 'Inactive'`) | Phase 13 (Offboarding Lifecycle) |
| Static Mock Pages (`Payroll`, `Reports`, `AttendanceReport`, `Departments`, `Calendar`, `Profile`) | **Preserved as Legacy UI (no new features)** | Phases 7, 13, 14 |
