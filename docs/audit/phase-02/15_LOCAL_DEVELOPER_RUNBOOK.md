# Phase 2, Local Developer Onboarding & Runbook

## 1. Prerequisites
- Node.js `>=24.0.0`, Corepack (`pnpm@10.34.9`), PostgreSQL 16 running locally on `127.0.0.1:5432`.

## 2. First-Time Setup
1. Copy `.env.example` to `.env` in `packages/database/`, `apps/api/`, and `apps/web/` (or use provisioned local credentials).
2. Install dependencies: `pnpm install --frozen-lockfile`
3. Generate Prisma Client: `pnpm db:generate`
4. Apply migrations: `pnpm db:migrate:deploy`

## 3. Daily Verification Commands
- Full check: `pnpm check` (`turbo run lint typecheck test build`)
- Start API + Web dev servers: `pnpm dev`
- Security audit: `pnpm audit --audit-level=high`
- Legacy regression suite: `pnpm legacy:test`
