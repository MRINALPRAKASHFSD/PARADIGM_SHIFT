# PARADIGM SHIFT, Dependency and Supply-Chain Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `18_DEPENDENCY_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` & `VERIFIED, RUNTIME` (lockfile analysis) / `BLOCKED` (`npm audit`) |
| **Manifests Inspected** | Root `package.json`, `backend/package.json`, `frontend-admin/package.json`, `frontend-employee/package.json` + all 4 `package-lock.json` + 2 `.npmrc` |

---

## 1. Cross-Package Version Skew & Conflict Matrix

| Package | Root | `backend` | `frontend-admin` | `frontend-employee` | Finding |
|---|---|---|---|---|---|
| `react` / `react-dom` | `^19.2.0` `[19.2.3]` |, | `^19.2.0` `[19.2.3]` | `^19.2.0` `[19.2.3]` | Consistent |
| `lucide-react` | `^0.562.0` |, | **`^1.7.0`** | `^0.562.0` | **Major semver skew** |
| `firebase` | `^12.8.0` `[12.11.0]` |, | **`^12.11.0` (UNUSED)** | `^12.8.0` `[12.8.0]` | Version skew + unused in admin |
| `zustand` | `^5.0.9` |, | **`^5.0.12`** | `^5.0.9` | Minor skew |
| `react-query` | `^3.39.3` (UNUSED) |, |, | `^3.39.3` (UNUSED) | **Deprecated v3**; conflicts with React 19 |
| `socket.io-client` | **MISSING** |, | `^4.8.3` | `^4.8.3` | Missing in root |

---

## 2. Supply-Chain, Unused, Missing & Lockfile Findings

1. **Critical Root Lockfile Integrity Defect (`SEC-022`)**: In `/package-lock.json`, **210 of 372 packages (56.5%) are missing both `"resolved"` URLs and `"integrity"` SHA-512 hashes** (including `react@19.2.3`, `framer-motion@12.23.26`, `zustand@5.0.9`). By contrast, `backend/package-lock.json` (`193`), `frontend-admin/package-lock.json` (`312`), and `frontend-employee/package-lock.json` (`380`) have `0` missing hashes.
2. **`.npmrc` Peer-Dependency Bypass**: Both `.npmrc` and `frontend-employee/.npmrc` force `legacy-peer-deps=true` solely to install unused, deprecated `react-query@3.39.3` alongside `react@19.2.3`.
3. **Unused Dependencies**:
   - `backend`: `express-rate-limit@^8.6.0` (0 imports, leaving `/auth/*` unprotected, `SEC-014`).
   - `frontend-admin`: `firebase@^12.11.0` (0 imports, pulls ~65 `@firebase/*` packages), `@types/react`, `@types/react-dom`.
   - `frontend-employee`: `jwt-decode@^4.0.0`, `react-query@^3.39.3`, direct `react-is@^19.2.4`, and `tailwindcss@^4.1.18` / `postcss` / `autoprefixer` (disabled by `css: { postcss: null }` in `vite.config.js:12`).
   - Root: `date-fns`, `jwt-decode`, `react-hot-toast`, `react-query`, `recharts`, `tailwindcss`, `postcss`, `autoprefixer`.
4. **Misplaced Production Dependency**: `mongodb-memory-server@^11.0.1` sits in `backend/package.json` `dependencies` instead of `devDependencies`, bloating production/serverless builds.
5. **Missing / Undeclared Dependencies**: `puppeteer` in `test-workspace.js:1` (also fails CJS `require` in ESM root); `axios` in `backend/scratch.js:1`.
6. **Deprecated Transitive Packages (`frontend-employee/package-lock.json`)**: `glob@7.2.3`, `inflight@1.0.6` (memory leak), `rimraf@3.0.2`.
7. **Live Advisory Audit (`BLOCKED`)**: Running `npm audit --package-lock-only --json` in sandbox exited `0` (npm printed JSON error) with `403 Forbidden - POST https://registry.npmjs.org/-/npm/v1/security/advisories/bulk not allowed by policy`. Live CVE lookup requires authorized CI/network access in Phase 1.
