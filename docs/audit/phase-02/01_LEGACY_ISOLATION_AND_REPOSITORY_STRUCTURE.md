# Phase 2B, Legacy Isolation and Repository Structure

## 1. Coexistence & Isolation Strategy
During Phase 2, the legacy MERN application remains preserved in place without breaking its Phase 1 security containment or Phase 1.5 regression test suite (`27/27` tests passing), while the new enterprise TypeScript monorepo is established in `apps/*` and `packages/*`.

### Legacy Surfaces (Preserved, Excluded from `pnpm` Workspace)
- `backend/`, Legacy Express + Mongoose + Socket.IO server (`npm ci` locked).
- `frontend-employee/`, Legacy React/Vite employee portal (`npm ci` locked).
- `frontend-admin/`, Legacy React/Vite admin portal (`npm ci` locked).
- `src/`, `index.html`, `vite.config.js`, `dev-runner.js`, `package-lock.json`, Legacy root-level employee portal files and unified dev runner.
- `tests/`, Phase 1/1.5 `node --test` regression suite (`tests/security/*.test.js`, `tests/unit/*.test.js`).
- `render.yaml`, `vercel.json`, Legacy deployment manifests preserved untouched for historical reference.
- `.npmrc`, Legacy root `.npmrc` (`legacy-peer-deps=true` for legacy `react-query@3`). Excluded from `pnpm` enterprise settings.

### Enterprise Monorepo Surfaces (`pnpm-workspace.yaml`)
- `pnpm-workspace.yaml` strictly scopes workspaces to:
  - `apps/*` (`apps/api`, `apps/web`)
  - `packages/*` (`packages/config`, `packages/contracts`, `packages/database`, `packages/tooling`, `packages/ui`, `packages/validation`)
- Legacy directories (`backend`, `frontend-admin`, `frontend-employee`) are explicitly excluded so `pnpm install` never touches legacy `node_modules` or legacy `package-lock.json`.

## 2. Root `package.json` Repurposing
Root `package.json` is transitioned from `"name": "frontend-employee"` to the monorepo workspace root `"name": "paradigm-shift"` with:
- `"packageManager": "pnpm@<pinned>"`
- Enterprise Turbo scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `check`, `db:generate`, `db:migrate`, `db:migrate:deploy`
- Preserved legacy compatibility scripts (`legacy:test`, `legacy:dev`, `legacy:build:employee`, `legacy:build:admin`) so existing Phase 1/1.5 checks remain runnable without conflict.

## 3. Ignore Rules Verification
`.gitignore` has been updated to ignore `.turbo/`, `apps/*/dist/`, `packages/*/dist/`, `*.tsbuildinfo`, `.env`, `.env.*`, `apps/*/.env*`, `packages/*/.env*` while explicitly allowing `.env.example` templates.
