import { Controller, Get, Inject } from "@nestjs/common";
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { LivenessResponse, ReadinessResponse } from "@paradigm-shift/contracts";
import { HealthService } from "./health.service";

@ApiTags("Health")
@Controller("health")
export class HealthController {
  constructor(@Inject(HealthService) private readonly healthService: HealthService) {}

  @Get("live")
  @ApiOperation({ summary: "Liveness probe for the API process" })
  @ApiOkResponse({ description: "API process is alive" })
  getLive(): LivenessResponse {
    return this.healthService.getLiveness();
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness probe including PostgreSQL connectivity" })
  @ApiOkResponse({ description: "API and PostgreSQL dependencies are ready" })
  @ApiServiceUnavailableResponse({ description: "One or more dependencies are unavailable" })
  async getReady(): Promise<ReadinessResponse> {
    return this.healthService.getReadiness();
  }
}
