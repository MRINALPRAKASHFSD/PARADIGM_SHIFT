# Phase 2, OpenAPI and Contract Governance

- **Contract-First**: All HTTP DTOs and response payloads are defined once in `@paradigm-shift/contracts` using Zod 4 schemas and shared between `apps/api` and `apps/web`.
- **Runtime Validation**: `apps/api` validates outgoing health/system payloads with Zod; `apps/web` validates every fetched response with Zod before rendering.
- **OpenAPI Exposure**: `@nestjs/swagger` serves `/api/docs` and `/api/docs-json` in development/test (`ENABLE_OPENAPI=true`) and disables them by default in `production`.
