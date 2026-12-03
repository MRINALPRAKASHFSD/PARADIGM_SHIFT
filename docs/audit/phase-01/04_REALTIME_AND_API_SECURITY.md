# PARADIGM SHIFT, Phase 1 Real-Time & API Security

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `PHASE_01_04_REALTIME_AND_API_SECURITY` |
| **Modified Files** | `backend/server.js`, `backend/routes/workspace.js`, `backend/utils/validation.js`, `backend/utils/securityPolicy.js`, `frontend-employee/src/services/socket.js`, `frontend-admin/src/services/socket.js` |

---

## 1. Socket.IO Containment (`SEC-006`)
- **Handshake Authentication (`backend/server.js`)**: Added `io.use()` middleware verifying JWT (`HS256`), `User` existence, `status === 'Active'`, and `requireTrustedCompanyName(user)`. Unauthenticated connections are rejected.
- **Server-Derived Room & Sender Identity**: On connection, `socket.join(socket.companyName)` binds the client automatically. `joinCompanyRoom` validates `canAccessSocketRoom(socket.user, requestedRoom)`. `chatMessage` ignores client `senderId`/`senderName`/`companyName` and uses `socket.user` + `validateChatMessagePayload` (`1`-`2000` chars).
- **Eliminated Global Broadcasts**: Removed all global `io.emit('DATA_UPDATED')` and `NEW_USER` PII broadcasts; all route emits now target `io.to(req.companyName).emit(...)`.
- **Authenticated REST Chat Fallback**: Added `POST /api/workspace/messages` (`backend/routes/workspace.js`) and fixed `GET /api/workspace/messages` sort order (`.sort({ createdAt: -1 }).limit(100)` reversed).

---

## 2. Socket Event Security Matrix

| Event | Direction | Authentication | Room / Sender Enforcement |
|---|---|---|---|
| Handshake | Client -> Server | JWT (`HS256`) + `Active` + `companyName` | Rejects anonymous or inactive users |
| `joinCompanyRoom` | Client -> Server | Authenticated socket | `canAccessSocketRoom` rejects cross-org rooms |
| `chatMessage` | Client -> Server | Authenticated socket | `senderId` & `companyName` forced from `socket.user`; content `1..2000` chars |
| `newMessage` | Server -> Client | Room `socket.companyName` | Scoped strictly to verified org room |
| `DATA_UPDATED` / `SETTINGS_UPDATED` | Server -> Client | Room `req.companyName` | Minimal `{ type }` payload; zero user PII |

---

## 3. CORS, Rate Limiting, Input Validation & Error Handling
- **CORS (`SEC-007`)**: Replaced `origin.endsWith('.vercel.app')` and `.includes('localhost')` with exact `isOriginAllowed` allowlist matching; blocked origins receive `403`.
- **Rate Limiting & Payload Size (`SEC-014`)**: Mounted `express-rate-limit` on `${rp}/auth` (`25` req / `15m`) and `${rp}` (`300` req / `15m`); reduced `express.json` limit from `10mb` to `1mb`. *(Runtime verification blocked by absent `node_modules`.)*
- **Input Validation (`SEC-016`, `SEC-017`)**: Added `backend/utils/validation.js` (`validateEmail`, `validatePassword`, `isValidObjectId`, `boundSearch`, `validateDate`, `validateNumber`, `validateEnum`, `pickAllowedFields`).
- **Error Handling (`SEC-023`)**: `sanitizeErrorResponse` returns generic `'Internal server error.'` for 500s in production.
