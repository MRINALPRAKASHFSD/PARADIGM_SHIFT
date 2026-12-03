# PARADIGM SHIFT, Phase 1.5E Isolated Runtime Environment

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_02_ISOLATED_RUNTIME_ENVIRONMENT` |
| **Host** | `127.0.0.1` (ephemeral OS-assigned port `0`, loopback-only) |

---

## 1. Database Isolation & Blocker Assessment

- **Local `mongod`**: Not installed; port `27017` closed.
- **`MongoMemoryServer` Binary Cache**: Neither `~/.cache/mongodb-binaries` nor `~/Library/Caches/mongodb*` exists on disk.
- **Docker `mongo` Image**: None present locally; pulling images is prohibited.
- **Compliance Decision**: Because downloading an external MongoDB binary or Docker image is prohibited without separate approval, **live MongoDB-backed database integration tests are `BLOCKED`**.
- **HTTP + Socket.IO + Subprocess Runtime Harness (`tests/helpers/isolatedRuntime.js`)**:
  - `NODE_ENV=test`
  - Ephemeral `JWT_SECRET` generated via `crypto.randomBytes(32).toString('hex')` (never logged)
  - `CORS_ORIGIN=http://localhost:5173,http://localhost:5174`
  - Binds real `backend/server.js` (`app.server` & `app.io`) to `127.0.0.1:0` and shuts down cleanly in `test.after()`.
