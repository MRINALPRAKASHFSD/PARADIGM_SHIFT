# PARADIGM SHIFT, Proposed Implementation Roadmap (Phases 0-20)

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `27_PROPOSED_IMPLEMENTATION_ROADMAP` |
| **Status** | Proposed, Requires Owner Approval (`28_OPEN_QUESTIONS_AND_DECISIONS.md`) |

---

## 1. Phase Dependency Graph

```mermaid
flowchart TD
  P0["Phase 0: Audit (Done)"] --> P1["Phase 1: Critical Security Containment"]
  P1 --> P2["Phase 2: Monorepo + NestJS + Postgres Foundation"]
  P2 --> P3["Phase 3: Enterprise Identity & Multi-Tenancy"]
  P3 --> P4["Phase 4: Platform & Org Super Admin"]
  P4 --> P5["Phase 5: Configurable Offices, Rooms & Registries"]
  P5 --> P6["Phase 6: Workspace Engine, RBAC, Audit & Workflows"]
  P6 --> P7["Phase 7: Unified @paradigm/ui & App Shell"]
  P7 --> P8["Phase 8: Founders, MD/VC & CEO Offices"]
  P7 --> P9["Phase 9: CTO Office & Engineering Centre"]
  P9 --> P10["Phase 10: R&D Room & CRO Office"]
  P7 --> P11["Phase 11: Documentation Room & Secure Data Room"]
  P9 --> P12["Phase 12: Product & Design Centre + CPO"]
  P7 --> P13["Phase 13: Enterprise HRMS & CHRO"]
  P13 --> P14["Phase 14: Payroll, Finance & CFO Office"]
  P7 --> P15["Phase 15: Marketing, Sales, CRM, CMO & CRO"]
  P14 --> P16["Phase 16: Ops, Procurement, Assets, QA & COO"]
  P10 & P11 & P12 & P15 & P16 --> P17["Phase 17: CLO, CISO & Remaining Corporate Rooms"]
  P17 --> P18["Phase 18: Enterprise Collaboration & Integrations"]
  P18 --> P19["Phase 19: Production Infra, Observability & DR"]
  P19 --> P20["Phase 20: Security Verification, Perf, UAT & Pilot"]
```

---

## 2. Detailed Phase Specifications (Phases 0-20)

> **Standard Cross-Phase Gates**: Every phase from Phase 1 onward must enforce: (a) Strict `organization_id` tenant isolation, (b) Zero AI Slop compliance, (c) Unit + Integration + Tenant-Isolation regression tests, (d) Zero secrets in code, and (e) Explicit rollback plan before merge.

### Phase 0: Complete Engineering Audit *(Completed)*
- **Objective**: Evidence-based baseline discovery before any code changes.
- **Scope**: Static & safe runtime inspection of entire repo. **Prerequisites / Dependencies**: None.
- **Deliverables**: 33 audit files in `docs/audit/phase-00/`. **DB / Security / Testing**: Read-only; zero source edits.
- **Acceptance Criteria / DoD**: All 33 docs written, `git status` shows only `docs/audit/phase-00/`, handoff ready.
- **Risks / Rollback / Exclusions**: Zero code/DB mutations; Phase 1 excluded until owner sign-off.

