# Phase 2, Observability and Error Handling Standard

- **Correlation IDs**: Every HTTP request receives or validates an `x-correlation-id` header (`correlationIdSchema`), propagated into Pino logs and error responses.
- **Structured Logging**: `nestjs-pino` outputs JSON logs tagged with `service` and `correlationId`, redacting `req.headers.authorization`, `req.headers.cookie`, and `res.headers['set-cookie']`.
- **Error Envelope**: `GlobalHttpExceptionFilter` returns `ApiErrorResponse` (`statusCode`, `error`, `message`, `correlationId`, `timestamp`, `path`, optional `details`) and suppresses internal stack traces or DB error strings on 5xx errors.
