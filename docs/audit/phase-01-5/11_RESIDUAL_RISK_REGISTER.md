# PARADIGM SHIFT, Phase 1.5 Residual Risk Register

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_11_RESIDUAL_RISK_REGISTER` |

---

## 1. Unresolved Risks & Verification Gaps

| ID | Risk / Gap | Severity | Reason | Target Resolution |
|---|---|---|---|---|
| `RR-15-01` | **Live MongoDB-backed CRUD & Cross-Org DB Integration Untested** | **HIGH** | No local `mongod` binary or cached `MongoMemoryServer` binary exists without an unapproved external download. | Phase 2 PostgreSQL + Docker Compose test container |
| `RR-15-02` | **Browser E2E Smoke Flows Untested** | **MEDIUM** | Playwright/Puppeteer not installed in existing lockfiles. | Phase 2 Playwright CI |
| `RR-15-03` | **`npm audit` Advisories in Legacy Stack** | **HIGH** | `backend` (`14` vulns, `2` critical incl. `mongoose`), `frontend-employee` (`26`, `3` critical), `frontend-admin` (`26`, `3` critical). | Phase 2 retires `mongoose` & `firebase` |
| `RR-15-04` | **Temporary `companyName` String Scoping & `localStorage` JWT** | **HIGH** | Legacy schema lacks `organization_id` FK/RLS and `HttpOnly` refresh token revocation. | Phase 2 & Phase 3 |
| `RR-15-05` | **Pre-existing ESLint Errors** (`71` employee, `34` admin) | **LOW** | Legacy unused imports & `dataStore.js` bugs outside Phase 1.5 containment scope. | Phase 2 / Phase 7 unified shell |
