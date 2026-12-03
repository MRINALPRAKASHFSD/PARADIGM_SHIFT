# Phase 2K, Shared Packages Architecture (`config`, `contracts`, `validation`, `ui`, `tooling`)

## 1. `@paradigm-shift/tooling`
Provides portable `tsconfig` presets (inlined base options so symlinked `pnpm` resolution works across both `tsc` and Vite OXC) and ESLint 10 flat configs (`typescript-eslint@8.74.0`, `eslint-plugin-react-hooks@7.1.1`, `eslint-plugin-react-refresh@0.5.8`).

## 2. `@paradigm-shift/validation`
Provides `SchemaValidationError`, `formatZodIssues`, `parseWithSchema`, `correlationIdSchema`, and `httpOriginSchema` backed by `zod@4.6.7`.

## 3. `@paradigm-shift/contracts`
Single source of truth for Phase 2 HTTP payloads:
- `livenessResponseSchema` / `LivenessResponse`
- `readinessResponseSchema` / `ReadinessResponse`
- `systemInfoResponseSchema` / `SystemInfoResponse`
- `apiErrorResponseSchema` / `ApiErrorResponse`

## 4. `@paradigm-shift/config`
- `loadApiConfig(env)`: Fail-closed validation of `NODE_ENV`, `API_PORT`, `API_HOST`, `API_PREFIX`, `SERVICE_NAME`, `SERVICE_VERSION`, PostgreSQL-only `DATABASE_URL`, explicit `CORS_ORIGINS` (rejecting `*`), `ENABLE_OPENAPI`, and `LOG_LEVEL`.
- `loadWebConfig(env)`: Validates `VITE_API_BASE_URL` and `VITE_APP_NAME`.

## 5. `@paradigm-shift/ui`
Minimal React 19 UI primitives (`StatusBadge`, `SurfaceCard`, `KeyValueRow`, `ActionButton`) with no external UI framework lock-in in Phase 2.
