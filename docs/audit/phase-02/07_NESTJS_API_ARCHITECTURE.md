# Phase 2M-2R, NestJS Modular Monolith API Architecture (`apps/api`)

## 1. Module Structure
- `RuntimeConfigModule` (`@Global()`): Injects validated `ApiRuntimeConfig` via `API_RUNTIME_CONFIG`.
- `DatabaseModule` (`@Global()`): Provides `DatabaseService` wrapping `@paradigm-shift/database` (`createDatabaseHandle` + `OnModuleDestroy` graceful disconnect).
- `HealthModule`: Exposes `/api/v1/health/live` (process liveness) and `/api/v1/health/ready` (real PostgreSQL `SELECT 1` probe returning `200` when up, `503` when down).
- `SystemModule`: Exposes `/api/v1/system/info` returning sanitized service/environment/version metadata with zero secrets.

## 2. Security & Observability Controls
- **Helmet (`8.3.0`)**: Strict CSP (`default-src 'self'`) and `crossOriginResourcePolicy: same-site`.
- **Exact CORS**: Origin callback strictly checks `config.corsOrigins`; wildcard `*` is rejected at startup.
- **Correlation IDs**: `correlationMiddleware` validates incoming `x-correlation-id` or generates a UUIDv4 and echoes it in the response header.
- **Structured Logging (`nestjs-pino` + `pino-http`)**: JSON logs with `correlationId` and `redact` rules stripping `authorization`, `cookie`, and `set-cookie`.
- **Global Exception Filter**: `GlobalHttpExceptionFilter` returns standardized `ApiErrorResponse` envelopes and masks 5xx internal error details.
- **OpenAPI (`@nestjs/swagger`)**: Mounted at `/api/docs` and `/api/docs-json` only when `ENABLE_OPENAPI=true` (disabled by default in `production`).
