import { z } from "zod";

export const livenessResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string().min(1),
  timestamp: z.string().datetime(),
  uptimeSeconds: z.number().nonnegative(),
});

export type LivenessResponse = z.infer<typeof livenessResponseSchema>;

export const dependencyCheckSchema = z.object({
  status: z.enum(["up", "down"]),
  latencyMs: z.number().nonnegative().optional(),
});

export type DependencyCheck = z.infer<typeof dependencyCheckSchema>;

export const readinessResponseSchema = z.object({
  status: z.enum(["ready", "not_ready"]),
  service: z.string().min(1),
  timestamp: z.string().datetime(),
  checks: z.object({
    database: dependencyCheckSchema,
  }),
});

export type ReadinessResponse = z.infer<typeof readinessResponseSchema>;

export const systemInfoResponseSchema = z.object({
  service: z.string().min(1),
  environment: z.enum(["development", "test", "production"]),
  version: z.string().min(1),
  apiPrefix: z.string().min(1),
  databaseProvider: z.literal("postgresql"),
  timestamp: z.string().datetime(),
});

export type SystemInfoResponse = z.infer<typeof systemInfoResponseSchema>;

export const apiErrorDetailSchema = z.object({
  path: z.string(),
  message: z.string(),
  code: z.string(),
});

export const apiErrorResponseSchema = z.object({
  statusCode: z.number().int().min(400).max(599),
  error: z.string().min(1),
  message: z.string().min(1),
  correlationId: z.string().min(1),
  timestamp: z.string().datetime(),
  path: z.string().min(1),
  details: z.array(apiErrorDetailSchema).optional(),
});

export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
