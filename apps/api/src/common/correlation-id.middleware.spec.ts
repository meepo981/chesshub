import { describe, expect, it, vi } from 'vitest';
import {
  correlationIdMiddleware,
  resolveCorrelationId,
} from './correlation-id.middleware';

describe('correlation id', () => {
  it('зберігає коректний клієнтський ідентифікатор', () => {
    expect(resolveCorrelationId('abc-12345_XYZ')).toBe('abc-12345_XYZ');
  });

  it('замінює небезпечний або надто короткий ідентифікатор на UUID', () => {
    for (const bad of ['x', 'a b c d e f g h', '{"a":1}\n{"level":"error"}', 42]) {
      expect(resolveCorrelationId(bad)).toMatch(/^[0-9a-f-]{36}$/);
    }
  });

  it('виставляє заголовок відповіді та викликає next', () => {
    const req: any = { headers: {} };
    const res: any = { setHeader: vi.fn(), on: vi.fn() };
    const next = vi.fn();

    correlationIdMiddleware(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      'x-correlation-id',
      req.headers['x-correlation-id'],
    );
    expect(next).toHaveBeenCalled();
  });
});
