# Phase 2S-2U, Unified React 19 Web Application (`apps/web`)

## 1. Architecture
- Built with `react@19.3.1`, `react-dom@19.3.1`, `react-router-dom@7.18.7`, and `vite@8.4.1`.
- Consumes `@paradigm-shift/config`, `@paradigm-shift/contracts`, and `@paradigm-shift/ui`.

## 2. Typed API Client & Diagnostics UI
- `src/api/platformClient.ts`: Uses native `fetch` with a `5000ms` `AbortController` timeout and validates every response against Zod contracts (`livenessResponseSchema`, `readinessResponseSchema`, `systemInfoResponseSchema`), including structured `503` degraded readiness payloads.
- `src/pages/PlatformStatusPage.tsx`: Displays real-time API liveness, uptime, PostgreSQL readiness & latency, and non-sensitive system metadata, with honest loading, error/offline alert, and manual refresh/retry states.
- Zero placeholder dashboards, zero fake business metrics, and zero Phase 3+ auth/admin mock screens.
