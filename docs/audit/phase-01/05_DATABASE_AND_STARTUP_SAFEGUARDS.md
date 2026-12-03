# PARADIGM SHIFT, Phase 1 Database & Startup Safeguards

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_05_DATABASE_AND_STARTUP_SAFEGUARDS` |
| **Modified Files** | `backend/utils/startupConfig.js`, `backend/server.js`, `backend/seed.js` |

---

## 1. Safeguards Implemented

1. **Startup Configuration Validation (`validateStartupConfig`)**:
   - Server fails closed (`process.exit(1)`) if `JWT_SECRET` is missing (or `< 32` characters when `NODE_ENV === 'production'`).
   - In production (`NODE_ENV === 'production'`), `MONGODB_URI` is strictly required.
   - No `JWT_SECRET` is ever generated silently.
2. **Ephemeral `MongoMemoryServer` Fallback Disabled (`shouldAllowMemoryFallback`)**:
   - Prohibited whenever `NODE_ENV === 'production'`.
   - In development, requires explicit opt-in `ALLOW_IN_MEMORY_DB=true`; otherwise startup exits with code `1` on DB connection failure.
3. **Automatic Startup Seeding Removed (`shouldAllowAutoSeed`)**:
   - Removed automatic `seedModule.runSeed()` from `backend/server.js` completely.
   - `backend/seed.js` now refuses execution in production and requires `ALLOW_SEED=true` in local development (`shouldAllowSeedScript`).
   - Updated synthetic dev seed users in `backend/seed.js` to include `companyName: 'Paradigm Shift Inc.'` so dev datasets align with model defaults if explicitly seeded.
4. **Liveness vs Readiness Health Endpoints (`buildHealthStatus`)**:
   - `GET ${rp}/health/live`: Returns `200 { status: 'ok', timestamp }` when process is running.
   - `GET ${rp}/health/ready` & `GET ${rp}/health`: Return `200` only when `mongoose.connection.readyState === 1`; otherwise return **`503` `{ status: 'unavailable', db: 'disconnected', timestamp }`** (and omit `uptime` in production).
5. **Module Import Side-Effect Guard**:
   - `backend/server.js` now guards `connectDB().then(() => server.listen(...))` behind `if (require.main === module)` so importing `app` does not open ports or connect to DBs unexpectedly.
