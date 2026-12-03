import { type DynamicModule, Module } from "@nestjs/common";
import type { ApiRuntimeConfig } from "@paradigm-shift/config";
import { LoggerModule } from "nestjs-pino";
import { CORRELATION_ID_HEADER, type CorrelatedRequest } from "./common/correlation.middleware";
import { RuntimeConfigModule } from "./config/runtime-config.module";
import { DatabaseModule } from "./database/database.module";
import { HealthModule } from "./health/health.module";
import { SystemModule } from "./system/system.module";

@Module({})
export class AppModule {
  static register(config: ApiRuntimeConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        RuntimeConfigModule.forRoot(config),
        LoggerModule.forRoot({
          pinoHttp: {
            level: config.logLevel,
            redact: {
              paths: [
                "req.headers.authorization",
                "req.headers.cookie",
                "res.headers['set-cookie']",
              ],
              remove: true,
            },
            customProps: (req) => ({
              correlationId: (req as CorrelatedRequest).correlationId,
              service: config.serviceName,
            }),
            genReqId: (req) =>
              (req as CorrelatedRequest).correlationId ??
              req.headers[CORRELATION_ID_HEADER]?.toString() ??
              "unknown",
          },
        }),
        DatabaseModule,
        HealthModule,
        SystemModule,
      ],
    };
  }
}
