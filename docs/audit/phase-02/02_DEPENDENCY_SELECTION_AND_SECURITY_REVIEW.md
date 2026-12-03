# Phase 2C, Dependency Selection and Supply-Chain Security Review

## 1. Selection Principles
- All Phase 2 enterprise dependencies are pinned to exact versions verified against the npm registry under Node.js `v24.13.1`.
- Zero `--force`, zero `--legacy-peer-deps`, zero AI/LLM dependencies, zero Phase 3+ infrastructure (no Redis, BullMQ, S3, OIDC, TipTap, Playwright).
- `typescript` is pinned to `5.9.3` (rather than `7.0.2`) to guarantee compatibility with `typescript-eslint@8.74.0` (`>=4.8.4 <6.1.0`) and NestJS metadata reflection (`emitDecoratorMetadata`).
- `prisma` and `@prisma/client` are both pinned to stable `7.10.1` (avoiding `8.0.0-rc.39`), paired with `@prisma/adapter-pg@7.10.1` and `pg@8.23.1`.

## 2. Exact Pinned Versions
| Package | Exact Version | Workspace Scope | Purpose |
|---|---|---|---|
| `pnpm` (packageManager) | `10.34.9` | Root (`packageManager`) | Workspace package manager via Corepack |
| `turbo` | `2.11.13` | Root `devDependencies` | Monorepo task orchestration & caching |
| `typescript` | `5.9.3` | Root / `packages/tooling` | Type checking & compilation |
| `eslint` | `10.16.0` | Root / `packages/tooling` | Flat-config linting |
| `@eslint/js` | `10.0.1` | `packages/tooling` | ESLint core JS rules |
| `typescript-eslint` | `8.74.0` | `packages/tooling` | TypeScript ESLint rules |
| `globals` | `17.15.0` | `packages/tooling` | Browser/Node global definitions |
| `eslint-plugin-react-hooks` | `7.1.1` | `packages/tooling` | React hooks linting |
| `eslint-plugin-react-refresh` | `0.5.8` | `packages/tooling` | Vite HMR React Fast Refresh rules |
| `vitest` | `5.1.2` | Root / apps / packages | Unit & integration test runner |
| `tsx` | `4.23.15` | `apps/api` | TypeScript execution for local dev |
| `@types/node` | `26.6.11` | Root / backend packages | Node.js TypeScript definitions |
| `zod` | `4.6.7` | `packages/{config,contracts,validation}` | Schema & runtime env validation |
| `prisma` | `7.10.1` | `packages/database` (`devDependencies`) | Prisma CLI & SQL migrations |
| `@prisma/client` | `7.10.1` | `packages/database` | Generated PostgreSQL client |
| `@prisma/adapter-pg` | `7.10.1` | `packages/database` | Prisma 7 PG driver adapter |
| `pg` | `8.23.1` | `packages/database` | PostgreSQL wire driver |
| `@types/pg` | `8.23.1` | `packages/database` (`devDependencies`) | `pg` TypeScript definitions |
| `dotenv` | `18.0.10` | `packages/database`, `apps/api` | Local `.env` loading when configured |
| `@nestjs/core` | `12.6.3` | `apps/api` | NestJS modular monolith runtime |
| `@nestjs/common` | `12.6.3` | `apps/api` | NestJS decorators, pipes, filters |
| `@nestjs/platform-express` | `12.6.3` | `apps/api` | Express HTTP adapter |
| `@nestjs/config` | `12.1.1` | `apps/api` | Configuration module |
| `@nestjs/swagger` | `12.1.3` | `apps/api` | OpenAPI spec generation |
| `@nestjs/testing` | `12.6.3` | `apps/api` (`devDependencies`) | NestJS test utilities |
| `reflect-metadata` | `0.2.2` | `apps/api` | Decorator metadata reflection |
| `rxjs` | `7.8.2` | `apps/api` | NestJS reactive core |
| `helmet` | `8.3.0` | `apps/api` | HTTP security headers |
| `pino` | `10.4.0` | `apps/api` | Structured JSON logger |
| `nestjs-pino` | `5.3.2` | `apps/api` | NestJS Pino logger integration |
| `pino-http` | `11.0.0` | `apps/api` | HTTP request/response structured logging |
| `supertest` | `7.3.2` | `apps/api` (`devDependencies`) | Real HTTP integration testing |
| `@types/supertest` | `7.2.1` | `apps/api` (`devDependencies`) | Supertest TypeScript definitions |
| `react` | `19.3.1` | `apps/web`, `packages/ui` | Unified frontend UI runtime |
| `react-dom` | `19.3.1` | `apps/web` | React DOM renderer |
| `react-router-dom` | `7.18.7` | `apps/web` | Client-side routing |
| `@types/react` | `19.3.3` | `apps/web`, `packages/ui` | React TypeScript definitions |
| `@types/react-dom` | `19.3.0` | `apps/web` | React DOM TypeScript definitions |
| `vite` | `8.4.1` | `apps/web` | Frontend bundler & dev server |
| `@vitejs/plugin-react` | `6.3.1` | `apps/web` | Vite React plugin |
| `jsdom` | `31.0.1` | `apps/web` (`devDependencies`) | DOM environment for Vitest |
| `@testing-library/react` | `16.3.3` | `apps/web` (`devDependencies`) | React component testing |
| `@testing-library/jest-dom` | `8.0.0` | `apps/web` (`devDependencies`) | DOM assertion matchers |

## 3. Supply-Chain Controls
- `pnpm-lock.yaml` is committed at the repository root.
- `pnpm` lifecycle scripts are controlled via `onlyBuiltDependencies` / strict build-script review (only approved native/Prisma/esbuild engines when required).
- `pnpm audit --audit-level=high` is executed after installation and integrated into CI.
