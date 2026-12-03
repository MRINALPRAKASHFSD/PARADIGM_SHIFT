import path from "node:path";
import dotenv from "dotenv";
import { type INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadApiConfig } from "@paradigm-shift/config";
import { createConfiguredApp } from "../src/app.factory";
import { DatabaseService } from "../src/database/database.service";

dotenv.config({ path: path.resolve(__dirname, "../.env.test") });

const hasDbEnv = Boolean(process.env.DATABASE_URL);
const describeIfDb = hasDbEnv ? describe : describe.skip;

describeIfDb("PARADIGM SHIFT API HTTP integration", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const config = loadApiConfig(process.env);
    app = await createConfiguredApp(config);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it("GET /api/v1/health/live returns 200 with security headers and correlation ID", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/health/live")
      .set("x-correlation-id", "test-corr-123456")
      .expect(200);

    expect(res.headers["x-correlation-id"]).toBe("test-corr-123456");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("paradigm-shift-api");
  });

  it("GET /api/v1/health/ready returns 200 when PostgreSQL is reachable", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/health/ready")
      .expect(200);

    expect(res.body.status).toBe("ready");
    expect(res.body.checks.database.status).toBe("up");
  });

  it("GET /api/v1/health/ready returns 503 when PostgreSQL readiness fails", async () => {
    const dbService = app.get(DatabaseService);
    const spy = vi
      .spyOn(dbService, "checkReadiness")
      .mockResolvedValueOnce({ status: "down", latencyMs: 2 });

    const res = await request(app.getHttpServer())
      .get("/api/v1/health/ready")
      .expect(503);

    expect(res.body.status).toBe("not_ready");
    expect(res.body.checks.database.status).toBe("down");
    spy.mockRestore();
  });

  it("GET /api/v1/system/info returns sanitized metadata", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/system/info")
      .expect(200);

    expect(res.body.databaseProvider).toBe("postgresql");
    expect(res.body.environment).toBe("test");
    expect(JSON.stringify(res.body)).not.toContain("postgresql://");
  });

  it("enforces exact CORS allowlist and exposes OpenAPI JSON when enabled", async () => {
    const allowed = await request(app.getHttpServer())
      .get("/api/v1/health/live")
      .set("Origin", "http://127.0.0.1:5173")
      .expect(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://127.0.0.1:5173");

    const blocked = await request(app.getHttpServer())
      .get("/api/v1/health/live")
      .set("Origin", "https://unauthorized.example.com")
      .expect(500);
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();

    const openapi = await request(app.getHttpServer())
      .get("/api/docs-json")
      .expect(200);
    expect(openapi.body.openapi).toBeDefined();
    expect(openapi.body.paths["/api/v1/health/live"]).toBeDefined();
  });

  it("returns sanitized 404 ApiErrorResponse for unknown routes", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/non-existent-endpoint")
      .expect(404);

    expect(res.body.statusCode).toBe(404);
    expect(res.body.correlationId).toBeDefined();
    expect(res.body.stack).toBeUndefined();
  });
});
