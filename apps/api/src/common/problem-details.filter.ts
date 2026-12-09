import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

/** Стабільні ідентифікатори типів помилок (RFC 9457, поле `type`). */
const PROBLEM_TYPES: Record<number, string> = {
  400: 'bad-request',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not-found',
  409: 'conflict',
  422: 'unprocessable-entity',
  429: 'too-many-requests',
};
const PROBLEM_BASE = 'https://chesshub.app/problems/';

export function problemType(status: number): string {
  return `${PROBLEM_BASE}${PROBLEM_TYPES[status] ?? (status >= 500 ? 'internal-error' : 'error')}`;
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const isHttp = exception instanceof HttpException;
    const status = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    // Реальний текст помилки — лише в лог; клієнт бачить його тільки для 4xx.
    const internalMessage =
      exception instanceof Error ? exception.message : String(exception);

    let detail = 'Internal server error';
    if (isHttp && status < 500) {
      const raw = exception.getResponse();
      if (typeof raw === 'string') {
        detail = raw;
      } else if (typeof raw === 'object' && raw !== null && 'message' in raw) {
        const m = (raw as { message: unknown }).message;
        detail = Array.isArray(m) ? m.join('; ') : String(m);
      } else {
        detail = exception.message;
      }
    }

    const correlationId =
      (req.headers['x-correlation-id'] as string) ||
      (res.getHeader('x-correlation-id') as string) ||
      '';

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: status >= 500 ? 'error' : 'warn',
        correlationId,
        method: req.method,
        path: req.originalUrl ?? req.url,
        status,
        detail: status >= 500 ? internalMessage : detail,
        ...(status >= 500 && exception instanceof Error
          ? { stack: exception.stack }
          : {}),
      }),
    );

    res
      .status(status)
      .type('application/problem+json')
      .json({
        type: problemType(status),
        title: HttpStatus[status] ?? 'Error',
        status,
        detail,
        instance: req.originalUrl ?? req.url,
        correlationId,
      });
  }
}
