import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { ApiErrorResponse } from "@paradigm-shift/contracts";
import { SchemaValidationError } from "@paradigm-shift/validation";
import type { CorrelatedRequest } from "./correlation.middleware";

interface JsonResponse {
  status: (code: number) => {
    json: (body: unknown) => unknown;
  };
}

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<JsonResponse>();
    const request = ctx.getRequest<CorrelatedRequest>();

    const correlationId = request.correlationId ?? "unknown";
    const timestamp = new Date().toISOString();
    const path = request.url ?? "/";

    if (exception instanceof SchemaValidationError) {
      const payload: ApiErrorResponse = {
        statusCode: HttpStatus.BAD_REQUEST,
        error: "Bad Request",
        message: exception.message,
        correlationId,
        timestamp,
        path,
        details: exception.issues,
      };
      response.status(HttpStatus.BAD_REQUEST).json(payload);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const rawResponse = exception.getResponse();

      // Allow structured readiness failure payload from HealthController (503)
      if (
        status === HttpStatus.SERVICE_UNAVAILABLE &&
        typeof rawResponse === "object" &&
        rawResponse !== null &&
        "checks" in rawResponse
      ) {
        response.status(status).json(rawResponse);
        return;
      }

      const message =
        typeof rawResponse === "string"
          ? rawResponse
          : typeof rawResponse === "object" &&
              rawResponse !== null &&
              "message" in rawResponse &&
              typeof (rawResponse as { message: unknown }).message === "string"
            ? (rawResponse as { message: string }).message
            : exception.message;

      const payload: ApiErrorResponse = {
        statusCode: status,
        error: HttpStatus[status] ?? "Error",
        message: status >= 500 ? "Internal server error" : message,
        correlationId,
        timestamp,
        path,
      };
      response.status(status).json(payload);
      return;
    }

    const payload: ApiErrorResponse = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: "Internal Server Error",
      message: "An unexpected error occurred",
      correlationId,
      timestamp,
      path,
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(payload);
  }
}
