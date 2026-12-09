import { randomUUID } from 'crypto';

export const CORRELATION_HEADER = 'x-correlation-id';

// Клієнтський ідентифікатор приймаємо лише у безпечному форматі,
// щоб через заголовок не можна було підмішати зайве у JSON-логи.
const SAFE_ID = /^[A-Za-z0-9._-]{8,64}$/;

export function resolveCorrelationId(incoming: unknown): string {
  return typeof incoming === 'string' && SAFE_ID.test(incoming)
    ? incoming
    : randomUUID();
}

/** Додає correlation ID до запиту/відповіді та пише один структурований лог на запит. */
export function correlationIdMiddleware(
  req: any,
  res: any,
  next: () => void,
): void {
  const correlationId = resolveCorrelationId(req.headers[CORRELATION_HEADER]);
  req.headers[CORRELATION_HEADER] = correlationId;
  res.setHeader(CORRELATION_HEADER, correlationId);

  const start = Date.now();
  res.on('finish', () => {
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        correlationId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - start,
      }),
    );
  });
  next();
}
