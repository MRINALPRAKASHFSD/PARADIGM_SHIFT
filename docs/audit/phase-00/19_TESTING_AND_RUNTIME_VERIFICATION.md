# PARADIGM SHIFT, Testing and Runtime Verification

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `19_TESTING_AND_RUNTIME_VERIFICATION` |
| **Testing Maturity** | `0, Not Implemented` (`0` unit/integration/API/E2E tests exist) |

---

## 1. Existing Test & Script Inventory

- **Test Frameworks / Suites**: **NONE (`NOT IMPLEMENTED`)**. Zero `*.test.*` or `*.spec.*` files exist; zero `"test"` scripts exist in any of the 4 `package.json` files.
- **Ad-Hoc Scripts Found (`2`)**:
  1. `test-workspace.js` (`L1-21`): Unmaintained Puppeteer smoke script logging into `/login` with hardcoded `rajesh.kumar@paradigmshift.com` / `password123` and visiting `/workspace`. Uses CommonJS `require('puppeteer')` in an `"type": "module"` root without `puppeteer` installed (`ReferenceError` + `ERR_MODULE_NOT_FOUND`).
  2. `backend/scratch.js` (`L1-30`): Manual `axios` script hitting `http://localhost:5050/api/auth/register` and `setup-company`; `axios` is not declared in `backend/package.json`.

---

## 2. Safe Runtime Verification Results (`VERIFIED, RUNTIME`)

| Exact Command | Working Dir | Purpose | Exit | Result | Duration | Output / Blocker |
|---|---|---|---|---|---|---|
| `node --check <35 .js files>` | Repo root | Syntax check `dev-runner.js`, `test-workspace.js`, all 33 `backend/**/*.js` | `0` | **PASS** | `0.751s` | `Checked 35 JS files in 0.751s. Failures: 0`. (Syntax-only; no runtime execution) |
| `npm run lint` | `.` (root) | Root ESLint check | `127` | **BLOCKED** | `0.124s` | `sh: eslint: command not found` (`node_modules` absent; Phase 0 forbids `npm install`) |
| `npm run build` | `.` (root) | Root Vite build | `127` | **BLOCKED** | `0.083s` | `sh: vite: command not found` (`node_modules` absent) |
| `npm run lint` | `frontend-employee` | Employee ESLint check | `127` | **BLOCKED** | `0.089s` | `sh: eslint: command not found` (`node_modules` absent) |
| `npm run build` | `frontend-employee` | Employee Vite build | `127` | **BLOCKED** | `0.083s` | `sh: vite: command not found` (`node_modules` absent) |
| `npm run lint` | `frontend-admin` | Admin ESLint check | `127` | **BLOCKED** | `0.080s` | `sh: eslint: command not found` (`node_modules` absent) |
| `npm run build` | `frontend-admin` | Admin Vite build | `127` | **BLOCKED** | `0.082s` | `sh: vite: command not found` (`node_modules` absent) |
| `npm test` | `backend` | Backend test check | `1` | **FAIL** | `0.077s` | `Missing script: "test"` |
| TCP port probe (`27017,5432,5050,5173,5174`) | Repo root | Check local DB/servers | `0` | **PASS** | `<0.5s` | All 5 ports closed (`open=False`) |
| `npm audit --package-lock-only --json` | `.` (root) | Lockfile CVE audit | `0` | **BLOCKED** | `<1s` | `403 Forbidden` on `registry.npmjs.org` (sandbox network policy) |

### Static Lint & Build Defects Identified by Code Inspection (`VERIFIED, STATIC SOURCE`)
Even once `node_modules` are installed in Phase 1:
- `frontend-admin/src/components/Dashboard.jsx:19`: unused `isDarkMode` (`no-unused-vars`).
- `frontend-admin/src/components/Employees.jsx:3,12`: unused `Eye`, `Calendar`, `selectedEmployee`, `setSelectedEmployee`.
- `frontend-admin/src/store/dataStore.js:47,95,184`: duplicate `dashboardStats` key (`no-dupe-keys`) + unused `res`.
- `frontend-employee/src/components/CompanySetupModal.jsx:3`: unused `Key` import.
- Root `src/pages/Dashboard.jsx:18`: `./DashboardPro.css` fails case-sensitive Linux builds (`Dashboardpro.css`).

No code coverage is claimed (no coverage tool exists).
