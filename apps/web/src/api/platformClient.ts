import {
  livenessResponseSchema,
  readinessResponseSchema,
  systemInfoResponseSchema,
  type LivenessResponse,
  type ReadinessResponse,
  type SystemInfoResponse,
} from "@paradigm-shift/contracts";

interface SchemaParser<T> {
  parse: (input: unknown) => T;
  safeParse: (input: unknown) => { success: true; data: T } | { success: false };
}

export interface PlatformSnapshot {
  liveness: LivenessResponse;
  readiness: ReadinessResponse;
  systemInfo: SystemInfoResponse;
  fetchedAt: string;
}

export class PlatformApiError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = "PlatformApiError";
    this.statusCode = statusCode;
  }
}

async function fetchJsonWithSchema<T>(
  url: string,
  schema: SchemaParser<T>,
  timeoutMs = 5_000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    const data: unknown = await response.json();
    if (!response.ok) {
      if (response.status === 503) {
        const parsedDegraded = schema.safeParse(data);
        if (parsedDegraded.success) {
          return parsedDegraded.data;
        }
      }
      throw new PlatformApiError(
        `API request failed with HTTP ${response.status}`,
        response.status,
      );
    }

    return schema.parse(data);
  } catch (error: unknown) {
    if (error instanceof PlatformApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new PlatformApiError("API request timed out");
    }
    throw new PlatformApiError(
      error instanceof Error ? error.message : "Network error contacting API",
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPlatformSnapshot(apiBaseUrl: string): Promise<PlatformSnapshot> {
  const base = apiBaseUrl.replace(/\/+$/, "");
  const [liveness, readiness, systemInfo] = await Promise.all([
    fetchJsonWithSchema(`${base}/api/v1/health/live`, livenessResponseSchema),
    fetchJsonWithSchema(`${base}/api/v1/health/ready`, readinessResponseSchema),
    fetchJsonWithSchema(`${base}/api/v1/system/info`, systemInfoResponseSchema),
  ]);

  return {
    liveness,
    readiness,
    systemInfo,
    fetchedAt: new Date().toISOString(),
  };
}
