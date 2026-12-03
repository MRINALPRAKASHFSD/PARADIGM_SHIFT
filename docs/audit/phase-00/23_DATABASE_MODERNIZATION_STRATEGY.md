# PARADIGM SHIFT, Database Modernization Feasibility Strategy

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `23_DATABASE_MODERNIZATION_STRATEGY` |
| **Recommendation** | **Option B, Migrate to PostgreSQL 16 + Prisma** (`ADR-004`) |

---

## 1. Option Comparison Across 15 Evaluation Criteria

| Criterion | Option A: Strengthen MongoDB | Option B: Migrate to PostgreSQL 16 + Prisma (Recommended) | Option C: Incremental Hybrid (Mongo + Postgres) |
|---|---|---|---|
| **Employee Relationships & Org Hierarchy** | Manual `.populate()`, string `department` joins, no FK cascades | **Native FKs, recursive CTEs / closure tables, strict integrity** | Split cross-DB joins impossible natively |
| **Tenant Isolation** | App-layer filter only (easily forgotten, `SEC-005`) | **App filter + PostgreSQL Row-Level Security (RLS) defense-in-depth** | Inconsistent isolation across two engines |
| **Payroll, Finance & Transactional Integrity** | Floating-point `Number`; transactions require replica set | **ACID transactions, `NUMERIC(14,2)` / integer minor units, ledger constraints** | Distributed 2-phase commit complexity |
| **Approval Workflows & Auditability** | No schema enforcement on state transitions | **Strict enums, transactional outbox + append-only `audit_logs`** | Fragmented audit trails |
| **Reporting & Query Performance** | Aggregation pipelines; currently 0 secondary indexes | **Window functions, CTEs, composite B-tree & GIN `tsvector` FTS** | Dual query languages |
| **Dev & Operational Complexity** | Low initial change; high long-term bug rate | **High clarity via Prisma migrations; single DB to backup/PITR** | Highest operational & DevOps burden |
| **Data Preservation & Migration Risk** | Zero ETL | **Low risk if ETL reconciles `companyName: ''` orphans; trivial if demo-only (`DEC-002`)** | Prolonged dual-write sync risk |
| **Future Maintainability** | Poor for 45+ relational enterprise domains | **Superior** | Poor |

---

## 2. Target Core Domain Relationships

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : has
  USERS ||--o{ ORGANIZATION_MEMBERSHIPS : holds
  ORGANIZATION_MEMBERSHIPS ||--o{ EXECUTIVE_POSITIONS : "multi-hat"
  ORGANIZATIONS ||--o{ WORKSPACES : contains
  WORKSPACES ||--o{ WORKSPACES : "parent/child"
  ORGANIZATION_MEMBERSHIPS ||--o{ WORKSPACE_MEMBERSHIPS : joins
  ORGANIZATIONS ||--o{ EMPLOYEES : employs
  EMPLOYEES ||--o{ ATTENDANCE_RECORDS : logs
  EMPLOYEES ||--o{ LEAVE_REQUESTS : submits
  EMPLOYEES ||--o{ PAYSLIPS : receives
  ORGANIZATIONS ||--o{ PAYROLL_RUNS : executes
  PAYROLL_RUNS ||--o{ PAYSLIPS : generates
  ORGANIZATIONS ||--o{ AUDIT_LOGS : records
```

---

## 3. Existing 14 Mongoose Models -> PostgreSQL Mapping

| Mongoose Model | Target PostgreSQL Table(s) | Key Transformation |
|---|---|---|
| `User` | `users`, `organizations`, `organization_memberships`, `employees`, `employee_bank_accounts` (encrypted), `leave_balances` | Decouple global auth identity from org membership & HR profile; scope `employee_code` to `organization_id` |
| `CompanySettings` | `organizations`, `organization_configs`, `config_revisions` | Replace `companyName` key with `organization_id` FK + versioned history |
| `Department` | `workspaces` (`type = 'DEPARTMENT'`) | Scoped unique `(organization_id, slug)`; replace string `head` with `membership_id` |
| `Attendance` | `attendance_records` | UTC `timestamptz` `clock_in_at`/`clock_out_at` + `work_date` supporting overnight shifts |
| `Leave` | `leave_requests`, `leave_ledger_entries` | Immutable accrual/deduction ledger + transactional state machine |
| `Payslip` | `payroll_runs`, `payslips`, `payslip_line_items` | `NUMERIC(14,2)` precision; unique `(organization_id, employee_id, payroll_run_id)` |
| `Expense` | `expenses`, `file_objects` | `NUMERIC(14,2)`, receipt `file_object_id` FK, approval workflow link |
| `Document` | `file_objects`, `employee_documents` | Real S3/R2 storage keys, SHA-256, ClamAV status, classification |
| `Task` | `tasks`, `task_subtasks` | Relational `workspace_id`, `assignee_membership_id`, `created_by_id` |
| `Meeting` | `meetings`, `meeting_participants` | Join table instead of `[ObjectId]` array; UTC `starts_at`/`ends_at` |
| `Announcement` | `announcements` | `workspace_id` / org-wide target + read receipts |
| `Notification` | `notifications` | `organization_id` + `recipient_user_id` + deterministic event triggers |
| `Message` | `channel_messages` | `workspace_id` / channel scoped + cursor pagination |
| `WorkspaceNote` | `personal_notes` | Scoped by `(organization_id, user_id)` |

---

## 4. Migration Sequence, Reconciliation & Rollback
1. **Sequence**: Confirm live data existence (`DEC-002`) -> Freeze/repair `companyName: ''` orphans -> Export MongoDB BSON/JSON -> Transform & load into Postgres in FK order (`organizations` -> `users` -> `memberships` -> `workspaces` -> `employees` -> ledgers/records) inside staging -> Run reconciliation -> Cut over DNS/API.
2. **Reconciliation**: Compare per-org row counts, `SUM(payslips.net_pay)`, `SUM(expenses.amount)`, and `leave_balances` totals between MongoDB and PostgreSQL; require `0` discrepancy.
3. **Rollback**: Keep MongoDB read-only snapshot for 14 days post-cutover; if critical defect occurs before new Postgres-only modules write, revert API deployment to pre-cutover tag.
4. **Relative Complexity**: **Medium-High (`L`)** if real production Atlas data exists; **Low (`S`)** if current deployment only holds `seed.js` demo data.
