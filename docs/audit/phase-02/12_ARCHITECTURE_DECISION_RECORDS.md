# Phase 2AB, Architecture Decision Records (Phase 2)

- **ADR-20-01 (`pnpm` + Turborepo)**: Adopted `pnpm@10.34.9` (`onlyBuiltDependencies`) and `turbo@2.11.13` scoped strictly to `apps/*` and `packages/*`, leaving legacy npm apps isolated.
- **ADR-20-02 (TypeScript `5.9.3`)**: Pinned TypeScript `5.9.3` instead of `7.0.2` to preserve `typescript-eslint@8.74.0` peer compatibility and NestJS decorator metadata emission.
- **ADR-20-03 (Prisma `7.10.1` + `@prisma/adapter-pg`)**: Adopted stable Prisma 7.10.1 with `prisma.config.ts` and bounded `pg.Pool` instead of `8.0.0-rc.39`.
- **ADR-20-04 (Dual PostgreSQL Roles)**: Separated `paradigm_shift_migrator` (migrations) from `paradigm_shift_app` (runtime `NOSUPERUSER`, `NOBYPASSRLS`, no DDL) to enforce least privilege and prepare for Phase 3 RLS.
- **ADR-20-05 (NestJS Explicit `@Inject` + Global `RuntimeConfigModule`)**: Combined explicit `@Inject()` tokens with `RuntimeConfigModule.forRoot()` so DI works identically under both `tsc` and Vite OXC in Vitest.
- **ADR-20-06 (Supply-Chain Override `effect@^3.22.1`)**: Pinned `effect@^3.22.1` in `pnpm.overrides` to eliminate `GHSA-7589-6fvf-x4pw` without breaking Prisma 7 CLI config loading.
