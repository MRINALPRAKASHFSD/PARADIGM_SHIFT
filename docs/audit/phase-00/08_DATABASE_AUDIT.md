# PARADIGM SHIFT, Database Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `08_DATABASE_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` (No live DB inspected per Phase 0 rules) |
| **Engine / ODM** | MongoDB + Mongoose `^9.3.3` (14 Models in `backend/models/`) |

---

## 1. Inventory of All 14 Mongoose Models (`backend/models/*.js`)

**Global Deficiencies**: Zero models implement soft deletion (`deletedAt`), optimistic locking, immutable audit trails (`updatedBy`), or secondary query indexes (`companyName`, `employee`, `status`, `createdAt`).

| # | Model (`file`) | Key Fields & Constraints | Tenant Field & Default | Unique Indexes | Sensitive / Financial Fields |
|---|---|---|---|---|---|
| 1 | `User` (`User.js:1-85`) | `name` (req), `email` (req, unique, lower), `password` (req, min 6, `select: false`), `role` (`['employee','admin','hr']`, def `'employee'`), `employeeId` (unique), `department` (String), `salary` (Number, def 0), `status` (`['Active','Inactive','On Leave']`), `bankDetails`, `emergencyContact`, `leaveBalances` (`casual:12,earned:15,sick:10,total:37`) | `companyName` (`''`) | Global `email`, global `employeeId` | `password` (bcrypt 12), `salary`, `bankDetails` (`accountNumber`, `ifscCode`), `emergencyContact` |
| 2 | `CompanySettings` (`CompanySettings.js:1-26`) | `companyName` (req, unique), `theme.{primaryColor,mode}`, `features` (8 Booleans, def `true`), `maintenanceMode` (def `false`) | `companyName` (req, unique) | Global `companyName` | Configuration flags |
| 3 | `Department` (`Department.js:1-13`) | `name` (req, unique), `head` (String), `employeeCount` (Number), `budget` (Number, def 0), `color` | `companyName` (`'Paradigm Shift Inc.'`) | **BUG**: Global `name` unique (`L4`) | `budget` |
| 4 | `Attendance` (`Attendance.js:1-16`) | `employee` (ref User, req), `employeeName`, `date` (Date, req), `checkIn`, `checkOut`, `status` (`Present/Absent/Half Day/On Leave/WFH`), `hoursWorked` (Number) | `companyName` (`'Paradigm Shift Inc.'`) | `{ employee: 1, date: 1 }` unique | Attendance history |
| 5 | `Leave` (`Leave.js:1-16`) | `employee` (ref User, req), `type` (6 enums, req), `from`, `to`, `days` (Number, no `min`), `status` (`pending/approved/rejected`), `approvedBy` | `companyName` (`'Paradigm Shift Inc.'`) | `_id` only | Leave reason |
| 6 | `Payslip` (`Payslip.js:1-21`) | `employee` (ref User, req), `month` (req), `date` (req), 9 financial `Number` fields (`basic,hra,da,special,pf,tax,pt,insurance,netPay`), `status` (`draft/generated/paid`) | `companyName` (`'Paradigm Shift Inc.'`) | `_id` only (**no `{employee,month}` unique**) | All 9 compensation/tax fields |
| 7 | `Expense` (`Expense.js:1-18`) | `employee` (ref User, req), `title` (req), `category` (7 enums), `amount` (Number, req, no `min`), `date` (req), `receiptNo`, `status`, `approvedBy` | `companyName` (`'Paradigm Shift Inc.'`) | `_id` only | `amount` |
| 8 | `Document` (`Document.js:1-16`) | `employee` (ref User, req), `name` (req), `category` (8 enums), `fileName`, `size`, `status` (`pending/verified/rejected`), `verifiedBy` | `companyName` (`'Paradigm Shift Inc.'`) | `_id` only | **No `fileUrl` / storage key!** |
| 9 | `Task` (`Task.js:1-19`) | `title` (req), `priority` (`high/medium/low`), `status` (`todo/inProgress/review/completed/cancelled`), `assignee` (ref User), `dueDate`, `reminderDate`, `isReminderSent`, `subtasks` | `companyName` (`'Paradigm Shift Inc.'`) | `_id` only | None |
| 10 | `Meeting` (`Meeting.js:1-16`) | `title` (req), `date` (req), `time` (req), `duration`, `link`, `participants` (`[ObjectId]`), `organizer`, `status` | `companyName` (**req**) | `_id` only | `link` |
| 11 | `Announcement` (`Announcement.js:1-14`) | `title` (req), `content` (req), `category` (6 enums), `priority`, `author`, `pinned` | `companyName` (`'Paradigm Shift Inc.'`) | `_id` only | None |
| 12 | `Notification` (`Notification.js:1-13`) | `user` (ref User), `type` (7 enums), `title` (req), `message`, `read`, `link` | `companyName` (`'Paradigm Shift Inc.'`) | `_id` only | None |
| 13 | `Message` (`Message.js:1-11`) | `senderId` (ref User, req), `senderName`, `senderAvatar`, `companyName` (req), `content` (req) | `companyName` (**req**) | `_id` only | Internal chat |
| 14 | `WorkspaceNote` (`WorkspaceNote.js:1-11`) | `userId` (ref User, req), `content` (req), `status` (`Todo/In Progress/Done`), `color`, `isPinned` | **NONE** | `_id` only | Personal notes |

---

## 2. Connection Handling, Fallback & Auto-Seed Hazards (`server.js:141-191`, `seed.js:18-225`)

1. **Silent In-Memory Production Fallback (`server.js:148-163`)**: If `mongoose.connect(uri)` fails, **even in `NODE_ENV === 'production'`**, `connectDB()` spins up `MongoMemoryServer.create()`. On Vercel serverless, binary download fails and calls `process.exit(1)`; on Render/containers, a transient DB blip silently starts an ephemeral empty DB that loses all customer data on restart.
2. **Broken Auto-Seed Double-Connect (`server.js:169-181`, `seed.js:21-28`)**: When `User.countDocuments() === 0`, `server.js` invokes `seedModule.runSeed()`. `seed.js:21` unconditionally calls `mongoose.connect(MONGODB_URI)` on an already-connected Mongoose instance, throwing an error whenever `server.js` is running on `MongoMemoryServer`.
3. **Destructive `deleteMany({})` & Tenant Split-Brain (`seed.js:32-70`)**: `seed.js` wipes 10 collections and creates 12 users with `companyName: ''` (`User.js:18`), while tasks, leaves, expenses, announcements, and docs default to `'Paradigm Shift Inc.'`. Consequently, seeded admins and employees see `0` tasks, `0` announcements, `0` dashboard stats, HTTP `400` on `/api/settings`, and HTTP `500` on `POST /api/meetings`.
4. **Data Integrity Bugs**: Floating-point `Number` used for all financial fields (`Payslip`, `Expense.amount`, `User.salary`); hard-delete of `User` orphans references across 10 collections; `Department.name` global unique constraint breaks multi-tenancy; `EMPxxx` generator collides immediately after `seed.js:72` `insertMany` (identical `createdAt`).
