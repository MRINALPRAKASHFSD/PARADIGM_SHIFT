# PARADIGM SHIFT, Keep, Refactor, Replace, or Retire Matrix

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `24_KEEP_REFACTOR_REPLACE_MATRIX` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |

---

## 1. Classification Summary Matrix

| Component / File | Current Responsibilities | Condition | Reusability | Identified Problems | Action | Rationale & Phase |
|---|---|---|---|---|---|---|
| `src/` (45 files), root `index.html`, `vite.config.js`, `tailwind.config.js`, `public/` | Stale duplicate of `frontend-employee` | Broken (`setUser` crash, syntax errors) | None | Served by `dev-runner.js` by mistake | **RETIRE** | Delete after pointing `dev-runner.js` to `frontend-employee` (Phase 2) |
| `frontend-admin/src/{Employees.jsx, Layout.jsx, EmployeeList.jsx, EmployeeProfile.jsx, AnimatedBackground.jsx, VideoBackground.jsx}` | Dead unrouted admin components | Unused / broken imports | None | Dead code & decorative bloat | **RETIRE** | Remove dead files cleanly (Phase 2) |
| `frontend-employee/src/components/{BackgroundPattern.jsx, backgrounpattern.jsx, layout/Layout.jsx, DarkModeToggle.jsx, Loadingspinner.jsx}` & `routes/ProtectedRoute.jsx` & `services/authService.js` | Dead unrouted employee files | Unused / typo duplicates | None | Clutter & confusion | **RETIRE** | Remove dead files (Phase 2) |
| `.github/workflows/ethicalcheck.yml` & `apisec-inc/ethicalcheck-action` | Security CI workflow | Scans `netbanking.apisec.ai` | None | `SEC-020` false security signal | **REPLACE** | Replace with real CI lint/test/SAST/audit workflow (Phase 1-2) |
| `backend/middleware/auth.js` & `backend/routes/auth.js` | JWT & login/register/Google auth | Critical vulnerabilities (`SEC-001,002`) | Low | Unverified Google login, role injection, 7d tokens | **REPLACE** | Hotfix in Phase 1; replace with NestJS + OIDC/refresh auth (Phase 2-3) |
| `backend/server.js` & `backend/seed.js` | Express bootstrap, DB connect, Socket.IO | Fragile (`MongoMemoryServer` prod fallback) | Low | `rp` prefix bug, unauth Socket.IO, broken seed | **REFACTOR -> REPLACE** | Lock down in Phase 1; replace with NestJS modular monolith (Phase 2) |
| `backend/routes/{employees,leaves,expenses,documents,attendance,departments,announcements,payslips,notifications,dashboard,meetings,settings,workspace}.js` | 14 domain route handlers | Basic CRUD with `SEC-003`-`017` | Medium (business rules) | Missing tenant filters, BOLA, no transactions | **REFACTOR -> REPLACE** | Patch BOLA/tenant filters in Phase 1; migrate to typed services + Prisma (Phase 2-14) |
| `backend/models/*.js` (14 Mongoose schemas) | MongoDB data schemas | Prototype | Medium (domain model ref) | No FKs, no indexes, `companyName` defaults | **REPLACE** | Migrate to PostgreSQL + Prisma relational schema (`23_DATABASE_MODERNIZATION_STRATEGY.md`, Phase 2) |
| `frontend-employee/src/pages/{Login,Register}.jsx`, `Layout.jsx`, `ClockWidget.jsx`, `Expenses.jsx`, `LeaveManagement.jsx`, `Meetings.jsx`, `Notifications.jsx`, `PersonalNotes.jsx` | Core working employee UX & flows | Partial / buggy | **High (UX patterns)** | Hardcoded data, 404 leave paths, raw CSS | **REFACTOR** | Preserve workflows; migrate to unified TS + `@paradigm/ui` shell (Phase 7 & 13) |
| `frontend-employee/src/pages/{Reports,Analytics,Profile,Calendar,Documents,SubmitProof,Payslips,Tasks}.jsx` & `SpotifyWidget.jsx` | Static mockups or broken modals | Broken / mock | Low | Missing modals, no real upload, `.rgb-text` | **REPLACE** | Rebuild backed by real APIs & S3 storage (Phases 7, 11, 13, 14) |
| `frontend-admin/src/components/{Dashboard,Employees,EmployeeForm,LeaveManagement,ExpenseApprovals,Announcements,DocumentVerification,TaskAssignment,CompanySettings}.jsx` | Admin console views | Partial / buggy | Medium | Missing `basename`, `dashboardStats` bug, dead buttons | **REFACTOR** | Merge into unified enterprise shell (`apps/web`, Phase 7) |
| `frontend-admin/src/components/{Payroll,Reports,AttendanceReport,Departments}.jsx` | Admin static mockups | 100% hardcoded | None | Ignores backend APIs completely | **REPLACE** | Replace with real DB-backed modules (Phases 5, 13, 14) |
| `dev-runner.js`, `vercel.json`, `render.yaml` | Local dev & hosting configs | Conflicting | Low | Root `vite` split-brain; serverless Socket.IO issue | **REPLACE** | Replace with `pnpm` + Turborepo + Docker + split CDN/container deploy (Phase 2 & 19) |
| `README.md`, `SECURITY.md` | Documentation | Misleading / template | Low | Claims non-existent TypeScript/Redis/S3 stack | **REPLACE** | Rewrite after Phase 2 to match verified architecture |
| `test-workspace.js`, `backend/scratch.js` | Ad-hoc scripts | Broken | None | Missing deps (`puppeteer`, `axios`) | **RETIRE** | Replace with Vitest + Supertest + Playwright suites (Phase 1-2) |
