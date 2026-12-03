# Phase 2V-2X, Security Controls and Supply-Chain Hardening

## 1. Runtime & API Security
- **Fail-Closed Startup**: `loadApiConfig` aborts startup if `DATABASE_URL` is not PostgreSQL, `CORS_ORIGINS` is missing/wildcard, or ports/log levels are invalid.
- **Least-Privilege DB Access**: `apps/api` connects exclusively as `paradigm_shift_app` (`NOSUPERUSER`, `NOBYPASSRLS`, no DDL privileges on `public`).
- **Response Sanitization**: `GlobalHttpExceptionFilter` masks stack traces and internal error messages on 5xx responses; Pino redacts `authorization` and `cookie` headers.
- **HTTP Headers**: Helmet CSP and `x-content-type-options: nosniff` verified via Supertest integration tests.

## 2. Supply-Chain Controls
- `pnpm-workspace.yaml` restricts build scripts via `onlyBuiltDependencies` (`@prisma/engines`, `esbuild`, `prisma`), blocking arbitrary third-party postinstall scripts (observed blocking `@scarf/scarf@1.4.0`).
- `pnpm.overrides` pins `effect@^3.22.1` to remediate `GHSA-7589-6fvf-x4pw` (`effect <=3.22.0` ReDoS in `prisma>@prisma/config>effect`).
- `pnpm audit --audit-level=high` reports `No known vulnerabilities found`.
