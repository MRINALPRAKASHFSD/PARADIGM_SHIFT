import "reflect-metadata";
import { type INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { ApiRuntimeConfig } from "@paradigm-shift/config";
import helmet from "helmet";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { correlationMiddleware } from "./common/correlation.middleware";
import { GlobalHttpExceptionFilter } from "./common/http-exception.filter";

export async function createConfiguredApp(
  config: ApiRuntimeConfig,
): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule.register(config), {
    bufferLogs: true,
  });

  app.useLogger(app.get(Logger));
  app.use(correlationMiddleware);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:"],
        },
      },
      crossOriginResourcePolicy: { policy: "same-site" },
    }),
  );

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin not allowed by CORS"), false);
    },
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-correlation-id"],
    exposedHeaders: ["x-correlation-id"],
  });

  const normalizedPrefix = config.apiPrefix.replace(/^\/+/, "");
  app.setGlobalPrefix(normalizedPrefix);
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.enableShutdownHooks();

  if (config.enableOpenApi) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("PARADIGM SHIFT Enterprise API")
      .setDescription("Phase 2 Modular Monolith Foundation API")
      .setVersion(config.serviceVersion)
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup("api/docs", app, document, {
      jsonDocumentUrl: "api/docs-json",
    });
  }

  return app;
}
