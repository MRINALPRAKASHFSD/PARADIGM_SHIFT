# PARADIGM SHIFT, Real-Time Communication Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `13_REALTIME_COMMUNICATION_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Scope** | `backend/server.js:12-54`, route `io.emit` calls, `frontend-employee/src/services/socket.js`, `App.jsx`, `Teams.jsx`, `PeerChat.jsx`, `frontend-admin/src/services/socket.js`, `App.jsx` |

---

## 1. Socket.IO Security & Architectural Assessment

1. **Zero Connection Authentication (`backend/server.js:12-22`)**: `new Server(server, { cors: { origin: '*' } })` accepts unauthenticated WebSocket connections from any origin. Neither `frontend-employee/src/services/socket.js` nor `frontend-admin/src/services/socket.js` passes a JWT, and both set `autoConnect: true` (connecting even for unauthenticated `/landing` or `/login` visitors).
2. **Client-Controlled Room Membership (`server.js:25-30`)**: `socket.on('joinCompanyRoom', (companyName) => socket.join(companyName))` trusts any string sent by the client. Any unauthenticated attacker can join `'Paradigm Shift Inc.'` or any tenant room and receive all room events.
3. **Client-Controlled Sender Identity & Tenant Forgery (`server.js:33-51`)**: `chatMessage` trusts `senderId`, `senderName`, `senderAvatar`, `companyName`, and `content` directly from the client payload and persists them to `Message`.
4. **Global Cross-Tenant Broadcasts**: 18 route mutations (`auth.js:38,96,121`, `employees.js:62,92,104`, `tasks.js:29,45,56`, `leaves.js:30,69,81,94`, `expenses.js:39,51,63,74`, `attendance.js:73,103`, `meetings.js:29,47,61`) call `io.emit('DATA_UPDATED', ...)` globally across all connected tenants, including `NEW_USER` full user JSON objects!
5. **`frontend-admin` Never Joins Any Room (`frontend-admin/src/App.jsx:33-46`)**: Admin Portal never emits `joinCompanyRoom`, so room-scoped emits (`announcements.js:51`, `settings.js:52`) never reach `frontend-admin`.
6. **Thundering Herd & Duplicate Connections**: Every `DATA_UPDATED` event triggers `fetchAll(true)` (9 parallel HTTP `GET`s per connected client). `frontend-employee/src/pages/Teams.jsx:35` also opens a rogue second `io(...)` connection.
7. **Serverless & Scaling Incompatibility**: `vercel.json` hosts `backend` on Vercel Serverless Functions, which cannot sustain persistent Socket.IO WebSockets or in-memory room state. No `@socket.io/redis-adapter` exists for multi-instance horizontal scaling, nor a bridge for BullMQ background workers.

---

## 2. Socket.IO Event Inventory

| Event Name | Direction | Source (`file:line`) | Payload | Auth / Tenant Scope | Status |
|---|---|---|---|---|---|
| `joinCompanyRoom` | Client -> Server | `frontend-employee/App.jsx:61` -> `server.js:25` | `companyName: string` | **Unauthenticated**, client-controlled | `VERIFIED, STATIC SOURCE` |
| `chatMessage` | Client -> Server | `PeerChat.jsx:32` -> `server.js:33` | `{ senderId, senderName, senderAvatar, companyName, content }` | **Unauthenticated**, trusts forged sender/company | `VERIFIED, STATIC SOURCE` |
| `newMessage` | Server -> Room | `server.js:47` -> `frontend-employee/App.jsx:70` | Saved `Message` doc | Room `companyName` (spoofable) | `VERIFIED, STATIC SOURCE` |
| `DATA_UPDATED` (global) | Server -> **All Clients** | `auth.js`, `employees.js`, `tasks.js`, `leaves.js`, `expenses.js`, `attendance.js`, `meetings.js` | `{ type, user? }` | **Cross-tenant leak** | `VERIFIED, STATIC SOURCE` |
| `DATA_UPDATED` (room) | Server -> Room | `auth.js:158`, `announcements.js:51,67,82`, `settings.js:53` | Optional `{}` | Room `companyName` (missed by `frontend-admin`) | `VERIFIED, STATIC SOURCE` |
| `SETTINGS_UPDATED` | Server -> Room | `settings.js:52` | `CompanySettings` doc | Room `companyName` (**no client listener exists!**) | `PARTIALLY IMPLEMENTED` |
| `TASK_ASSIGNED`, `PROOF_SUBMITTED`, `LEAVE_DECISION`, `EXPENSE_DECISION`, `NOTIFICATION`, `PEER_CHAT_MESSAGE` | Claimed in `README.md:815-827` | `README.md` only | N/A | Do not exist in code | `NOT IMPLEMENTED` |
