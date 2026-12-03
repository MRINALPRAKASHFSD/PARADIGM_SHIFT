import { z } from "zod";

export interface ValidationFieldError {
  path: string;
  message: string;
  code: string;
}

export class SchemaValidationError extends Error {
  public readonly issues: ValidationFieldError[];

  constructor(message: string, issues: ValidationFieldError[]) {
    super(message);
    this.name = "SchemaValidationError";
    this.issues = issues;
  }
}

/**
 * Formats Zod issues into deterministic, sanitized field error entries
 * without exposing raw input payloads or secrets.
 */
export function formatZodIssues(error: z.ZodError): ValidationFieldError[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "root",
    message: issue.message,
    code: issue.code,
  }));
}

/**
 * Parses unknown input against a Zod schema and throws a structured
 * SchemaValidationError on failure.
 */
export function parseWithSchema<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  input: unknown,
  contextLabel = "Validation failed",
): z.infer<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new SchemaValidationError(contextLabel, formatZodIssues(result.error));
  }
  return result.data;
}

export const nonEmptyTrimmedString = (minLength = 1, maxLength = 256) =>
  z.string().trim().min(minLength).max(maxLength);

export const correlationIdSchema = z
  .string()
  .trim()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9._-]+$/, "Invalid correlation ID format");

export const httpOriginSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (val) => val.startsWith("http://") || val.startsWith("https://"),
    "Origin must use http or https protocol",
  );
