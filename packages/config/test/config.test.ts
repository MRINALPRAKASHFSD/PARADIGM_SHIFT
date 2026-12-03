import { describe, expect, it } from "vitest";
import { SchemaValidationError } from "@paradigm-shift/validation";
import { loadApiConfig, loadWebConfig } from "../src/index";

describe("@paradigm-shift/config", () => {
  const baseEnv = {
    NODE_ENV: "test",
    DATABASE_URL: "postgresql://user:pass@127.0.0.1:5432/paradigm_shift_test",
    CORS_ORIGINS: "http://127.0.0.1:5173,http://localhost:5173",
  };

  it("loads valid API configuration with defaults", () => {
    const cfg = loadApiConfig(baseEnv);
    expect(cfg.port).toBe(4000);
    expect(cfg.corsOrigins).toEqual(["http://127.0.0.1:5173", "http://localhost:5173"]);
    expect(cfg.enableOpenApi).toBe(true);
  });

  it("rejects wildcard CORS origins and non-postgres DATABASE_URL", () => {
    expect(() =>
      loadApiConfig({ ...baseEnv, CORS_ORIGINS: "*" }),
    ).toThrowError(SchemaValidationError);

    expect(() =>
      loadApiConfig({ ...baseEnv, DATABASE_URL: "mongodb://localhost:27017/app" }),
    ).toThrowError(SchemaValidationError);
  });

  it("disables OpenAPI by default in production unless explicitly enabled", () => {
    const prodCfg = loadApiConfig({ ...baseEnv, NODE_ENV: "production" });
    expect(prodCfg.enableOpenApi).toBe(false);
  });

  it("loads valid web configuration", () => {
    const webCfg = loadWebConfig({ VITE_API_BASE_URL: "http://127.0.0.1:4000" });
    expect(webCfg.apiBaseUrl).toBe("http://127.0.0.1:4000");
    expect(webCfg.appName).toBe("PARADIGM SHIFT");
  });
});
