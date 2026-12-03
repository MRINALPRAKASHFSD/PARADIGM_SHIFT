# PARADIGM SHIFT, Phase 1.5C & 1.5D Dependency Restoration & Audit Report

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_01_DEPENDENCY_RESTORATION` |
| **Command** | `npm ci --ignore-scripts --no-audit --no-fund` |
| **Lifecycle Scripts** | Disabled (`--ignore-scripts`) across all 3 packages |

---

## 1. Controlled Restoration Results

| Package | Command | Exit | Packages | Duration | `package.json` SHA-256 (Pre = Post) | `package-lock.json` SHA-256 (Pre = Post) | `hasInstallScript` Skipped |
|---|---|---|---|---|---|---|---|
| `backend/` | `npm ci --ignore-scripts --no-audit --no-fund` | `0` | `193` | `3s` | `48b44d85f4d72268...` | `8f1841398e797e5b...` | `fsevents`, `mongodb-memory-server` |
| `frontend-employee/` | `npm ci --ignore-scripts --no-audit --no-fund` | `0` | `351` | `29s` | `a7fff6ff6fa0855b...` | `eeb68a025e3eb97e...` | `@firebase/util`, `fsevents`, `protobufjs` |
| `frontend-admin/` | `npm ci --ignore-scripts --no-audit --no-fund` | `0` | `283` | `1m` | `8e776e5484771379...` | `90822545657ed78d...` | `@firebase/util`, `fsevents`, `protobufjs` |
| **Root (`.`)** | Intentionally **NOT** restored |, |, |, | Untouched (`SEC-022` missing 210/372 hashes) | Untouched |, |

---

## 2. Read-Only `npm audit --json` Vulnerability Summary

*(Executed without `--fix`; zero automatic mutations.)*

| Package | Total | Critical | High | Moderate | Low | Key Advisories Observed |
|---|---:|---:|---:|---:|---:|---|
| `backend` | **14** | `2` | `8` | `4` | `0` | **Direct**: `mongoose` (`critical`, prototype pollution / `sanitizeFilter`), `morgan` (`moderate`), `nodemon` (`moderate`, dev). **Transitive**: `proxy-addr` (`critical`), `body-parser`, `engine.io`, `ws`, `socket.io-parser`, `socket.io-adapter`, `follow-redirects`, `ip-address`, `brace-expansion` (`high`), `qs`, `minimatch` (`moderate`). |
| `frontend-employee` | **26** | `3` | `19` | `4` | `0` | **Direct**: `react-router-dom` (`high`), `socket.io-client` (`high`), `vite` (`high`). **Transitive**: `protobufjs`, `websocket-driver` (`critical`), `@firebase/firestore`, `react-router`, `js-yaml`, `nanoid`, `zod`, `ws` (`high`), `postcss` (`moderate`). |
| `frontend-admin` | **26** | `3` | `19` | `4` | `0` | Same `react-router-dom`, `socket.io-client`, `vite`, `@firebase/*`, `protobufjs`, `websocket-driver`, `ws` advisories. |

**Remediation**: Deferred to Phase 2 (`pnpm` + NestJS + PostgreSQL migration retires Mongoose and removes unused Firebase SDK).
