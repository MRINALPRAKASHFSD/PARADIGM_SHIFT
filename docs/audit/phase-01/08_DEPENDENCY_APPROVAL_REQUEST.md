# PARADIGM SHIFT, Dependency & Tooling Approval Request

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_08_DEPENDENCY_APPROVAL_REQUEST` |
| **Status** | **Awaiting Explicit Owner Authorization** (Nothing installed in Phase 1) |

---

## 1. Proposed Dependencies & Tooling (Not Installed)

| Package / Tool | Version / Range | When Needed | Class | Purpose & Why Existing Tools Insufficient | Security Notes | Proposed Command | Affected Files | Blocks Gate? |
|---|---|---|---|---|---|---|---|---|
| **Existing Lockfile Install** (`backend`, `frontend-employee`, `frontend-admin`) | Per existing `package-lock.json` | **Immediate (Post-Phase 1 Verification)** | Prod + Dev | Existing `node_modules/` are absent; required to run Vite builds, ESLint, and Express HTTP server | Run `npm ci` (never `npm install`) once approved | `npm --prefix backend ci && npm --prefix frontend-employee ci && npm --prefix frontend-admin ci` | Creates `node_modules/` only | Blocks full HTTP/Vite runtime verification |
| `pnpm` + `turbo` | `pnpm@^9`, `turbo@^2` | **Phase 2** | Dev / Workspace | Monorepo workspace isolation (`apps/api`, `apps/web`, `packages/ui`) | Deterministic `pnpm-lock.yaml` with strict peer checks | `corepack enable && pnpm -v` | Root `pnpm-workspace.yaml`, `turbo.json` | Phase 2 |
| `typescript`, `tsx`, `@types/node` | `typescript@^5.7` | **Phase 2** | Dev | End-to-end type safety across API, worker, and UI | Eliminates runtime typo/undefined bugs | `pnpm add -Dw typescript tsx @types/node` | `tsconfig.json` | Phase 2 |
| `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/swagger`, `zod` | NestJS `^11`, `zod@^3` | **Phase 2** | Prod | Modular monolith DI, declarative Guards, OpenAPI, DTO validation | Mature, audited enterprise framework | `pnpm --filter @paradigm/api add ...` | `apps/api/package.json` | Phase 2 |
| `prisma`, `@prisma/client`, `pg` | `^6` / `pg@^8` | **Phase 2** | Prod + Dev | PostgreSQL 16 ORM, migrations, ACID ledgers, RLS integration | Parameterized SQL prevents injection | `pnpm --filter @paradigm/api add prisma @prisma/client pg` | `apps/api/prisma/schema.prisma` | Phase 2 |
| `vitest`, `supertest`, `@playwright/test` | `vitest@^3`, `supertest@^7`, `playwright@^1.50` | **Phase 2** | Dev | Fast API integration, RLS tenant-isolation, and browser E2E testing | Replaces broken `test-workspace.js` | `pnpm add -Dw vitest supertest @playwright/test` | `tests/`, CI | Phase 2 |
| `ioredis`, `bullmq`, `@socket.io/redis-adapter` | `ioredis@^5`, `bullmq@^5` | **Phase 2 / 6** | Prod | Background jobs (payroll, exports, scans) & horizontal Socket.IO | Requires Redis server | `pnpm --filter @paradigm/api add ...` | `apps/api`, `apps/worker` | Phase 2/6 |
| `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `file-type` | AWS SDK `^3` | **Phase 6** | Prod | Private S3/R2 presigned uploads & magic-byte MIME verification | Eliminates metadata-only stubs | `pnpm --filter @paradigm/api add ...` | `apps/api` | Phase 6 |
| `google-auth-library` (or `openid-client`) | `^9` / `^6` | **Phase 3** | Prod | Server-side OIDC/Google ID token verification (replaces disabled `/auth/google`) | Cryptographic JWKS verification | `pnpm --filter @paradigm/api add google-auth-library` | `apps/api` | Phase 3 |
