# PARADIGM SHIFT, Phase 1A Preflight Baseline

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_00_PREFLIGHT_BASELINE` |
| **Timestamp** | `2026-12-03T20:45:23+05:30` |
| **Proposed Branch** | `phase-01/security-containment` *(pending owner authorization, not switched automatically)* |

---

## 1. Repository & Git Baseline

| Check | Command Output / Observed Value |
| :--- | :--- |
| **Working Directory** | `/Users/mrinalprakash/Library/Mobile Documents/com~apple~CloudDocs/PARADIGM_SHIFT` |
| **Git Repository Root** | `/Users/mrinalprakash/Library/Mobile Documents/com~apple~CloudDocs/PARADIGM_SHIFT` |
| **Current Branch** | `main` (`## main...origin/main`) |
| **Current Commit SHA** | `807f5f269a3d75fd0882f0d40997d448ba3c9ecd` *(matches Phase 0 audited commit)* |
| **Git Working Tree** | Clean tracked files (`git diff --stat` empty, `git diff --check` exit `0`); untracked `?? docs/` (`33` Phase 0 files intact) |

---

## 2. Runtime, Dependencies, Services & Testing Tools

| Tool / Resource | Status |
| :--- | :--- |
| **Node.js** | `v24.13.1` (`node:test` and `node:assert/strict` verified available) |
| **npm** | `11.8.0` |
| **`node_modules/`** | **Absent** across `.`, `backend/`, `frontend-admin/`, `frontend-employee/` (installation prohibited in Phase 1) |
| **`.env` Files** | None present in any directory |
| **Local Ports / DBs** | `27017` (MongoDB), `5432` (PostgreSQL), `5050` (API), `5173`, `5174`, all closed |
| **Available Testing Tooling** | Native `node --test` (`node:test` + `node:assert/strict`) + `node --check` |

> **Impact of Missing `node_modules`**: Pure Node.js unit and policy tests can execute via `node --test` when backend security helpers are cleanly decoupled from Mongoose/Express/JWT imports or tested via dependency-injected/pure policy modules. Full Express HTTP + MongoDB integration tests and Vite builds/ESLint runs remain **blocked** until the owner approves dependency installation (`docs/audit/phase-01/08_DEPENDENCY_APPROVAL_REQUEST.md`).
