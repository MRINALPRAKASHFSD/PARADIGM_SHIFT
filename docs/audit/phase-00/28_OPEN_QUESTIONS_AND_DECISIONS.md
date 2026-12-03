# PARADIGM SHIFT, Open Questions & Owner Decisions Required

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `28_OPEN_QUESTIONS_AND_DECISIONS` |
| **Phase** | Phase 0 Gate, Required Before Phase 1 / Phase 2 Execution |
| **Status** | Awaiting Repository Owner & External Architecture Reviewer Approval |

---

## 1. Purpose

Phase 0 uncovered critical security flaws, architectural split-brains, and major foundational gaps between the existing MERN HRMS prototype and the target **Configurable Digital Corporate Headquarters**. Before engineering begins on Phase 1 (Security Containment) and Phase 2 (Architecture & Database Modernization), the repository owner must explicitly resolve the **14 architectural, operational, and product governance decisions** below.

Each decision lists the audit context, concrete options, engineering recommendation, and which phase is gated by the decision.

---

## 2. Architecture & Technology Stack Decisions

### `DEC-001`, Primary Transactional Database: PostgreSQL Migration vs Strengthened MongoDB
- **Gates**: Phase 2, Phase 3, and all subsequent domain phases (`ADR-004`, [23_DATABASE_MODERNIZATION_STRATEGY.md](./23_DATABASE_MODERNIZATION_STRATEGY.md)).
- **Context**: The existing database uses 14 flat Mongoose schemas without transactions, foreign keys, secondary indexes, or immutable tenant IDs (`08_DATABASE_AUDIT.md`). The target system requires multi-ledger payroll, double-entry-grade budget/expense tracking, complex workspace RBAC/delegation graphs, versioned documents, and strict row-level tenant isolation.
- **Options**:
  - **Option A**: Retain MongoDB + Mongoose, add replica-set transactions, `organizationId` ObjectIds, Zod validation, and compound indexes.
  - **Option B (Recommended)**: Migrate primary transactional storage to **PostgreSQL 16 + Prisma** (with PostgreSQL Row-Level Security as defense-in-depth and `NUMERIC(14,2)` / integer minor-unit monetary columns).
  - **Option C**: Hybrid transition (keep MongoDB for legacy HR while building new offices on PostgreSQL, highest operational friction).
- **Owner Decision Required**: Approve **Option B (PostgreSQL 16 + Prisma)** as the single transactional database from Phase 2 onward, and confirm whether any live MongoDB Atlas production data currently exists that must be migrated vs clean schema cutover.

### `DEC-002`, Live Production Data Existence & Preservation Scope
- **Gates**: Phase 1 & Phase 2 ([08_DATABASE_AUDIT.md](./08_DATABASE_AUDIT.md), [23_DATABASE_MODERNIZATION_STRATEGY.md](./23_DATABASE_MODERNIZATION_STRATEGY.md)).
- **Status of Live DB**: `UNKNOWN` (Phase 0 strictly avoided connecting to or inspecting any remote production database).
- **Question for Owner**:
  1. Are real organizations or real employee PII/financial records currently stored in a live MongoDB Atlas cluster behind `https://mini-project-paradigm-shift-5y6i.vercel.app` or `frontend-employee-taupe.vercel.app`?
  2. Or does the live deployment contain only synthetic `seed.js` demo data (`Vikram Patel`, `Rajesh Kumar`, etc.)?
- **Impact**: If only synthetic demo data exists, Phase 2 can cut over directly to PostgreSQL without dual-read/ETL reconciliation overhead. If real customer data exists, **immediate emergency rotation of `JWT_SECRET`** (`SEC-001`-`SEC-004` exposure) and a formal ETL + reconciliation pipeline are mandatory.

### `DEC-003`, Backend Framework: NestJS (TypeScript) vs Modularized Express 5 (TypeScript)
- **Gates**: Phase 2 (`ADR-003`, [22_TARGET_ARCHITECTURE_OPTIONS.md](./22_TARGET_ARCHITECTURE_OPTIONS.md)).
- **Options**:
  - **Option A (Recommended)**: **NestJS (on Express adapter) + TypeScript** inside a Modular Monolith, provides built-in dependency injection, strict module encapsulation across 45+ offices/departments/rooms, declarative Guards (`TenantGuard`, `WorkspaceStateGuard`, `PermissionsGuard`), Interceptors (`AuditLogInterceptor`), Pipes (Zod/`class-validator`), and `@nestjs/swagger` OpenAPI generation.
  - **Option B**: **Modularized Express 5 + TypeScript + Zod + tsyringe/manual DI**, preserves familiarity with raw Express middleware (`backend/server.js`) with slightly smaller framework surface area, but requires custom-building guard/module/OpenAPI conventions that NestJS standardizes out of the box.