### Phase 1: Critical Security Remediation & Regression Tests
- **Objective**: Immediately eliminate `SEC-001`-`SEC-016` exploitability in the existing Express/frontend codebase.
- **Scope**: Patch `auth.js` (remove unverified `/auth/google`, strip `role`/`companyName` from `/register`, require invite for `setup-company`, protect `leaveBalances`), `middleware/auth.js` (check `Active` status & `JWT_SECRET`), `employees.js`/`payslips.js`/`tasks.js`/`leaves.js`/`expenses.js`/`documents.js`/`attendance.js`/`departments.js`/`dashboard.js`/`meetings.js`/`notifications.js` (enforce `authorize` + `companyName` filters + field allowlists), `server.js` (JWT Socket.IO auth, exact CORS, `express-rate-limit`, disable prod `MongoMemoryServer` & auto-seed), `dataStore.js` (stop persisting `_loaded`), and `ethicalcheck.yml`.
- **Prerequisites**: Owner approval (`DEC-002`, `DEC-014`). **Dependencies**: Phase 0.
- **Deliverables**: Hardened Express routes, Vitest + Supertest security regression suite, CI lint/test workflow.
- **DB Changes**: Add missing `companyName` values to `seed.js` & repair orphan records (`DEC-002`).
- **Security / Testing / Acceptance / DoD**: All `SEC-001`-`SEC-014` regression tests pass in CI; zero cross-tenant leaks; `npm run lint` & `build` pass.
- **Risks / Rollback / Exclusions**: Breaking old unauthenticated clients -> tag pre-Phase-1 commit for instant revert. Excludes Postgres migration and new UI features.

### Phase 2: Architecture Stabilization & Modernization Foundation
- **Objective**: Establish `pnpm` + Turborepo monorepo, NestJS modular monolith, PostgreSQL 16 + Prisma, and Redis + BullMQ (`ADR-001`-`004`, `006`, `008`).
- **Scope**: Retire root `src/` & `public/`; scaffold `apps/api`, `apps/worker`, `apps/web`, `packages/ui`, `packages/contracts`; migrate core schemas to Prisma + Docker Compose local stack + ETL script (if live Mongo data exists).
- **Prerequisites**: `DEC-001`, `DEC-003`, `DEC-004`. **Dependencies**: Phase 1.
- **Deliverables**: Working monorepo, Prisma migrations, health/readiness probes (`/health/live`, `/health/ready` returning 503 on DB down), OpenAPI spec.
- **DB Changes**: Initial PostgreSQL schema (`23_DATABASE_MODERNIZATION_STRATEGY.md`).
- **Security / Testing / Acceptance / DoD**: Clean `pnpm-lock.yaml` with integrity hashes; API + Worker boot in Docker; reconciliation passes.
- **Risks / Rollback / Exclusions**: ETL mismatch -> dual-verification script + 14-day Mongo snapshot. Excludes new enterprise offices.

### Phase 3: Enterprise Identity, Organization Management & Tenant Isolation
- **Objective**: Replace `companyName` strings with immutable `Organization`, multi-org `OrganizationMembership`, `HttpOnly` rotating refresh sessions, OIDC verification, and PostgreSQL RLS (`ADR-005`).
- **Scope**: User accounts, org provisioning, cryptographic invitations, MFA (TOTP), password reset, session revocation, tenant context middleware + RLS policies.
- **Prerequisites**: `DEC-005`, `DEC-006`, `DEC-012`. **Dependencies**: Phase 2.
- **Deliverables**: `/api/v1/auth/*` and `/api/v1/organizations/*`, multi-org switcher API.
- **DB Changes**: `organizations`, `users`, `organization_memberships`, `sessions`, `invitations`, `rls_policies`.
- **Security / Testing / Acceptance / DoD**: RLS cross-tenant isolation test suite passes 100%; deactivated users blocked immediately.
- **Risks / Rollback / Exclusions**: RLS context leak -> Prisma `$transaction` `SET LOCAL app.org_id` + integration tests. Excludes Super Admin UI.

### Phase 4: Platform Super Admin & Organization Super Admin Control Planes
- **Objective**: Implement strict separation between SaaS Platform Operator plane and Tenant Governance plane (`DEC-007`).
- **Scope**: `/api/v1/platform/*` (tenant provisioning, plans/entitlements, global templates, service health, optional audited break-glass grant) and `/api/v1/org-admin/*` (org structure, users, policies, branding).
- **Prerequisites**: `DEC-007`. **Dependencies**: Phase 3.
- **Deliverables**: Dual-plane guards, Platform Admin & Org Admin APIs + audit streams.
- **DB Changes**: `platform_admins`, `subscription_plans`, `break_glass_grants`.
- **Security / Testing / Acceptance / DoD**: Platform admin blocked from tenant HR/financial/Data Room endpoints without active org-approved grant.
- **Risks / Rollback / Exclusions**: Privilege bleed -> separate route prefix & guard decorator. Excludes billing gateway integration (unless required).

