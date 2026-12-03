import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { SystemInfoResponse } from "@paradigm-shift/contracts";
import { SystemService } from "./system.service";

@ApiTags("System")
@Controller("system")
export class SystemController {
  constructor(@Inject(SystemService) private readonly systemService: SystemService) {}

  @Get("info")
  @ApiOperation({ summary: "Non-sensitive platform metadata and runtime environment" })
  @ApiOkResponse({ description: "Sanitized platform metadata" })
  getInfo(): SystemInfoResponse {
    return this.systemService.getSystemInfo();
  }
}