- **Owner Decision Required**: Confirm **NestJS (TypeScript)** vs **Modularized Express 5 (TypeScript)** for Phase 2. *(Note: Phase 1 security hotfixes apply directly to the existing Express codebase first if the current deployment remains online during Phase 2.)*

### `DEC-004`, Frontend Consolidation: Single Unified SPA vs Separate Admin & Employee Portals
- **Gates**: Phase 2 & Phase 7 (`ADR-002`, [04_FRONTEND_AUDIT.md](./04_FRONTEND_AUDIT.md), [05_UI_UX_AUDIT.md](./05_UI_UX_AUDIT.md)).
- **Context**: Currently, `frontend-employee/`, `frontend-admin/`, and stale root `src/` duplicate layouts, auth stores, Axios clients, Socket clients, and 21,241 lines of conflicting CSS. Worse, in the target product vision, **a single user (e.g., a Founder holding CEO + CTO + HR responsibilities, or a Department Head who is also an employee)** must directly switch between personal self-service, executive offices, department administration, and organization governance under **one account** without logging into separate `/admin` and `/` React apps.
- **Recommendation**:
  1. Immediately **retire root `src/`** and root `public/`.
  2. Consolidate `frontend-employee` and `frontend-admin` into **one unified React 19 + TypeScript + Vite Enterprise Application Shell** (`apps/web`) with a context switcher (Personal Hub · Executive Offices · Departments · Corporate Rooms · Org Admin · Platform Console) backed by a shared `@paradigm/ui` component library.
- **Owner Decision Required**: Approve retiring root `src/` and consolidating into a single unified web application shell vs maintaining separate deployable portals.

---

## 3. Identity, Security & Multi-Tenancy Decisions

### `DEC-005`, Authentication Strategy: Self-Hosted Enterprise Auth vs External Identity Provider (Firebase / OIDC)
- **Gates**: Phase 1 & Phase 3 (`ADR-005`, [09_AUTHENTICATION_AUTHORIZATION_AUDIT.md](./09_AUTHENTICATION_AUTHORIZATION_AUDIT.md)).
- **Context**: `frontend-employee/src/config/firebase.js` currently uses Firebase Client Auth **only** for the Google OAuth popup (and then sends an unverified email to `POST /api/auth/google`), while `frontend-admin/src/config/firebase.js` disables Firebase completely (`FIREBASE_CONFIGURED = false`), and email/password login uses local `bcryptjs` hashes in MongoDB.
- **Options**:
  - **Option A (Recommended)**: **First-Party Backend Auth Engine + Standard OIDC/OAuth2 Verification**, Backend owns credentials (`Argon2id`/`bcrypt`), short-lived JWT access tokens (`15m`), rotating `HttpOnly` refresh sessions in DB, TOTP MFA, invite tokens, and verifies Google/Microsoft OAuth2/OIDC ID tokens directly via `google-auth-library` / JWKS **without requiring the heavy Firebase client SDK**. Enterprise SAML/OIDC SSO can be added cleanly in Phase 18.
  - **Option B**: **Firebase Authentication as Full Identity Provider**, Require `firebase-admin` on the backend to verify Firebase ID tokens for all flows (locks platform identity to Google Firebase pricing/quotas).
- **Owner Decision Required**: Approve **Option A (First-Party Backend Auth + Direct Google/OIDC JWKS Verification, removing Firebase SDK dependency)** or **Option B (`firebase-admin` verification)**.

