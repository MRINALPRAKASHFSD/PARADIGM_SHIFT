import { describe, expect, it } from "vitest";
import {
  apiErrorResponseSchema,
  livenessResponseSchema,
  readinessResponseSchema,
  systemInfoResponseSchema,
} from "../src/index";

describe("@paradigm-shift/contracts", () => {
  it("validates liveness and readiness payloads", () => {
    const live = livenessResponseSchema.parse({
      status: "ok",
      service: "paradigm-shift-api",
      timestamp: new Date().toISOString(),
      uptimeSeconds: 12.4,
    });
    expect(live.status).toBe("ok");

    const ready = readinessResponseSchema.parse({
      status: "ready",
      service: "paradigm-shift-api",
      timestamp: new Date().toISOString(),
      checks: { database: { status: "up", latencyMs: 3 } },
    });
    expect(ready.checks.database.status).toBe("up");
  });

  it("validates system info and error envelopes", () => {
    const info = systemInfoResponseSchema.parse({
      service: "paradigm-shift-api",
      environment: "development",
      version: "0.1.0",
      apiPrefix: "/api/v1",
      databaseProvider: "postgresql",
      timestamp: new Date().toISOString(),
    });
    expect(info.databaseProvider).toBe("postgresql");

    const err = apiErrorResponseSchema.parse({
      statusCode: 503,
      error: "Service Unavailable",
      message: "Database readiness check failed",
      correlationId: "req-12345678",
      timestamp: new Date().toISOString(),
      path: "/api/v1/health/ready",
    });
    expect(err.statusCode).toBe(503);
  });
});
