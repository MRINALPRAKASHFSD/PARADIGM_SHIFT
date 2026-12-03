# Phase 2AA, CI/CD Workflow Specification

## 1. Enterprise CI Workflow (`.github/workflows/enterprise-ci.yml`)
Triggered on pushes to `enterprise/**` and pull requests targeting `main` or `enterprise/**`.
- **PostgreSQL 16 Service Container**: Runs `postgres:16` with `pg_isready` health check.
- **Frozen Install & Prisma Setup**: Uses `pnpm/action-setup@v4`, Node.js `24`, `pnpm install --frozen-lockfile`, `pnpm db:generate`, and `pnpm db:migrate:deploy`.
- **Least-Privilege CI Role**: Provisions `paradigm_shift_app` (`NOSUPERUSER`, `NOBYPASSRLS`) for integration tests.
- **Full Verification Gates**: Executes `pnpm check` (`lint`, `typecheck`, `test`, `build`) and `pnpm audit --audit-level=high`.

## 2. Legacy CI Workflow
Existing `.github/workflows/ethicalcheck.yml` remains intact to continue validating legacy Phase 1 containment tests.