### `DEC-006`, Public Self-Registration Policy vs Invite-Only / Org-Provisioning Flow
- **Gates**: Phase 1 & Phase 3 (`SEC-002`, `SEC-008`, [11_MULTITENANCY_AUDIT.md](./11_MULTITENANCY_AUDIT.md)).
- **Context**: Today, anyone can self-register (`POST /api/auth/register`) and attach themselves to any company name (`POST /api/auth/setup-company`) with zero verification.
- **Recommendation**:
  1. Public sign-up may ONLY **provision a brand-new Organization** (making the creator the `ORG_SUPER_ADMIN` of that new organization after email verification), OR **redeem a cryptographically signed, single-use invitation token** issued by an existing organization's admin.
  2. Completely abolish open "type a company name to join" (`mode: 'join'` without signed invite/admin approval).
- **Owner Decision Required**: Confirm whether public self-service **new-organization onboarding** should be enabled in production or gated behind Platform Super Admin approval / waitlist during initial rollout.

### `DEC-007`, Platform Super Admin Customer Data Access Policy (Zero-Trust vs Break-Glass)
- **Gates**: Phase 4 ([15_SUPER_ADMIN_AND_CONFIGURATION_AUDIT.md](./15_SUPER_ADMIN_AND_CONFIGURATION_AUDIT.md)).
- **Context**: Product Requirement 3.2 mandates that Platform Super Admin manages platform infrastructure, organizations, subscriptions, and health *without automatically receiving unrestricted access to confidential customer data*.
- **Options**:
  - **Option A (Strict Zero Access)**: Platform Super Admin can never view tenant HR/financial/R&D/Data Room records under any circumstance (metadata, tenant counts, billing, and health metrics only).
  - **Option B (Recommended, Audited Tenant-Approved Break-Glass Support Grant)**: Default zero access to tenant business records; an `ORG_SUPER_ADMIN` can explicitly grant a time-boxed (e.g., 1-hour), read-only support impersonation session where every viewed endpoint is recorded in an immutable, customer-visible audit log.
- **Owner Decision Required**: Select **Option A** or **Option B**.

---

## 4. Infrastructure, Storage & Compliance Decisions

### `DEC-008`, Production Compute Hosting Topology (Replacing Full-Stack Vercel `experimentalServices`)
- **Gates**: Phase 2 & Phase 19 (`ADR-006`, `ADR-008`, [20_DEVOPS_AND_DEPLOYMENT_AUDIT.md](./20_DEVOPS_AND_DEPLOYMENT_AUDIT.md)).
- **Context**: Hosting the Express + Socket.IO backend inside Vercel Serverless Functions (`vercel.json`) is incompatible with persistent Socket.IO rooms and BullMQ workers. Meanwhile, `render.yaml` exists in the repo as an alternate Node service definition.
- **Recommendation**:
  - Host the static Vite SPA on **Vercel or Cloudflare Pages** (CDN edge).
  - Host the **Modular Monolith API + Socket.IO server** and **BullMQ Worker** as Dockerized persistent Node services on **Render, Railway, Fly.io, or AWS ECS Fargate**, paired with managed **PostgreSQL** (Neon / Supabase / RDS / Render Postgres) and **Redis** (Upstash / Render Redis / ElastiCache).
- **Owner Decision Required**: Confirm preferred cloud vendor(s) and monthly infrastructure budget ceiling for Staging + Production.

### `DEC-009`, Private Object Storage Provider & Malware Scanning Pipeline
- **Gates**: Phase 6, Phase 11 & Phase 14 (`ADR-007`, [14_DOCUMENT_STORAGE_AUDIT.md](./14_DOCUMENT_STORAGE_AUDIT.md)).
- **Recommendation**: Use **Cloudflare R2** (zero egress fees) or **AWS S3** with strictly private buckets, short-lived presigned URLs, KMS/SSE encryption, and asynchronous ClamAV container scanning before marking uploaded employee documents, task proofs, R&D datasets, or Data Room files as `AVAILABLE`.
- **Owner Decision Required**: Select **Cloudflare R2** vs **AWS S3** (or MinIO for local/self-hosted parity).

