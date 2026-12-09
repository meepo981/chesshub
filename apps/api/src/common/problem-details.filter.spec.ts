import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProblemDetailsFilter } from './problem-details.filter';

function run(exception: unknown) {
  const json = vi.fn();
  const res: any = {
    status: vi.fn().mockReturnThis(),
    type: vi.fn().mockReturnThis(),
    json,
    getHeader: vi.fn(),
  };
  const req: any = { headers: {}, url: '/x', originalUrl: '/x', method: 'GET' };
  const host: any = {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  };
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  new ProblemDetailsFilter().catch(exception, host);
  return { res, body: json.mock.calls[0][0] };
}

describe('ProblemDetailsFilter', () => {
  it('500: не розкриває внутрішнє повідомлення та стек клієнту', () => {
    const { res, body } = run(
      new Error('Invalid `prisma.user.findMany()` invocation: secret'),
    );
    expect(res.status).toHaveBeenCalledWith(500);
    expect(body.detail).toBe('Internal server error');
    expect(JSON.stringify(body)).not.toContain('prisma');
    expect(JSON.stringify(body)).not.toContain('stack');
    expect(body.type).toBe('https://chesshub.app/problems/internal-error');
  });

  it('404: стабільний type та application/problem+json', () => {
    const { res, body } = run(new NotFoundException('Game not found'));
    expect(res.type).toHaveBeenCalledWith('application/problem+json');
    expect(body).toMatchObject({
      type: 'https://chesshub.app/problems/not-found',
      status: 404,
      detail: 'Game not found',
    });
  });

  it('400 валідації: повідомлення об’єднуються в detail', () => {
    const { body } = run(
      new BadRequestException({ message: ['a must be x', 'b must be y'] }),
    );
    expect(body.detail).toBe('a must be x; b must be y');
  });
});
