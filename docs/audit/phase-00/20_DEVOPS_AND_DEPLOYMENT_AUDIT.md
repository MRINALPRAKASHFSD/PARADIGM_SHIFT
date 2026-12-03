# PARADIGM SHIFT, DevOps and Production Infrastructure Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `20_DEVOPS_AND_DEPLOYMENT_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Scope** | `.github/workflows/*`, `vercel.json`, `frontend-employee/vercel.json`, `render.yaml`, `SECURITY.md`, `backend/server.js` |

---

## 1. CI/CD & Security Workflow Findings

1. **Misconfigured `ethicalcheck.yml` Targets External Demo API (`SEC-020`, `VERIFIED, STATIC SOURCE`)**:
   - `.github/workflows/ethicalcheck.yml:60-62` configures `apisec-inc/ethicalcheck-action` with:
     - `oas-url: "http://netbanking.apisec.ai:8080/v2/api-docs"`
     - `email: "xxx@apisec.ai"`
   - **Impact**: Every push/PR to `main` and Wednesday cron (`L40`) runs a security scan against **APIsec's unrelated demo banking server**, never testing PARADIGM SHIFT (which has no OpenAPI spec).
   - `.github/workflows/apisec-inc/ethicalcheck-action` is an identical 69-line duplicate lacking `.yml`.
2. **Zero Build / Lint / Test CI**: No GitHub Actions workflow runs `eslint`, `vite build`, `tsc`, `npm audit`, or automated tests on pull requests.
3. **Unedited `SECURITY.md`**: Contains GitHub's boilerplate placeholder (`Version 5.1.x`, `Tell them where to go...`).

---

## 2. Deployment & Infrastructure Findings

| Area | Current State (`VERIFIED, STATIC SOURCE`) | Production Risk |
|---|---|---|
| **Vercel (`vercel.json:1-18`)** | Uses `experimentalServices` for `backend` (`/api`), `frontend-admin` (`/admin`), `frontend-employee` (`/`). | **Incompatible with Socket.IO & `MongoMemoryServer`**: Serverless functions drop WebSocket rooms; `MongoMemoryServer` fails or loses state; `frontend-admin` lacks `vercel.json` SPA rewrites & `basename="/admin"`. |
| **Render (`render.yaml:1-20`)** | Persistent Node service (`rootDir: backend`, `NODE_ENV: production`, `PORT: 10000`). | **Broken `/api` Prefix**: `backend/server.js:99` sets `rp = ''` when `NODE_ENV === 'production'`, stripping `/api` from all routes while frontends call `/api/*`! |
| **Health Probe (`server.js:118-125`)** | `GET ${rp}/health` returns HTTP `200` `{ status: 'ok', db: 'disconnected' }`. | **False-Positive Readiness**: Load balancers route traffic to instances with dead DB connections. Must return `503` on readiness failure. |
| **Docker / IaC / Backups / DR** | **None (`NOT IMPLEMENTED`)**. | No `Dockerfile`, no Terraform/Pulumi, no automated MongoDB backup/restore verification, no Sentry/OTel error tracking, `morgan('dev')` only. |

---

## 3. Recommended 5-Tier Environment Strategy

1. **Local Development**: Docker Compose (`PostgreSQL 16`, `Redis 7`, `MinIO` S3-compatible, `ClamAV` optional) + `pnpm dev` via Turborepo.
2. **Automated Testing (CI)**: Ephemeral Postgres + Redis service containers in GitHub Actions running `lint`, `typecheck`, `vitest` unit/integration/security tests, `playwright` E2E, and dependency/SAST scans.
3. **Preview Environments**: Per-PR Vercel/Cloudflare frontend preview + ephemeral API/DB branch (Neon/Render preview).
4. **Staging**: Production-mirrored Dockerized API + BullMQ Worker + Managed Postgres + Redis + R2/S3, gated by migration dry-runs.
5. **Production**: Multi-AZ Managed Postgres (PITR + encrypted daily backups), Redis, S3/R2 with versioning, persistent container API + Worker with zero-downtime rolling deploys and automated rollback on `/health/ready` failure.
