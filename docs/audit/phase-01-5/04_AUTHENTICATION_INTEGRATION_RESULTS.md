# PARADIGM SHIFT, Phase 1.5I Authentication Integration Results

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_04_AUTHENTICATION_INTEGRATION_RESULTS` |
| **Test Suite** | `tests/integration/http_and_auth.integration.test.js` (`node --test`) |

---

## 1. HTTP Authentication Verification Results

| Test ID | Scenario | Expected | Observed HTTP Result | Status |
|---|---|---|---|---|
| `HTTP-2` | `POST /api/auth/register` & `POST /api/auth/google` disabled | `403`, no token issued | `403`, no `token` in JSON | **PASS** |
| `HTTP-3` | `POST /api/auth/login` with `{"email":{"$ne":null}}` & array password | `400` | `400` on both | **PASS** |
| `HTTP-4` | Missing Bearer token on 9 protected routes + malformed, wrong-sig, expired, `alg:none` JWTs on `GET /api/auth/me` | `401` | `401` on all 13 requests | **PASS** |
| DB-backed Login / Active-Status / Password Change | `POST /api/auth/login` (valid/inactive user) & `PUT /api/auth/me` (`currentPassword` DB compare) | `200` / `401` / `403` | Not executed (no local `mongod` binary) | **BLOCKED** |
