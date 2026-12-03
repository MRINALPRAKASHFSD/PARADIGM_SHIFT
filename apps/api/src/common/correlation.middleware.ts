import { randomUUID } from "node:crypto";
import { correlationIdSchema } from "@paradigm-shift/validation";

export const CORRELATION_ID_HEADER = "x-correlation-id";

export interface CorrelatedRequest {
  correlationId?: string;
  url?: string;
  header?: (name: string) => string | undefined;
}

export interface HeaderWritableResponse {
  setHeader: (name: string, value: string) => unknown;
}

export function correlationMiddleware(
  req: CorrelatedRequest,
  res: HeaderWritableResponse,
  next: () => void,
): void {
  const incoming = req.header?.(CORRELATION_ID_HEADER);
  const parsed = incoming ? correlationIdSchema.safeParse(incoming) : null;
  const correlationId = parsed?.success ? parsed.data : randomUUID();

  req.correlationId = correlationId;
  res.setHeader(CORRELATION_ID_HEADER, correlationId);
  next();
}
