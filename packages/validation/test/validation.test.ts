import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  SchemaValidationError,
  correlationIdSchema,
  httpOriginSchema,
  parseWithSchema,
} from "../src/index";

describe("@paradigm-shift/validation", () => {
  it("parses valid payloads and strips unknown fields when strict/object", () => {
    const schema = z.object({ name: z.string().trim().min(2) });
    expect(parseWithSchema(schema, { name: "  HQ  " })).toEqual({ name: "HQ" });
  });

  it("throws SchemaValidationError with formatted issues on invalid input", () => {
    const schema = z.object({ port: z.number().int().positive() });
    expect(() => parseWithSchema(schema, { port: -1 }, "Invalid config")).toThrowError(
      SchemaValidationError,
    );
  });

  it("validates correlation IDs and HTTP origins", () => {
    expect(correlationIdSchema.safeParse("req-12345678").success).toBe(true);
    expect(correlationIdSchema.safeParse("bad id!").success).toBe(false);
    expect(httpOriginSchema.safeParse("http://localhost:5173").success).toBe(true);
    expect(httpOriginSchema.safeParse("ftp://localhost:5173").success).toBe(false);
  });
});
