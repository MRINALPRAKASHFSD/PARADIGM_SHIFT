# PARADIGM SHIFT, Current Architecture

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `03_CURRENT_ARCHITECTURE` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |

---

## 1. Reality vs `README.md` Claims

`README.md` documents a **non-existent TypeScript architecture** (`backend/src/config/env.ts`, `middleware/roles.ts`, `modules/*`, `zod`, `multer`, `Redis` analytics cache, `S3/Cloudinary` file storage, `Sentry`, `httpOnly` refresh cookies, `POST /api/auth/firebase`, `/api/proofs`, `/api/payroll/runs`). **None of those files or integrations exist (`NOT IMPLEMENTED`).**

Actual implementation (`VERIFIED, STATIC SOURCE`):
- **Frontend**: Two separate React 19 + Vite + JavaScript SPAs (`frontend-employee/` and `frontend-admin/`) plus a stale root `src/` copy. Both use Zustand (`persist` to `localStorage`), Axios, and vanilla CSS (21,241 lines).
- **Backend**: Single CommonJS Express 5 (`backend/server.js`) + Mongoose 9 + Socket.IO 4.8 monolith with flat route handlers (`backend/routes/*.js`) directly querying 14 Mongoose models (`backend/models/*.js`). No service layer, no repository layer, no schema validator library, no file upload middleware, no Redis, no background job queue.
- **Database**: MongoDB (`MONGODB_URI` or silent `mongodb-memory-server` fallback) with string `companyName` tenant tagging and automatic destructive seeding when `User.countDocuments() === 0`.
- **Auth**: Stateless 7-day JWTs stored in `localStorage` (`token` + `auth-storage` / `admin-auth-storage`), `bcryptjs` (cost 12) passwords, and unverified `POST /api/auth/google` email-only login.

---

## 2. Architecture Mermaid Diagrams

### 2.1 Current System Architecture
```mermaid
flowchart TB
  subgraph Clients["Browser Clients (localStorage JWT)"]
    EMP["frontend-employee (React 19 + Vite)\nRoute: /"]
    ADM["frontend-admin (React 19 + Vite)\nRoute: /admin (missing basename)"]
    ROOT_SRC["Stale root src/ (Served by dev-runner.js)"]
  end

  subgraph Backend["backend/server.js (Express 5 + CommonJS)"]
    MW["Helmet + CORS (*.vercel.app allowed) + 10MB JSON"]
    ROUTES["15 Flat Route Files (64 Endpoints)\nNo Service/Repo/Validator Layer"]
    AUTH_MW["middleware/auth.js (JWT + role check)"]
    SIO["Socket.IO Server (Unauthenticated, origin: *)"]
  end

  subgraph Data["Data Layer (No Redis, No S3, No Queue)"]
    MONGO["MongoDB (MONGODB_URI)"]
    MEM["mongodb-memory-server (Silent Prod Fallback)"]
  end

  EMP -->|"Axios + Bearer JWT"| MW
  ADM -->|"Axios + Bearer JWT"| MW
  EMP <-->|"Socket.IO (joins companyName room)"| SIO
  ADM <-->|"Socket.IO (never joins room)"| SIO
  MW --> AUTH_MW --> ROUTES --> MONGO
  MW -.->|"If MONGODB_URI fails"| MEM
```

### 2.2 Current Authentication Flow
```mermaid
sequenceDiagram
  autonumber
  participant U as User Browser
  participant FB as Firebase Client SDK (frontend-employee only)
  participant API as Express /api/auth/*
  participant DB as MongoDB User Collection

  Note over U,DB: Flow A — Email/Password Login
  U->>API: POST /api/auth/login { email, password }
  API->>DB: User.findOne({ email }).select('+password')
  Note right of API: No active-status check; raw email object allowed (NoSQLi)
  API-->>U: 200 { token (7d JWT), user } (no refreshToken)

  Note over U,DB: Flow B — Google Login (CRITICAL: SEC-001)
  U->>FB: signInWithPopup(googleProvider)
  FB-->>U: { email, displayName, photoURL } (ID Token NOT sent)
  U->>API: POST /api/auth/google { email, name, photoURL }
  Note right of API: Zero Firebase/Google token verification!
  API->>DB: User.findOne({ email }) or auto-create employee
  API-->>U: 200 { token (7d JWT), user }
```

