# PARADIGM SHIFT, Phase 1.5N & 1.5P Feature Flags & API Security Results

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_08_FEATURE_FLAGS_AND_API_SECURITY` |

---

## 1. HTTP Security Verification (`http_and_auth.integration.test.js`)

| Test ID | Control | Observed HTTP Result | Status |
|---|---|---|---|
| `HTTP-5` | CORS (`Origin: http://localhost:5173` vs `https://attacker.vercel.app` & `https://evil-localhost.com`) | `200` with exact `Access-Control-Allow-Origin` for localhost; `403` and no CORS header for evil origins | **PASS** |
| `HTTP-6` | Request body size limit (`> 1MB` JSON) | Rejected with `413 Payload Too Large` | **PASS** |
| `HTTP-7` | Auth route rate limiting (`POST /api/auth/google` x 28) | Triggered `429 Too Many Requests` after threshold (`25`) | **PASS** |
| `HTTP-3` | Input validation (`$ne` object & array inputs on `/auth/login`) | Rejected with `400` | **PASS** |
| Policy #12 | `isFeatureEnabled(settings, key)` (`maintenanceMode` & `features[key] === false`) | Returns `false` | **PASS** (DB-backed route check `BLOCKED` by absent `mongod`) |
