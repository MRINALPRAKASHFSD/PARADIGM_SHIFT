# Phase 2, Environment Variables and Configuration Matrix

| Variable | Target | Required | Validation Rule |
|---|---|---|---|
| `NODE_ENV` | `apps/api` | No (default `development`) | `development \| test \| production` |
| `API_PORT` | `apps/api` | No (default `4000`) | Integer `1..65535` |
| `API_HOST` | `apps/api` | No (default `127.0.0.1`) | Non-empty host string |
| `API_PREFIX` | `apps/api` | No (default `/api/v1`) | Must start with `/` |
| `DATABASE_URL` | `apps/api`, `packages/database` | Yes | Must start with `postgresql://` or `postgres://` |
| `CORS_ORIGINS` | `apps/api` | Yes | Comma-separated explicit `http(s)://` origins; `*` forbidden |
| `ENABLE_OPENAPI` | `apps/api` | No | `true \| false` (defaults `false` in `production`) |
| `LOG_LEVEL` | `apps/api` | No (default `info`) | Pino log level enum |
| `VITE_API_BASE_URL` | `apps/web` | No (default `http://127.0.0.1:4000`) | Valid `http(s)://` URL |
| `VITE_APP_NAME` | `apps/web` | No (default `PARADIGM SHIFT`) | Non-empty string |
