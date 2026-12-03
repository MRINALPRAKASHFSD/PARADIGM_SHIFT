# PARADIGM SHIFT, Phase 1.5F Synthetic Test Dataset

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_03_SYNTHETIC_TEST_DATASET` |

---

## 1. Synthetic Multi-Organization Fixtures (`tests/helpers/fixtures.js`)

| Actor Key | Role | Status | Organization | Purpose |
|---|---|---|---|---|
| `orgAAdmin` | `admin` | `Active` | `Acme Corp` | Org A administrator boundary tests |
| `orgAHr` | `hr` | `Active` | `Acme Corp` | HR privilege escalation (`hr -> admin`) & Org A scoping |
| `orgAEmp1` | `employee` | `Active` | `Acme Corp` | Self-access, payslip ownership, directory projection |
| `orgAEmp2` | `employee` | `Active` | `Acme Corp` | Peer BOLA target in Org A |
| `orgBEmp` | `employee` | `Active` | `Beta Industries` | Cross-tenant isolation target |
| `inactiveEmp` | `employee` | `Inactive` | `Acme Corp` | Deactivated account rejection |
| `unassignedUser` | `employee` | `Active` | `''` | Missing organization context fail-closed test |

**Database Persistence Note**: Because no local MongoDB binary is available without an external download, synthetic fixtures were exercised against the pure policy/query-builder layer (`16/16` passing) rather than persisted into a live MongoDB collection (`BLOCKED`).
