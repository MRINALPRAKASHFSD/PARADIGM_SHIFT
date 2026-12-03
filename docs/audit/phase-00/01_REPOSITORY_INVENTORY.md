# PARADIGM SHIFT, Repository Inventory

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `01_REPOSITORY_INVENTORY` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` / `VERIFIED, RUNTIME` |
| **Repository Root** | `/Users/mrinalprakash/Library/Mobile Documents/com~apple~CloudDocs/PARADIGM_SHIFT` |
| **Commit SHA** | `807f5f269a3d75fd0882f0d40997d448ba3c9ecd` (`main`) |

---

## 1. Top-Level Directory & File Breakdown

Measured via `git ls-files` (`VERIFIED, RUNTIME`): **254 tracked files**, **0 untracked files** at baseline.

| Top-Level Directory | File Count | Primary Contents | Role / Status |
| :--- | ---: | :--- | :--- |
| `frontend-employee/` | 88 | Employee Portal React 19 + Vite SPA (`src/`, `public/`, configs) | **Authoritative** employee frontend (`vercel.json:12-16`) |
| `frontend-admin/` | 62 | Admin Console React 19 + Vite SPA (`src/`, `public/`, configs) | **Authoritative** admin frontend (`vercel.json:7-11`) |
| `src/` | 45 | Stale, broken duplicate of `frontend-employee/src/` | **Legacy / Broken**, mistakenly served by `dev-runner.js:31-36` |
| `backend/` | 35 | Express 5 + Mongoose 9 + Socket.IO 4.8 API (`server.js`, `seed.js`, `models/`, `routes/`, `middleware/`) | **Authoritative** backend API (`vercel.json:3-6`, `render.yaml`) |
| `(root)` | 15 | `package.json`, `package-lock.json`, `dev-runner.js`, `test-workspace.js`, `vercel.json`, `render.yaml`, `vite.config.js`, `tailwind.config.js`, `index.html`, `eslint.config.js`, `.npmrc`, `.gitignore`, `README.md`, `SECURITY.md`, `LICENSE` | Mixed monorepo root + stale root Vite app |
| `public/` | 5 | `vite.svg`, `hero-bg.png`, `images/hero_{abstract,dunes,minimal}.png` | Byte-for-byte duplicate of `frontend-employee/public/` |
| `.github/` | 4 | `FUNDING.yml`, `ISSUE_TEMPLATE/feature_unified_dev_entrypoint.md`, `workflows/ethicalcheck.yml`, `workflows/apisec-inc/ethicalcheck-action` | CI/CD & issue templates |
| **Total** | **254** | | |

---

## 2. File Counts & Lines of Code by Extension

Measured across all tracked files excluding `package-lock.json` (`VERIFIED, RUNTIME`):

| Extension / Type | File Count | Lines of Code (LOC) | Notes |
| :--- | ---: | ---: | :--- |
| `.css` | 65 | 21,241 | Vanilla CSS across 3 frontends (`frontend-employee`: 8,103; root `src`: 7,896; `frontend-admin`: 5,255) |
| `.jsx` | 87 | 17,162 | React components & pages across 3 frontends |
| `.js` | 60 | 3,579 | Backend Express/Mongoose (`backend/`), stores, services, configs, `dev-runner.js` |
| `.md` | 5 | 1,303 | `README.md` (983L), `SECURITY.md` (21L), `frontend-*/README.md`, issue template |
| `.json` | 10 | 171 | 4 `package.json` + `vercel.json` + `frontend-employee/vercel.json` *(4 `package-lock.json` excluded from LOC)* |
| `.yml` | 2 | 84 | `.github/workflows/ethicalcheck.yml`, `.github/FUNDING.yml` |
| `.html` | 3 | 45 | `index.html`, `frontend-employee/index.html`, `frontend-admin/index.html` |
| `.yaml` | 1 | 20 | `render.yaml` |
| `.png` / `.svg` / `.npmrc` / `.gitignore` / other | 21 |, | Binary assets & dotfiles |
| **Total** | **254** | **43,605** | |

---

## 3. Duplicated Source Trees & Authoritative Frontend Determination

### 3.1 Root `src/` vs `frontend-employee/src/` (`VERIFIED, STATIC SOURCE`)
The repository contains a **split-brain duplication** between root `src/` (`45 files`) and `frontend-employee/src/` (`73 files` in `src/`, `88` total in `frontend-employee/`):

- **16 Identical Files**: `assets/react.svg`, `components/BackgroundPattern.jsx`, `components/backgrounpattern.jsx` (typo duplicate!), `components/layout/Layout.jsx` (orphaned), `components/layout/Layout.css`, `pages/AnalyticsSimple.css`, `pages/Auth.css`, `pages/Login.jsx`, `pages/ProfileSetup.css`, `pages/Register.jsx`, `pages/Reports.css`, `pages/Settings.css`, `pages/SubmitProof.css`, `pages/Tasks.css`, `pages/TimeTracker.css`, `routes/ProtectedRoute.jsx` (orphaned).
- **27 Diverged Files**: `App.jsx`, `App.css`, `components/Layout.jsx`, `Layout.css`, `Navbar.jsx`, `Navbar.css` (`0` bytes in `frontend-employee` vs `126L` in `src`), `Pages.css`, `Toast.jsx`, `Toast.css`, `config/firebase.js`, `hooks/useToast.js`, `index.css`, `main.jsx`, `services/api.js`, `services/authService.js`, `store/authStore.js`, and 11 pages (`Analytics`, `Dashboard`, `Dashboardpro.css`, `ProfileSetup`, `Reports`, `Settings`, `SubmitProof`, `Tasks`, `Teams`, `Teams.css`, `TimeTracker`).
- **29 Files Existing ONLY in `frontend-employee/src/`**:
  - `services/socket.js`, `store/dataStore.js`
  - `components/ClockWidget.jsx`, `CompanySetupModal.jsx`, `DarkModeToggle.jsx/.css`, `Loadingspinner.jsx/.css`
  - `components/workspace/*` (10 files: `FocusTimer.jsx`, `PeerChat.jsx/.css`, `PersonalNotes.jsx/.css`, `PriorityTasksWidget.jsx`, `RecentDocsWidget.jsx`, `ReminderEngine.jsx`, `SpotifyWidget.jsx`, `Widgets.css`)
  - 12 pages/CSS (`Calendar.jsx`, `Documents.jsx`, `Expenses.jsx`, `LandingPage.jsx/.css`, `LeaveManagement.jsx`, `Meetings.jsx`, `Notifications.jsx`, `Payslips.jsx`, `Profile.jsx`, `Workspace.jsx/.css`).
- **2 Files Existing ONLY in Root `src/`**: `src/components/Sidebar.jsx` (585L, orphaned) and `src/components/Sidebar.css` (636L, orphaned).

#### Why Root `src/` Is Broken & Non-Authoritative
1. **Production Routing (`vercel.json:1-18`)**: `experimentalServices` mounts `frontend-employee` at `/`, `frontend-admin` at `/admin`, and `backend` at `/api`. Root `src/` is **never deployed**.
2. **Local Runner Defect (`dev-runner.js:31-36`)**: Spawns `npx vite` with `cwd: __dirname` (repo root), accidentally serving stale root `src/` during local `npm run dev`.
3. **Fatal Auth Crash in Root `src/`**: Commit `fdd6dbc1` copied `Login.jsx` and `Register.jsx` into root `src/pages/`. Both call `useAuthStore((state) => state.setUser)` (`src/pages/Login.jsx:35`, `src/pages/Register.jsx:37`), but `src/store/authStore.js:1-52` was never updated and has **no `setUser` method** (`TypeError: setUser is not a function`).
4. **Build & Syntax Corruption**: `src/pages/Dashboard.jsx:18` imports `./DashboardPro.css` (case mismatch with `Dashboardpro.css`), and multiple files contain LLM copy-paste spaces (`motion. div` in `src/components/Layout.jsx:183`, `localStorage. getItem` in `src/services/api.js:20`).

### 3.2 Other Duplicated & Orphaned Artifacts
- **`public/` vs `frontend-employee/public/`**: 5 identical files (~2.5 MB unoptimized hero PNGs duplicated).
- **`frontend-admin/src/Employees.jsx` (345L)**: Orphaned duplicate at `src/` root with broken `./Employees.css` import (`L3`); active version is `frontend-admin/src/components/Employees.jsx`.
- **`frontend-admin` Dead Components (5 more)**: `Layout.jsx/.css`, `EmployeeList.jsx/.css`, `EmployeeProfile.jsx/.css`, `AnimatedBackground.jsx/.css`, `VideoBackground.jsx/.css`.
- **`frontend-employee` Dead Components/Services**: `components/BackgroundPattern.jsx` + typo `backgrounpattern.jsx`, `components/layout/Layout.jsx/.css`, `components/DarkModeToggle.jsx/.css`, `components/Loadingspinner.jsx/.css`, `routes/ProtectedRoute.jsx`, `services/authService.js`.
- **`.github/workflows/ethicalcheck.yml` & `.github/workflows/apisec-inc/ethicalcheck-action`**: Identical 69-line YAML files; the latter lacks `.yml` extension and is an unexecuted duplicate.
- **Ad-hoc Scripts**: `test-workspace.js` (uses CJS `require('puppeteer')` inside `"type": "module"` root -> crashes) and `backend/scratch.js` (uses undeclared `require('axios')`).
