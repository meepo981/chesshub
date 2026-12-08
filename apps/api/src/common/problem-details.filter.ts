import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Request, Response } from "express";

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawResponse =
      exception instanceof HttpException ? exception.getResponse() : null;
    const detail =
      typeof rawResponse === "object" &&
      rawResponse !== null &&
      "message" in rawResponse
        ? Array.isArray((rawResponse as { message: unknown }).message)
          ? (rawResponse as { message: string[] }).message.join("; ")
          : String((rawResponse as { message: unknown }).message)
        : exception instanceof Error
          ? exception.message
          : "Internal server error";

    const correlationId =
      (req.headers["x-correlation-id"] as string) ||
      (res.getHeader("x-correlation-id") as string) ||
      "";

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: status >= 500 ? "error" : "warn",
        correlationId,
        method: req.method,
        path: req.url,
        status,
        detail,
      }),
    );

    res
      .status(status)
      .type("application/problem+json")
      .json({
        type: `https://httpstatuses.com/${status}`,
        title: HttpStatus[status] ?? "Error",
        status,
        detail,
        instance: req.url,
        correlationId,
      });
  }
}