### 2.3 Current Request Lifecycle
```mermaid
flowchart LR
  REQ["Incoming HTTP Request"] --> HELM["helmet()"]
  HELM --> PARSE["express.json({ limit: '10mb' })"]
  PARSE --> CORS["cors() (allows *.vercel.app)"]
  CORS --> RP["Mount Prefix rp\n('/api' dev | '' prod)"]
  RP --> AUTH["auth middleware\n(jwt.verify -> User.findById)"]
  AUTH --> RBAC["Optional authorize(...roles)\n(Omitted on several admin routes)"]
  RBAC --> HANDLER["Inline Route Handler\n(Direct Mongoose query, often missing companyName)"]
  HANDLER --> ERR["try/catch -> res.status(500).json({ error: err.message })"]
```

### 2.4 Current Frontend / Backend Interactions
```mermaid
flowchart LR
  subgraph EmployeePortal["frontend-employee"]
    EDATA["dataStore.js (persists _loaded: true!)"]
    EAPI["services/api.js (retries /auth/refresh — 404 on backend)"]
    ELV["LeaveManagement.jsx (calls /leaves/my-requests — 404)"]
  end

  subgraph AdminPortal["frontend-admin"]
    ADATA["dataStore.js (duplicate dashboardStats key -> undefined)"]
    ASTATIC["Payroll / Reports / AttendanceReport / Departments\n(100% Hardcoded Mock Data)"]
  end

  EDATA -->|"Promise.allSettled (9 GETs)"| API["Express /api/*"]
  ELV -->|"404 Not Found"| API
  ADATA -->|"9 GETs"| API
```

### 2.5 Current Database Relationships (Actual Mongoose Models)
```mermaid
erDiagram
  USER ||--o{ ATTENDANCE : "employee (ObjectId)"
  USER ||--o{ LEAVE : "employee / approvedBy"
  USER ||--o{ EXPENSE : "employee / approvedBy"
  USER ||--o{ DOCUMENT : "employee / verifiedBy"
  USER ||--o{ PAYSLIP : "employee"
  USER ||--o{ TASK : "assignee"
  USER ||--o{ NOTIFICATION : "user"
  USER ||--o{ ANNOUNCEMENT : "author"
  USER ||--o{ MEETING : "organizer / participants[]"
  USER ||--o{ MESSAGE : "senderId"
  USER ||--o{ WORKSPACE_NOTE : "userId"

  USER {
    ObjectId _id
    string email UK
    string employeeId UK
    string role
    string companyName "Default ''"
  }
  COMPANY_SETTINGS {
    ObjectId _id
    string companyName UK
    boolean maintenanceMode
  }
  DEPARTMENT {
    ObjectId _id
    string name UK "Global unique bug"
    string companyName "Default Paradigm Shift Inc."
  }
```
*Note: No `Organization` collection exists; `User.department` is a plain `String`, not a foreign key to `Department`.*

### 2.6 Current Real-Time Communication Flow
```mermaid
sequenceDiagram
  participant EMP as frontend-employee
  participant ADM as frontend-admin
  participant IO as Socket.IO Server (server.js)
  participant DB as MongoDB Message

  EMP->>IO: connect() [no JWT auth]
  EMP->>IO: emit('joinCompanyRoom', user.companyName)
  ADM->>IO: connect() [no JWT auth, NEVER joins room]
  EMP->>IO: emit('chatMessage', { senderId, companyName, content })
  IO->>DB: Message.create(payload) [trusts client senderId & companyName]
  IO-->>EMP: io.to(companyName).emit('newMessage', msg)
  Note over IO,ADM: Routes emit global io.emit('DATA_UPDATED') -> leaks across tenants
```

### 2.7 Current Deployment Architecture
```mermaid
flowchart TB
  subgraph Vercel["vercel.json (experimentalServices)"]
    V_EMP["/ -> frontend-employee (Vite SPA)"]
    V_ADM["/admin -> frontend-admin (breaks on refresh/redirect)"]
    V_API["/api -> backend/server.js (Serverless)\nBreaks Socket.IO & MongoMemoryServer"]
  end
  subgraph Render["render.yaml (Alternate Backend)"]
    R_API["NODE_ENV=production PORT=10000\nserver.js strips '/api' prefix -> breaks '/api/*' clients!"]
  end
```

### 2.8 Current Role and Permission Model
```mermaid
flowchart TD
  R["User.role Enum (User.js:8)"] --> ADM["admin\nFull access (no tenant isolation on many routes)"]
  R --> HR["hr\nBlocked from Settings, Dept CRUD, Employee DELETE\nCan escalate self to admin via PUT /employees/:id"]
  R --> EMP["employee\nIntended self-service, but can read all employees, all payslips,\ndashboard payroll totals, and edit/delete any company task/meeting"]
  NOTE["NOT IMPLEMENTED: Platform Super Admin, Org Super Admin,\nExecutive Offices, Dept Admins, Managers, External Users"]
```
