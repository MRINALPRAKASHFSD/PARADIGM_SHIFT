# PARADIGM SHIFT, Environment and Baseline

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `02_ENVIRONMENT_AND_BASELINE` |
| **Verification Status** | `VERIFIED, RUNTIME` / `VERIFIED, STATIC SOURCE` |
| **Audit Timestamp** | `2026-12-03T19:51:51+05:30` |

---

## 1. Git Baseline & Recent History

| Property | Observed Value (`VERIFIED, RUNTIME`) |
| :--- | :--- |
| **Working Directory** | `/Users/mrinalprakash/Library/Mobile Documents/com~apple~CloudDocs/PARADIGM_SHIFT` |
| **Git Repository Root** | `/Users/mrinalprakash/Library/Mobile Documents/com~apple~CloudDocs/PARADIGM_SHIFT` |
| **Remote (`origin`)** | `https://github.com/MRINALPRAKASHFSD/PARADIGM_SHIFT.git` (fetch & push) |
| **Current Branch** | `main` (`## main...origin/main`) |
| **HEAD Commit SHA** | `807f5f269a3d75fd0882f0d40997d448ba3c9ecd` |
| **Initial Working Tree** | Clean, 0 modified, 0 staged, 0 untracked files |

### Recent Commit Context (`git log -n 10 --oneline`)
- `807f5f26`, `Merge pull request #16 from MRINALPRAKASHFSD/15-unified-local-entrypoint-backend-fixes`
- `fdd6dbc1`, `feat(auth): redesign login and registration with sleek split-screen layout and zero-scroll UX` (copied `Login.jsx`, `Register.jsx`, `Auth.css` into both `frontend-employee` and root `src/`, breaking root `src/` login)
- `79e91465`, `Merge pull request #13 from MRINALPRAKASHFSD/copilot/frontend-employee-portal-implementation`
- `5875d1ca`, `Merge pull request #14 from MRINALPRAKASHFSD/dependabot/npm_and_yarn/npm_and_yarn-e5005d4374`
- `04632da7`, `feat: Add maintenance mode and global announcements sync`
- `fba941a1`, `Refactor Teams to use real backend data, fix Dashboard ClockWidget rendering bug...`

---

## 2. Local Runtime, Tooling & Database Availability

| Tool / Service | Observed State (`VERIFIED, RUNTIME`) | Notes |
| :--- | :--- | :--- |
| **OS / Shell** | macOS, `zsh` | |
| **Node.js** | `v24.13.1` | Exceeds `README.md` v18+ requirement |
| **npm** | `11.8.0` | |
| **pnpm / yarn** | Not installed (`operation not permitted` / absent) | |
| **Git** | `2.54.0` (Apple Git-157) | |
| **Docker** | `29.9.3` (build `5457199`) | |
| **PostgreSQL (`psql`)** | `16.15` (Homebrew) installed; `127.0.0.1:5432` **closed** | Available for future Phase 2+ target architecture |
| **MongoDB (`mongod`)** | Not installed; `127.0.0.1:27017` **closed** | Backend falls back to `mongodb-memory-server` |
| **Local Dev Ports** | `5050`, `5173`, `5174` all **closed** | No running servers at audit baseline |
| **`node_modules/`** | **Absent** in all 4 packages (`.`, `backend`, `frontend-admin`, `frontend-employee`) | Blocks `vite`/`eslint` runtime execution under Phase 0 no-install rule |

---

## 3. Environment Variables & Configuration Matrix

No `.env` or `.env.example` file exists anywhere in the repository (`VERIFIED, RUNTIME`).

| Variable | Where Referenced (`file:line`) | Default / Fallback | Risk / Notes |
| :--- | :--- | :--- | :--- |
| `PORT` | `backend/server.js:139`, `render.yaml:12` | `5050` (code) / `10000` (Render) | |
| `NODE_ENV` | `backend/server.js:74,99`, `render.yaml:9-10` | `undefined` (dev) | When `'production'`, `server.js:99` strips `/api` prefix, breaks `render.yaml` |
| `MONGODB_URI` | `backend/server.js:142`, `backend/seed.js:16` | `'mongodb://127.0.0.1:27017/paradigm_shift'` | On connect failure, falls back to ephemeral `MongoMemoryServer` even in prod |
| `JWT_SECRET` | `backend/middleware/auth.js:13`, `backend/routes/auth.js:10` | **None (`undefined`)** | If unset, `jwt.sign`/`verify` throws 500/401 on every auth call |
| `JWT_EXPIRES_IN` | `backend/routes/auth.js:10`, `render.yaml:18` | `'7d'` | Long-lived 7-day non-revocable tokens |
| `CORS_ORIGIN` | `backend/server.js:65`, `render.yaml:20` | `'http://localhost:5173,http://localhost:5174,https://frontend-employee-taupe.vercel.app'` | Bypassed by wildcard `origin.endsWith('.vercel.app')` (`server.js:78`) |
| `VITE_API_URL` | `frontend-employee/src/services/api.js:7`, `Teams.jsx:35` | `http://localhost:5050/api` (local) / `'/api'` (prod) | Ignored by `frontend-admin/src/services/api.js:3-5` |
| Firebase Web Config | `frontend-employee/src/config/firebase.js:11-19` | **Hardcoded in source (`AIzaSy...[REDACTED]`)** | Should use `VITE_FIREBASE_*` env vars or be replaced by backend OIDC |

---

## 4. Startup, Build, Lint & Test Scripts

| Package | Script | Command | Status / Defect |
| :--- | :--- | :--- | :--- |
| Root (`./package.json`) | `dev` | `node dev-runner.js` | Launches `backend/server.js` + **root** `vite` (serves broken root `src/`!) |
| Root (`./package.json`) | `build` / `lint` | `vite build` / `eslint .` | Builds/lints stale root `src/` |
| `frontend-employee` | `dev` / `build` / `lint` | `vite` / `vite build` / `eslint .` | Authoritative employee portal; lacks Vite `/api` proxy |
| `frontend-admin` | `dev` / `build` / `lint` | `vite` / `vite build` / `eslint .` | Sets `base: '/admin/'` (`vite.config.js:7`) without Router `basename` |
| `backend` | `start` / `dev` / `seed` | `node server.js` / `nodemon server.js` / `node seed.js` | `seed` wipes 10 collections; **no `"test"` script in any package** |
