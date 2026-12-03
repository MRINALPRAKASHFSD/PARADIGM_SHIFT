import { Inject, Injectable } from "@nestjs/common";
import type { ApiRuntimeConfig } from "@paradigm-shift/config";
import {
  systemInfoResponseSchema,
  type SystemInfoResponse,
} from "@paradigm-shift/contracts";
import { API_RUNTIME_CONFIG } from "../config/config.tokens";

@Injectable()
export class SystemService {
  constructor(@Inject(API_RUNTIME_CONFIG) private readonly config: ApiRuntimeConfig) {}

  getSystemInfo(): SystemInfoResponse {
    return systemInfoResponseSchema.parse({
      service: this.config.serviceName,
      environment: this.config.nodeEnv,
      version: this.config.serviceVersion,
      apiPrefix: this.config.apiPrefix,
      databaseProvider: "postgresql",
      timestamp: new Date().toISOString(),
    });
  }
}