### Phase 5: Configurable Offices, Departments, Rooms & Module Registries
- **Objective**: Deliver backend-enforced configurability for all 14 Executive Offices, 20 Departments, 11 Corporate Rooms, custom units, and modules (`Requirement 3.1`).
- **Scope**: `WorkspaceTemplate`, `ModuleRegistry`, `FeatureRegistry`, `OrganizationWorkspace` (6 lifecycle states), dependency validation, `ConfigRevision` history & rollback.
- **Prerequisites**: `DEC-013`. **Dependencies**: Phase 4.
- **Deliverables**: Registry APIs + `WorkspaceLifecycleGuard` middleware gating API, Socket.IO, and BullMQ jobs.
- **DB Changes**: `workspace_templates`, `organization_workspaces`, `capability_bindings`, `config_revisions`.
- **Security / Testing / Acceptance / DoD**: Disabling `CFO Office` preserves payroll/finance via delegation and returns `403/423` on disabled office routes.
- **Risks / Rollback / Exclusions**: Circular dependencies -> DAG validation on config save + config revision rollback.

### Phase 6: Shared Workspace Engine, Permissions, Audit & Workflow Foundations
- **Objective**: Build shared kernel services powering all workspaces: RBAC/ABAC, multi-hat positions, delegation, immutable audit logs, approval workflows, and private S3/R2 storage (`ADR-007`).
- **Scope**: `ExecutivePositionAssignment`, `ResponsibilityDelegation`, `ApprovalWorkflow` engine, `AuditLogInterceptor`, presigned S3/R2 + ClamAV worker, shared Tasks/Calendars/Notifications/Room Chat.
- **Prerequisites**: `DEC-009`. **Dependencies**: Phase 5.
- **Deliverables**: Reusable Workspace Engine SDK + File Storage service + Audit viewer API.
- **DB Changes**: `executive_positions`, `delegations`, `roles`, `permissions`, `audit_logs`, `approval_workflows`, `file_objects`.
- **Security / Testing / Acceptance / DoD**: Infected upload quarantined; every config/approval mutation writes immutable audit log; multi-hat founder holds CEO+CTO on one account.
- **Risks / Rollback / Exclusions**: Workflow deadlocks -> escalation timeout rules. Excludes specialized office UIs.

### Phase 7: Unified Enterprise Design System & Consolidated Application Shell
- **Objective**: Replace all 3 fragmented frontends and 21k lines of CSS with `@paradigm/ui` + unified `apps/web` shell (`ADR-002`, `DEC-004`, `DEC-011`).
- **Scope**: Tailwind v4 design tokens, WCAG 2.2 AA accessible primitives, unified Light/Dark theme, workspace/hat switcher, Org Admin & Platform Admin consoles, zero AI slop.
- **Prerequisites**: `DEC-004`, `DEC-011`. **Dependencies**: Phase 6.
- **Deliverables**: Unified SPA replacing `frontend-employee` and `frontend-admin`.
- **DB Changes**: None (UI preferences API).
- **Security / Testing / Acceptance / DoD**: Playwright E2E + axe-core WCAG AA checks pass; zero hardcoded mock data or dead buttons.
- **Risks / Rollback / Exclusions**: UI regression -> feature-parity checklist against existing working flows.

