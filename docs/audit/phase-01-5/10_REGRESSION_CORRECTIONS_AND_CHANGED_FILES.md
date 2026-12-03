# PARADIGM SHIFT, Phase 1.5S Targeted Regression Corrections & Changed Files

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_5_10_REGRESSION_CORRECTIONS_AND_CHANGED_FILES` |

---

## 1. Targeted Corrections Applied in Phase 1.5

1. **`backend/server.js` (`app.server` & `app.io` export)**:
   - **Root Cause**: `server.js` exported only Express `app`, preventing the Phase 1.5 integration harness from binding `app.server` and closing `app.io` cleanly on an ephemeral loopback port.
   - **Minimal Remediation**: Attached `app.server = server; app.io = io;` before `module.exports = app;`.
   - **Verification**: All `11` HTTP, Socket.IO, and startup integration tests pass (`node --test`).
2. **`frontend-employee/src/components/CompanySetupModal.jsx` (unused Phase 1 style constants)**:
   - **Root Cause**: Phase 1 removed the join/create form JSX, leaving 6 unused inline style constants (`toggleContainerStyle`, etc.) flagged by ESLint.
   - **Minimal Remediation**: Removed the 6 unused style constants.
   - **Verification**: `frontend-employee` `npm run build` passes (`exit 0`).
3. **`tests/helpers/isolatedRuntime.js` & `tests/integration/*.integration.test.js`**:
   - Added real Express HTTP + `socket.io-client` + subprocess startup integration suite (`11` tests).
