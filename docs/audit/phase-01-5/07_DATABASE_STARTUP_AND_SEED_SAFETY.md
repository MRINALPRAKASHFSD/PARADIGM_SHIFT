# PARADIGM SHIFT, Phase 1.5O Database Startup & Seed Safety Results

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_07_DATABASE_STARTUP_AND_SEED_SAFETY` |
| **Test Suite** | `tests/integration/realtime_and_startup.integration.test.js` + `http_and_auth.integration.test.js` |

---

## 1. Subprocess & HTTP Readiness Verification

| Test ID | Scenario | Expected | Observed | Status |
|---|---|---|---|---|
| `STARTUP-1a` | `node backend/server.js` without `JWT_SECRET` | Non-zero exit | Exited non-zero (`fail closed`) | **PASS** |
| `STARTUP-1b` | `node backend/server.js` with `NODE_ENV=production` & missing `MONGODB_URI` | Non-zero exit | Exited non-zero | **PASS** |
| `STARTUP-2` | `node backend/server.js` with `NODE_ENV=production`, unreachable `MONGODB_URI`, & `ALLOW_IN_MEMORY_DB=true` | Refuses `MongoMemoryServer`, exits non-zero | Exited non-zero (`ephemeral fallback is disabled`) | **PASS** |
| `STARTUP-3a` | `node backend/seed.js` with `NODE_ENV=production` & `ALLOW_SEED=true` | Refuses prod seed | Exited non-zero | **PASS** |
| `STARTUP-3b` | `node backend/seed.js` without `ALLOW_SEED=true` | Refuses unflagged seed | Exited non-zero | **PASS** |
| `HTTP-1` | `GET /api/health/live` vs `GET /api/health/ready` (DB disconnected) | `200` live / `503` ready | `200` `{status:'ok'}` / `503` `{status:'unavailable', db:'disconnected'}` | **PASS** |
