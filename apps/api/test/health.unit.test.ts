import { ServiceUnavailableException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { ApiRuntimeConfig } from "@paradigm-shift/config";
import { HealthService } from "../src/health/health.service";
import { SystemService } from "../src/system/system.service";
import type { DatabaseService } from "../src/database/database.service";

const mockConfig: ApiRuntimeConfig = {
  nodeEnv: "test",
  port: 4001,
  host: "127.0.0.1",
  apiPrefix: "/api/v1",
  serviceName: "paradigm-shift-api",
  serviceVersion: "0.1.0",
  databaseUrl: "postgresql://user:pass@127.0.0.1:5432/paradigm_shift_test",
  corsOrigins: ["http://127.0.0.1:5173"],
  enableOpenApi: true,
  logLevel: "silent",
};

describe("HealthService & SystemService (unit)", () => {
  it("returns valid liveness payload", () => {
    const dbMock = { checkReadiness: vi.fn() } as unknown as DatabaseService;
    const health = new HealthService(mockConfig, dbMock);
    const live = health.getLiveness();

    expect(live.status).toBe("ok");
    expect(live.service).toBe("paradigm-shift-api");
    expect(live.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });

  it("returns ready when database probe succeeds and throws 503 when down", async () => {
    const dbUp = {
      checkReadiness: vi.fn().mockResolvedValue({ status: "up", latencyMs: 1.5 }),
    } as unknown as DatabaseService;
    const healthUp = new HealthService(mockConfig, dbUp);
    await expect(healthUp.getReadiness()).resolves.toMatchObject({
      status: "ready",
      checks: { database: { status: "up", latencyMs: 1.5 } },
    });

    const dbDown = {
      checkReadiness: vi.fn().mockResolvedValue({ status: "down", latencyMs: 5 }),
    } as unknown as DatabaseService;
    const healthDown = new HealthService(mockConfig, dbDown);
    await expect(healthDown.getReadiness()).rejects.toThrowError(
      ServiceUnavailableException,
    );
  });

  it("returns sanitized system info without secrets", () => {
    const system = new SystemService(mockConfig);
    const info = system.getSystemInfo();

    expect(info.databaseProvider).toBe("postgresql");
    expect(info.apiPrefix).toBe("/api/v1");
    expect(JSON.stringify(info)).not.toContain("pass");
  });
});
