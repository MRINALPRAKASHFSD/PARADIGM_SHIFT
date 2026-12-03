# PARADIGM SHIFT, Enterprise Future Domain Gap Analysis

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `21_ENTERPRISE_GAP_ANALYSIS` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` (current) / `NOT IMPLEMENTED` (target enterprise domains) |

---

## 1. Control Planes & Core Platforms

| Target Domain | Existing Reusable Code | Missing Capabilities (Models, Services, APIs, UI) | Complexity | Priority |
|---|---|---|---|---|
| **Platform Super Admin** | None | `PlatformAdmin`, `TenantProvisioning`, `Plan/Entitlement`, `GlobalTemplateRegistry`, zero-trust tenant health/billing console (`15_SUPER_ADMIN_AND_CONFIGURATION_AUDIT.md`) | **L** | **P0 (Phase 4)** |
| **Organization Super Admin** | `CompanySettings.js`, `CompanySettings.jsx` (shell) | `Organization`, `OrganizationMembership`, `WorkspaceConfig`, `ExecutivePositionAssignment`, `ResponsibilityDelegation`, `ConfigRevision`, `AuditLog` | **XL** | **P0 (Phase 3-5)** |
| **Workspace Engine** | `Layout.jsx` nav filtering concept | `WorkspaceTemplate`, `OrganizationWorkspace`, 6-state lifecycle guard, module/feature registry (`16_ENTERPRISE_WORKSPACE_FEASIBILITY.md`) | **XL** | **P0 (Phase 5-6)** |

---

## 2. Executive Offices (14 Target Offices, `0%` Implemented Today)

| Executive Office | Reusable Code | Missing Domain Models, Workflows & Interfaces | Complexity | Priority |
|---|---|---|---|---|
| **Founders Office** | `Announcements`, `Dashboard` KPI concept | Equity/cap-table summary, strategic OKRs, board-packet prep, multi-hat executive switcher, cross-office executive brief, founder decisions ledger | **L** | **P1 (Phase 8)** |
| **MD / Vice Chairperson Office** | None | Governance oversight, cross-department escalations, policy sign-offs, executive review calendar, delegation oversight | **M** | **P1 (Phase 8)** |
| **CEO Office** | `Dashboard`, `Meetings`, `Announcements` | Company-wide OKRs, executive KPI scorecard (live DB aggregations), inter-department alignment, townhall/announcement approvals | **L** | **P1 (Phase 8)** |
| **CTO Office** | `Tasks` (basic), `Departments` | Architecture Decision Records (ADRs), tech-stack/service registry, incident/SLA tracker, engineering capacity & R&D oversight | **L** | **P1 (Phase 9)** |
| **CMO Office** | None | Brand guidelines registry, campaign budgets, funnel/attribution metrics, launch calendar, marketing asset approvals | **L** | **P2 (Phase 15)** |
| **CFO Office** | `Payslip`, `Expense` (basic CRUD) | Org budgets, cost-center allocations, payroll run sign-off, P&L/cashflow ledgers, vendor invoice approvals, financial audit exports | **XL** | **P1 (Phase 14)** |
| **COO Office** | `Attendance`, `Departments` | Operational SLAs, SOP compliance, procurement/vendor/asset oversight, facility & business continuity tracking | **L** | **P2 (Phase 16)** |
| **CPO / CHRO / CISO / CRO(Research) / CLO / CRO(Revenue) / Custom Offices** | `Leave`, `User`, `Document` (HR) | Product roadmaps (CPO), workforce planning & comp bands (CHRO), security/access reviews (CISO), IP/R&D portfolio (CRO-R), contracts/compliance (CLO), revenue/pipeline targets (CRO-Rev), custom office templates | **M-L each** | **P2-P3 (Phases 10-17)** |

---

## 3. Departments & Operational Centres (20 Target Centres)

- **Research & Development Room** (`NOT IMPLEMENTED`, **XL**, Phase 10): Initiatives, proposals, hypotheses, literature refs, experiment runs, dataset registry, PoC scoring, peer review, IP disclosures (`17_RESEARCH_AND_DOCUMENTATION_FEASIBILITY.md`).
- **Documentation & Knowledge Management Room** (`NOT IMPLEMENTED`, **XL**, Phase 11): Nested collections, TipTap/Markdown editor, ADRs/PRDs/SOPs/Policies, inline comments, revision diff/restore, policy acknowledgements, FTS, PDF/DOCX export (`17_RESEARCH_AND_DOCUMENTATION_FEASIBILITY.md`).
- **Human Resources, Attendance, Leaves, Payroll** (`PARTIALLY IMPLEMENTED`, **XL**, Phases 13-14): Existing Mongoose CRUD & employee portal views provide workflow patterns, but require ACID leave ledgers, timezone-aware shift/attendance rules, salary-structure payroll engine, and recruitment/onboarding/performance modules.
- **Engineering Centre, Product Management, Product & Design Studio, QA, DevOps & Infrastructure** (`NOT IMPLEMENTED`, **L-XL**, Phases 9, 12, 16): Sprints/backlogs, release checklists, design specs, test-plan/defect registries, deployment/runbook/incident logs.
- **Finance & Accounting, Marketing, Sales & CRM, Customer Success, Legal & Compliance, IT & Cybersecurity, Procurement & Vendor, Asset Management, Business Operations, L&D, Custom Departments** (`NOT IMPLEMENTED` except basic `Expense`, **M-XL**, Phases 14-17): Built as Workspace Engine capability plugins sharing RBAC, approvals, object storage, and audit logs.

---

## 4. Corporate Rooms (11 Target Rooms, `0%` Implemented Today)

- **Secure Data Room** (**L**, Phase 11): Private S3/R2 storage, strict external/investor ACLs, time-boxed access, dynamic PDF watermarking, view/download audit logs (`14_DOCUMENT_STORAGE_AUDIT.md`).
- **Board Room, Investor Room, Innovation Room, War Room, Launch Room, Learning Room, Business Review Room, Conference Room, Common Room, Custom Rooms** (**M each**, Phases 10-17): Instantiated from `WorkspaceTemplate` (`ROOM`) with shared agendas, minutes, decisions, action items, room-scoped chat, and shared documents (`16_ENTERPRISE_WORKSPACE_FEASIBILITY.md`).
