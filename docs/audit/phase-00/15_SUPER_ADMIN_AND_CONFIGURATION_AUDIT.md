# PARADIGM SHIFT, Super Admin and Configuration Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `15_SUPER_ADMIN_AND_CONFIGURATION_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Gap** | **No Platform Super Admin (`0`); Basic Per-Company Toggle UI Only (`1`)** |

---

## 1. Existing Administrative & Feature-Flag Audit

Existing configuration is limited to `CompanySettings` (`backend/models/CompanySettings.js:1-26`), `backend/routes/settings.js:9-60`, and `frontend-admin/src/components/CompanySettings.jsx:1-175`:
- **Settings Covered**: `theme` (`primaryColor`, `mode`), 8 boolean `features` (`enableLeaves`, `enableExpenses`, `enableTimeTracking`, `enablePayroll`, `enableAnnouncements`, `enableTasks`, `enableDocuments`, `enableMeetings`), and `maintenanceMode` (boolean).
- **Seeded Admin Bug**: `seed.js:58-59` seeds `admin@paradigmshift.com` with `companyName: ''`. `GET /api/settings` returns `400`, trapping `CompanySettings.jsx:43` (`if (loading || !settings)`) in an **infinite loading spinner**.
- **Feature-Flag Verification Checklist (Section 17)**:

| Criterion | Observed Reality (`VERIFIED, STATIC SOURCE`) |
|---|---|
| Only hides frontend navigation? | **YES**, `frontend-employee/src/components/Layout.jsx:57-68` filters sidebar items; `Dashboard.jsx:165-174` Quick Access cards & direct URLs still render disabled modules; `enableAnnouncements` is never checked anywhere. |
| Persisted in database? | **YES**, Stored in MongoDB `companysettings` collection (`CompanySettings.js`). |
| Enforced by API middleware? | **NO (`NOT IMPLEMENTED`)**, Zero backend routes check `CompanySettings.features` or `maintenanceMode` (`SEC-015`). |
| Affects scheduled jobs? | **NO (`NOT IMPLEMENTED`)**, No scheduled jobs exist. |
| Affects real-time events? | **PARTIALLY**, `PUT /settings` emits `SETTINGS_UPDATED` (`settings.js:52`), which no client listens to, plus `DATA_UPDATED` (missed by `frontend-admin`). |
| Affects notifications, search, or reporting? | **NO (`NOT IMPLEMENTED`)** |
| Dependency validation, config history, audit logs, rollback? | **NO (`NOT IMPLEMENTED`)**, Overwrites document in-place with zero versioning or audit trail. |

---

## 2. Target Dual Super Admin Control Plane Architecture

| Capability | **Platform Super Admin** (SaaS Operator Plane) | **Organization Super Admin** (Tenant Governance Plane) |
|---|---|---|
| **Scope** | Global infrastructure, all organizations, plans/subscriptions, global module/office templates, service health | Single organization's offices, departments, rooms, users, roles, delegations, workflows, policies, branding |
| **Customer Data Access** | **Strict Zero-Trust Default**: Cannot read tenant HR, payroll, R&D, legal, or Data Room records. Optional audited, time-boxed, org-admin-approved break-glass support token (`DEC-007`). | Full administrative governance within own `organization_id` (subject to Executive/Data Room explicit ACLs where configured). |
| **Backend Boundary** | Separate `/api/v1/platform/*` guard (`requirePlatformRole`) + dedicated MFA + separate audit stream | Tenant-scoped `/api/v1/org/*` guard (`requireOrgAdmin`) + `organization_id` RLS |
| **Lifecycle Controls** | Provision/suspend/archive organizations; feature entitlements by plan | Enable/disable/suspend/read-only/maintenance/archive any office, department, room, or module with mandatory delegation & config versioning |
