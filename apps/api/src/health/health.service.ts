import { Inject, Injectable, ServiceUnavailableException } from "@nestjs/common";
import type { ApiRuntimeConfig } from "@paradigm-shift/config";
import {
  livenessResponseSchema,
  readinessResponseSchema,
  type LivenessResponse,
  type ReadinessResponse,
} from "@paradigm-shift/contracts";
import { API_RUNTIME_CONFIG } from "../config/config.tokens";
import { DatabaseService } from "../database/database.service";

@Injectable()
export class HealthService {
  constructor(
    @Inject(API_RUNTIME_CONFIG) private readonly config: ApiRuntimeConfig,
    @Inject(DatabaseService) private readonly databaseService: DatabaseService,
  ) {}

  getLiveness(): LivenessResponse {
    return livenessResponseSchema.parse({
      status: "ok",
      service: this.config.serviceName,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime() * 100) / 100,
    });
  }

  async getReadiness(): Promise<ReadinessResponse> {
    const dbCheck = await this.databaseService.checkReadiness();
    const payload = readinessResponseSchema.parse({
      status: dbCheck.status === "up" ? "ready" : "not_ready",
      service: this.config.serviceName,
      timestamp: new Date().toISOString(),
      checks: {
        database: dbCheck,
      },
    });

    if (dbCheck.status !== "up") {
      throw new ServiceUnavailableException(payload);
    }

    return payload;
  }
}