### `DEC-010`, Target Jurisdictional Payroll, Tax & Privacy Scope for Initial Release
- **Gates**: Phase 13 & Phase 14 ([12_BUSINESS_LOGIC_AUDIT.md](./12_BUSINESS_LOGIC_AUDIT.md), [10_SECURITY_FINDINGS.md](./10_SECURITY_FINDINGS.md)).
- **Context**: Existing seed data and UI use Indian currency (`₹`), `HRA`, `DA`, `PF`, `PT`, `IFSC` bank codes, `PAN`, and `Aadhaar` references (`seed.js:122-175`, `User.js:37`). Enterprise customers may operate in India (PF/ESI/TDS/PT + DPDP Act 2023), US/EU (GDPR/SOC 2), or multi-currency global teams.
- **Recommendation**: Build a **configurable, rule-driven Compensation & Deduction Formula Engine** supporting multi-currency (`ISO 4217`) per organization, shipping **India statutory templates** first while allowing custom earning/deduction components for international organizations; strictly prohibit storing unencrypted government ID numbers (`Aadhaar`/`PAN`/`SSN`) in general user documents.
- **Owner Decision Required**: Confirm primary launch jurisdiction(s) and supported currencies for Phase 14 Payroll & Finance.

---

## 5. Product & UX Governance Decisions

### `DEC-011`, Removal of Non-Enterprise / Decorative UI Elements (Zero AI Slop Enforcement)
- **Gates**: Phase 7 ([05_UI_UX_AUDIT.md](./05_UI_UX_AUDIT.md)).
- **Context**: Existing portals include `.rgb-text` rainbow-cycling text (`frontend-employee/src/index.css:213-226`), `SpotifyWidget.jsx` with a fake bouncing equalizer, `AnimatedBackground.jsx`, `VideoBackground.jsx`, `BackgroundPattern.jsx` / `backgrounpattern.jsx`, photography stock quotes on `Login.jsx`/`Register.jsx`, and sci-fi copy (`"Void Detected"`, `"Temporal Horizon"`).
- **Recommendation**: Retire all decorative background components, rainbow RGB animations, sci-fi copy, and stock photography slogans; make `SpotifyWidget` either retired or strictly opt-in personal workspace embed without fake animations.
- **Owner Decision Required**: Confirm complete removal of `SpotifyWidget` vs keeping an opt-in audio embed without fake animations.

### `DEC-012`, Multi-Organization Founder Accounts
- **Gates**: Phase 3 ([11_MULTITENANCY_AUDIT.md](./11_MULTITENANCY_AUDIT.md)).
- **Context**: Serial founders, Venture Partners, MD/Board members, and external auditors/legal counsel frequently belong to **more than one company** using the same corporate or personal email address. Currently `User.email` is globally unique and bound to a single `companyName` string (`User.js:6,18`).
- **Recommendation**: Decouple global `User` identity from `OrganizationMembership` (`user_id`, `organization_id`) so one user account can belong to multiple organizations (with strict per-request active `X-Organization-Id` / token context switching) **and** hold multiple Executive Positions within each organization.
- **Owner Decision Required**: Confirm support for multi-organization membership per user account in Phase 3.

### `DEC-013`, Behavior of Disabled Offices & Responsibility Delegation Rules
- **Gates**: Phase 5 & Phase 6 ([16_ENTERPRISE_WORKSPACE_FEASIBILITY.md](./16_ENTERPRISE_WORKSPACE_FEASIBILITY.md)).
- **Recommendation**: Enforce a strict architectural separation between **Organizational Containers (Offices / Departments / Rooms)** and **Business Capabilities (Payroll, Expenses, Leave, Documents, R&D)**. Disabling `CFO Office` suspends the executive workspace container while requiring the `ORG_SUPER_ADMIN` to assign a **Delegated Capability Owner** (e.g., Founder/CEO or Head of Finance) for any active capabilities (`Payroll`, `Expense Approval`) previously routed to the `CFO` position. Historical records remain queryable in read-only audit views.
- **Owner Decision Required**: Confirm mandatory delegation reassignment prompt whenever an executive office with active approval routing is disabled or suspended.

### `DEC-014`, Authorization to Install Dependencies & Provision Isolated Test Environment in Phase 1
- **Gates**: Immediate entry into Phase 1 ([19_TESTING_AND_RUNTIME_VERIFICATION.md](./19_TESTING_AND_RUNTIME_VERIFICATION.md)).
- **Context**: All `node_modules/` directories are currently absent in the local workspace, and Phase 0 prohibited installing packages. Executing Phase 1 requires installing dependencies, adding a test runner (`vitest`/`jest` + `supertest`), and running automated regression tests against an isolated test database.
- **Owner Decision Required**: Grant explicit authorization to install dependencies and initialize automated test tooling upon Phase 1 approval.
