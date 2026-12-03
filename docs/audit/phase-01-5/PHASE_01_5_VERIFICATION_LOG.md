# PARADIGM SHIFT, Phase 1.5 Verification Log

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_VERIFICATION_LOG` |
| **Runtime** | Node.js `v24.13.1`, npm `11.8.0` |

---

## 1. Executed Command & Test Summary

| Command | CWD | Exit | Duration | Pass / Fail / Blocked | Notes |
|---|---|---:|---|---|---|
| `cd backend && npm ci --ignore-scripts --no-audit --no-fund` | `backend` | `0` | `3s` | **PASS** (`193` pkgs) | Lockfile unchanged |
| `cd frontend-employee && npm ci --ignore-scripts --no-audit --no-fund` | `frontend-employee` | `0` | `29s` | **PASS** (`351` pkgs) | Lockfile unchanged |
| `cd frontend-admin && npm ci --ignore-scripts --no-audit --no-fund` | `frontend-admin` | `0` | `1m` | **PASS** (`283` pkgs) | Lockfile unchanged |
| `npm audit --json` (`backend`, `frontend-employee`, `frontend-admin`) | Each pkg | `1` | `<10s` | **COMPLETED** | `backend`: `14` vulns (`2` crit); `frontend-employee`: `26` (`3` crit); `frontend-admin`: `26` (`3` crit) |
| `node -e "require('./backend/server.js')"` | Root | `0` | `<1s` | **PASS** | `Loaded backend/server.js: function` |
| `node --test tests/security/*.test.js tests/unit/*.test.js tests/integration/*.test.js` | Root | `0` | `2.61s` | **PASS (`27/27`)** | `16` pure unit/policy + `7` HTTP + `1` Socket.IO + `3` startup subprocess tests |
| `cd frontend-employee && npm run build` | `frontend-employee` | `0` | `843ms` | **PASS** | `dist/` built cleanly; `0` Firebase keys in `dist/` |
| `cd frontend-admin && npm run build` | `frontend-admin` | `0` | `665ms` | **PASS** | `dist/` built cleanly; `0` Firebase keys in `dist/` |
| `cd frontend-employee && npm run lint` | `frontend-employee` | `1` | `<3s` | **FAIL (Pre-existing)** | `72 problems (71 errors, 1 warning)` |
| `cd frontend-admin && npm run lint` | `frontend-admin` | `1` | `<3s` | **FAIL (Pre-existing)** | `34 problems (34 errors, 0 warnings)` |
| `git diff --check` | Root | `0` | `<0.2s` | **PASS** | Zero whitespace errors |
| Live MongoDB-backed multi-org integration tests |, |, |, | **BLOCKED** | No local `mongod` / cached `MongoMemoryServer` binary without unapproved download |
| Browser smoke tests (Playwright/Puppeteer) |, |, |, | **BLOCKED** | No browser automation framework installed |