### Phase 8: Founders Office, MD / Vice Chairperson Office & CEO Office
- **Objective**: Deliver executive governance workspaces powered by live organizational aggregations.
- **Scope**: Executive KPI scorecards, OKRs, strategic initiatives, decision logs, cross-department escalations, board-packet assembly, multi-hat executive overview.
- **Prerequisites / Dependencies**: Phase 7. **DB Changes**: `okrs`, `key_results`, `executive_decisions`, `initiatives`.
- **Security / Testing / Acceptance / DoD**: Strict executive ACLs; zero fake dashboard stats.

### Phase 9: CTO Office & Engineering and Development Centre
- **Objective**: Deliver technical governance and engineering execution workspaces.
- **Scope**: System/service registry, Architecture Decision Records (ADRs), engineering projects/sprints/backlogs, release checklists, incident/postmortem tracker.
- **Prerequisites / Dependencies**: Phase 7. **DB Changes**: `engineering_projects`, `sprints`, `adrs`, `incidents`, `releases`.
- **Security / Testing / Acceptance / DoD**: Full sprint/ADR/incident lifecycle tests pass.

### Phase 10: Research & Development Room & Chief Research Officer Office
- **Objective**: Build deterministic human R&D lifecycle platform (`17_RESEARCH_AND_DOCUMENTATION_FEASIBILITY.md`).
- **Scope**: Initiatives, proposals, incubator, hypotheses, literature refs, experiment tracking, dataset registry (S3/R2 + SHA-256), PoC scoring rubrics, peer review, innovation budgets, IP disclosures, research journals, product handover.
- **Prerequisites / Dependencies**: Phase 6, Phase 9. **DB Changes**: `rnd_initiatives`, `hypotheses`, `experiments`, `datasets`, `peer_reviews`, `ip_disclosures`, `research_journals`.
- **Security / Testing / Acceptance / DoD**: Zero AI-generated research; IP records strictly ACL-protected.

### Phase 11: Documentation & Knowledge Management Room + Secure Data Room
- **Objective**: Build enterprise wiki/SOP/policy engine and confidential Data Room (`14_DOCUMENT_STORAGE_AUDIT.md`, `17_RESEARCH_AND_DOCUMENTATION_FEASIBILITY.md`).
- **Scope**: Collections, nested folders, TipTap + Markdown editor, templates, comments/mentions, review workflows, immutable revisions + diff/restore, PostgreSQL FTS, policy acknowledgements, deterministic PDF/DOCX/MD export, Data Room watermarking & external guest ACLs.
- **Prerequisites / Dependencies**: Phase 6, Phase 7. **DB Changes**: `doc_collections`, `doc_folders`, `knowledge_docs`, `doc_revisions`, `policy_acknowledgements`, `data_room_shares`.
- **Security / Testing / Acceptance / DoD**: External Data Room users restricted strictly to granted folders; watermarked downloads audited.

### Phase 12: Product Management Centre, Product & Design Studio & CPO Office
- **Objective**: Deliver product discovery, roadmap, PRD linkage, design spec, and release readiness workspaces.
- **Scope**: Roadmaps, feature specs, design review queues, R&D-to-Product handover intake.
- **Prerequisites / Dependencies**: Phase 9, Phase 11. **DB Changes**: `product_roadmaps`, `product_features`, `design_reviews`.

### Phase 13: Enterprise HRMS Modernization, CHRO Office, Recruitment & L&D
- **Objective**: Upgrade prototype HRMS into enterprise workforce lifecycle suite.
- **Scope**: Employee lifecycle (onboarding/probation/transfers/offboarding), timezone-aware shifts & overnight attendance, ACID leave accrual/carryover/holiday calendars, ATS recruitment pipeline, performance review cycles, L&D training records, CHRO analytics.
- **Prerequisites**: `DEC-010`. **Dependencies**: Phase 7. **DB Changes**: `shifts`, `holiday_calendars`, `leave_ledgers`, `job_postings`, `candidates`, `performance_cycles`, `training_records`.
- **Security / Testing / Acceptance / DoD**: Concurrent leave approvals cannot overdraw balances; overnight shifts compute exact hours.

