# Tenancy and Row-Level Security (RLS) Architecture Design

## 1. Purpose
This document defines the multi-tenant PostgreSQL isolation model to be implemented in Phase 3+. No tenant or business tables are created in Phase 2; instead, Phase 2 establishes the role separation (`paradigm_shift_migrator` vs. `paradigm_shift_app`) that makes PostgreSQL RLS enforceable.

## 2. Role Separation Requirement
- `paradigm_shift_migrator` owns tables and runs migrations; it is never used by the API runtime.
- `paradigm_shift_app` is `NOSUPERUSER` and `NOBYPASSRLS`, ensuring PostgreSQL enforces every `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` policy on all runtime queries.

## 3. Tenant Context Propagation Pattern (Phase 3+)
1. Every authenticated API request resolves `organization_id` from a verified session/token, never from an untrusted client body or query parameter.
2. Within a Prisma transaction (`$transaction`), the API executes `SET LOCAL app.current_organization_id = '<uuid>'` before querying tenant-scoped tables.
3. `SET LOCAL` scopes the PostgreSQL GUC to the current transaction only, preventing connection-pool cross-tenant leakage across `pg.Pool` clients.

## 4. Standard RLS Policy Template (Phase 3+)
```sql
ALTER TABLE tenant_scoped_table ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_scoped_table FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON tenant_scoped_table
  USING (
    organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );
```
Fail-closed behavior: if `app.current_organization_id` is unset or empty, `NULLIF(..., '')` evaluates to `NULL`, and `organization_id = NULL` evaluates to `UNKNOWN` (denying all rows).
