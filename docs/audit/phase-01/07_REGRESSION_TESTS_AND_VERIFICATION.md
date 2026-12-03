# PARADIGM SHIFT, Phase 1 Regression Tests & Verification

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_07_REGRESSION_TESTS_AND_VERIFICATION` |
| **Test Runner** | Native Node.js `node:test` + `node:assert/strict` (`v24.13.1`) |
| **Results** | **16 / 16 Pure Unit & Policy Tests PASS** · **37 JS Files Syntax PASS** · Express/Vite/ESLint **BLOCKED** (absent `node_modules`) |

---

## 1. Executed Verification Commands

| Command | CWD | Purpose | Exit | Result | Duration | Limitations / Notes |
|---|---|---|---|---|---|---|
| `node --check` on `37` JS files (`dev-runner.js` + `backend/**/*.js`) | Repo root | Syntax check all Node/backend JS files | `0` | **PASS** (`37/37`, `0` failures) | `0.799s` | Static syntax check only; does not load npm packages |
| `node --test tests/security/*.test.js tests/unit/*.test.js` | Repo root | Execute native security, policy, validation, and startup regression tests | `0` | **PASS** (`16/16` tests, `0` failed, `0` skipped) | `55.25ms` | Tests real `backend/utils/{validation,securityPolicy,startupConfig}.js` modules; Express HTTP & MongoDB integration blocked by absent `node_modules` |
| `git diff --check` | Repo root | Verify no whitespace/conflict-marker errors | `0` | **PASS** | `<0.1s` | Clean |
| `npm run lint` / `npm run build` (`.`, `frontend-employee`, `frontend-admin`) | `.` / `frontend-*` | ESLint & Vite production build | `127` *(from Phase 0 baseline; skipped re-run)* | **BLOCKED** |, | `node_modules/` absent; Phase 1 prohibits `npm install` (`08_DEPENDENCY_APPROVAL_REQUEST.md`) |
| Express Supertest / MongoDB / Live Socket.IO Integration Tests |, | End-to-end HTTP/DB/WS test |, | **BLOCKED** |, | Requires `express`, `mongoose`, `socket.io`, `supertest`, `vitest` installation approval |

---

## 2. Classification of Test Categories (Section 22)

- **Pure Unit & Security Policy Tests (Executed & Passing, 16 tests)**:
  - `tests/security/auth_and_input.test.js` (`6` tests): Malformed email rejection, NoSQL operator injection (`$ne`/`$gt`/array), `PUT /auth/me` allowlist (`role`, `companyName`, `salary`, `leaveBalances` blocked), `ObjectId` & bounded `escapeRegex` search, missing `companyName` & inactive-user checks, production error sanitization.
  - `tests/security/authorization_and_tenancy.test.js` (`6` tests): `hr -> admin` escalation block, employee self-access + cross-org denial + sensitive-field directory projection, payslip ownership lock (`?employee=` override blocked), Socket.IO room auth & chat payload validation, explicit CORS allowlist (`*.vercel.app` & `evil-localhost` rejected), `CompanySettings` feature/maintenance enforcement.
  - `tests/unit/startup_and_database_safety.test.js` (`4` tests): Production `MongoMemoryServer` fallback rejection, production/auto seed rejection, fail-closed `JWT_SECRET` / `MONGODB_URI` validation, bounded `1h` JWT TTL & `503` readiness probe when DB disconnected.
- **Static Checks (Executed & Passing)**: `node --check` (`37` files) + `git diff --check`.
- **Integration / DB / WebSocket / E2E Tests (Blocked)**: Deferred until owner approves `08_DEPENDENCY_APPROVAL_REQUEST.md` in Phase 2.