### Phase 14: Payroll Engine, Financial Management, Expenses & CFO Office
- **Objective**: Replace static payroll/reporting facades with deterministic financial ledgers.
- **Scope**: Salary structures, statutory/custom earning & deduction rules, multi-step payroll runs, server-generated PDF payslips, departmental budgets, cost centers, expense reimbursement & receipt verification, CFO P&L/cashflow summaries.
- **Prerequisites**: `DEC-010`, Phase 13. **DB Changes**: `salary_structures`, `payroll_runs`, `payslip_line_items`, `budgets`, `cost_centers`.
- **Security / Testing / Acceptance / DoD**: Payroll run is idempotent, `NUMERIC(14,2)` reconciled to zero variance, strict `payslip:read` BOLA tests pass.

### Phase 15: Marketing, Sales, CRM, Customer Success, CMO & CRO Offices
- **Objective**: Deliver revenue, brand, pipeline, and customer operations centres.
- **Scope**: Campaign budgets & calendars (CMO/Marketing), leads/accounts/deals/pipeline (Sales/CRM/CRO), support tickets/SLAs/onboarding health (Customer Success).
- **Prerequisites / Dependencies**: Phase 7. **DB Changes**: `campaigns`, `crm_accounts`, `crm_contacts`, `crm_deals`, `support_tickets`.

### Phase 16: Business Operations, Procurement, Vendor, Asset Management, QA & COO Office
- **Objective**: Deliver operational execution, asset lifecycle, vendor/PO workflows, and QA management.
- **Scope**: Vendor registry, purchase requisitions/POs (budget-checked against Phase 14), hardware/software asset inventory & assignments, QA test plans/runs, SOP/SLA tracking (COO).
- **Prerequisites / Dependencies**: Phase 14. **DB Changes**: `vendors`, `purchase_orders`, `assets`, `asset_assignments`, `qa_test_plans`.

### Phase 17: CLO, CISO & Remaining Corporate Rooms
- **Objective**: Complete Legal/Compliance (CLO), IT/Cybersecurity (CISO), and all remaining Corporate Rooms (Board, Conference, Investor, Innovation, War, Launch, Learning, Business Review, Common, Custom).
- **Scope**: Contract lifecycle & compliance obligations (CLO), access reviews/security incidents/asset posture (CISO), room agendas/minutes/votes/action items.
- **Prerequisites / Dependencies**: Phases 10, 11, 12, 15, 16. **DB Changes**: `contracts`, `compliance_obligations`, `security_reviews`, `room_sessions`, `board_resolutions`.

### Phase 18: Enterprise Collaboration & External Integrations
- **Objective**: Add deterministic calendar/recurrence/ICS, enterprise SAML/OIDC SSO, webhooks, and email/SMTP/Slack/accounting connectors.
- **Prerequisites / Dependencies**: Phase 17. **DB Changes**: `sso_providers`, `webhook_endpoints`, `webhook_deliveries`, `calendar_recurrences`.

### Phase 19: Production Infrastructure & Operational Readiness
- **Objective**: Finalize Dockerized production deployment, Terraform/IaC, OpenTelemetry + Pino + Sentry, automated Postgres PITR backups, DR restore drills, and runbooks.
- **Prerequisites**: `DEC-008`, Phase 18. **DB Changes**: Partitioning/archival policies on `audit_logs`.

### Phase 20: Independent Security Verification, Performance Testing, UAT & Pilot
- **Objective**: Execute independent pentest, OWASP ASVS verification, k6 load testing, full UAT across startup & multi-dept org profiles, and controlled production pilot.
- **Prerequisites / Dependencies**: Phase 19. **Acceptance Criteria**: Zero `CRITICAL`/`HIGH` open security findings, verified DR restore, owner sign-off.
