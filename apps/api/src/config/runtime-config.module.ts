import { type DynamicModule, Global, Module } from "@nestjs/common";
import type { ApiRuntimeConfig } from "@paradigm-shift/config";
import { API_RUNTIME_CONFIG } from "./config.tokens";

@Global()
@Module({})
export class RuntimeConfigModule {
  static forRoot(config: ApiRuntimeConfig): DynamicModule {
    return {
      module: RuntimeConfigModule,
      providers: [
        {
          provide: API_RUNTIME_CONFIG,
          useValue: config,
        },
      ],
      exports: [API_RUNTIME_CONFIG],
    };
  }
}
