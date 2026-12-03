import { z } from "zod";
import { httpOriginSchema, parseWithSchema } from "@paradigm-shift/validation";

const booleanStringSchema = z
  .enum(["true", "false", "1", "0"])
  .transform((val) => val === "true" || val === "1");

const rawApiEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_HOST: z.string().trim().min(1).default("127.0.0.1"),
  API_PREFIX: z
    .string()
    .trim()
    .regex(/^\/[a-z0-9/-]+$/i, "API_PREFIX must start with /")
    .default("/api/v1"),
  SERVICE_NAME: z.string().trim().min(1).default("paradigm-shift-api"),
  SERVICE_VERSION: z.string().trim().min(1).default("0.1.0"),
  DATABASE_URL: z
    .string()
    .trim()
    .refine(
      (val) => val.startsWith("postgresql://") || val.startsWith("postgres://"),
      "DATABASE_URL must be a valid PostgreSQL connection URI",
    ),
  CORS_ORIGINS: z
    .string()
    .trim()
    .min(1, "CORS_ORIGINS must specify at least one explicit HTTP(S) origin")
    .refine((val) => !val.includes("*"), "Wildcard '*' is forbidden in CORS_ORIGINS"),
  ENABLE_OPENAPI: booleanStringSchema.optional(),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
});

export interface ApiRuntimeConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  host: string;
  apiPrefix: string;
  serviceName: string;
  serviceVersion: string;
  databaseUrl: string;
  corsOrigins: string[];
  enableOpenApi: boolean;
  logLevel: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";
}

/**
 * Validates API runtime environment variables fail-closed.
 * Throws SchemaValidationError if required configuration is missing or unsafe.
 */
export function loadApiConfig(env: Record<string, string | undefined>): ApiRuntimeConfig {
  const parsed = parseWithSchema(rawApiEnvSchema, env, "Invalid API runtime configuration");

  const origins = parsed.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    throw new Error("CORS_ORIGINS must contain at least one valid origin");
  }

  const validatedOrigins = origins.map((origin) =>
    parseWithSchema(httpOriginSchema, origin, `Invalid CORS origin: ${origin}`),
  );

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.API_PORT,
    host: parsed.API_HOST,
    apiPrefix: parsed.API_PREFIX,
    serviceName: parsed.SERVICE_NAME,
    serviceVersion: parsed.SERVICE_VERSION,
    databaseUrl: parsed.DATABASE_URL,
    corsOrigins: validatedOrigins,
    enableOpenApi: parsed.ENABLE_OPENAPI ?? parsed.NODE_ENV !== "production",
    logLevel: parsed.LOG_LEVEL,
  };
}

const rawWebEnvSchema = z.object({
  VITE_API_BASE_URL: httpOriginSchema.default("http://127.0.0.1:4000"),
  VITE_APP_NAME: z.string().trim().min(1).default("PARADIGM SHIFT"),
});

export interface WebRuntimeConfig {
  apiBaseUrl: string;
  appName: string;
}

export function loadWebConfig(env: Record<string, unknown>): WebRuntimeConfig {
  const parsed = parseWithSchema(rawWebEnvSchema, env, "Invalid web runtime configuration");
  return {
    apiBaseUrl: parsed.VITE_API_BASE_URL.replace(/\/+$/, ""),
    appName: parsed.VITE_APP_NAME,
  };
}
