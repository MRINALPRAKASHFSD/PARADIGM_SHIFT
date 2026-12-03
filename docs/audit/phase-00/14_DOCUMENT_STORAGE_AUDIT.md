# PARADIGM SHIFT, File and Document Security Audit

| Metadata | Value |
| :--- | :--- |
| **Document ID** | `14_DOCUMENT_STORAGE_AUDIT` |
| **Verification Status** | `VERIFIED, STATIC SOURCE` |
| **Finding Reference** | `SEC-019` (`MEDIUM` in current prototype; `CRITICAL` blocker for enterprise Data Rooms & Payroll) |

---

## 1. Current Implementation Reality (`VERIFIED, STATIC SOURCE`)

Despite `README.md:530,664` claiming *"Multer Middleware + Cloud Storage (S3 / Cloudinary)"*, **zero file upload, binary storage, or download authorization exists anywhere in the repository**:
- **Backend (`backend/package.json`, `backend/server.js`)**: No `multer`, `busboy`, `formidable`, `@aws-sdk/client-s3`, or `cloudinary` dependency is installed. `backend/models/Document.js:1-16` contains `name`, `category`, `fileName`, `size`, `status`, `verifiedBy`, **not even a `fileUrl` or `storageKey` field**.
- **Document Upload (`frontend-employee/src/pages/Documents.jsx:39,220-224`)**: The modal dropzone is a static `<div>` with **no `<input type="file">`**; `form.fileName` remains `''`, causing `handleUpload` to return early. `RecentDocsWidget.jsx:17-20` creates metadata-only records from a text title.
- **Proof Submission (`frontend-employee/src/pages/SubmitProof.jsx:81,103-109`)**: Creates a browser-local `URL.createObjectURL(file)` preview (`blob:`) and sends **JSON metadata only** (`{ name, category, fileName, size, notes }`) to `POST /api/documents`. Actual file bytes never leave the user's browser.
- **Download & Deletion**: View/Download buttons in `Documents.jsx:147,150`, `SubmitProof.jsx:333-338`, and `DocumentVerification.jsx:142` have **no `onClick` handlers**. `DELETE /api/documents/:id` (`documents.js:65-72`) allows employees to delete `verified` compliance documents.

---

## 2. Target Enterprise Document & Secure Data Room Architecture (`ADR-007`)

To safely host **confidential founder documents, M&A/investor Secure Data Rooms, legal contracts, R&D datasets, and employee KYC/payroll PDFs**, Phase 6 and Phase 11 must implement:

1. **Private Object Storage**: AWS S3 or Cloudflare R2 (`DEC-009`) with **zero public buckets**, `BlockPublicAccess` enabled, and SSE-KMS / tenant-scoped envelope encryption.
2. **Direct Presigned Upload & Download Flow**:
   - Client requests `POST /api/v1/files/upload-intent` (validated size limit, declared MIME, workspace/classification scope).
   - Backend returns short-lived (60s-300s) presigned `PUT` URL keyed by `{organizationId}/{workspaceId}/{uuid}`.
   - Client uploads bytes directly to object storage (never buffering large binaries through Node.js).
   - `POST /api/v1/files/:id/finalize` verifies object presence, magic-byte file signature (`file-type`), SHA-256 checksum, and enqueues malware scan.
   - Downloads require backend authorization (`organizationId` + workspace role + classification check) before issuing a 60-second presigned `GET` URL with `Content-Disposition: attachment` and sanitized filename.
3. **Malware Scanning Quarantine Pipeline**: BullMQ worker scans new uploads via **ClamAV** (`QUARANTINED` -> `CLEAN` or `INFECTED`); infected files are blocked from download and flagged in security audit logs.
4. **Classification, Versioning & Legal Hold**:
   - 5 classification tiers: `INTERNAL`, `DEPARTMENT`, `CONFIDENTIAL`, `RESTRICTED_EXECUTIVE`, `DATA_ROOM`.
   - Immutable `FileVersion` + `DocumentRevision` history; `legalHold` flag blocks deletion; Secure Data Room supports dynamic PDF watermarking (viewer email + timestamp + IP) and view/download audit trails.
