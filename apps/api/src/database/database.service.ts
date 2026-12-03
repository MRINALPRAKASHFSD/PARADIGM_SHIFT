import { Inject, Injectable, type OnModuleDestroy } from "@nestjs/common";
import type { ApiRuntimeConfig } from "@paradigm-shift/config";
import {
  type PrismaClient,
  checkDatabaseReadiness,
  createDatabaseHandle,
  type DatabaseHandle,
} from "@paradigm-shift/database";
import { API_RUNTIME_CONFIG } from "../config/config.tokens";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly handle: DatabaseHandle;

  constructor(@Inject(API_RUNTIME_CONFIG) config: ApiRuntimeConfig) {
    this.handle = createDatabaseHandle(config.databaseUrl);
  }

  get client(): PrismaClient {
    return this.handle.client;
  }

  async checkReadiness(): Promise<{ status: "up" | "down"; latencyMs: number }> {
    return checkDatabaseReadiness(this.handle.client);
  }

  async onModuleDestroy(): Promise<void> {
    await this.handle.disconnect();
  }
}
