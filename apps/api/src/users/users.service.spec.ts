import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';

// Юніт-тести не потребують згенерованого Prisma-клієнта
vi.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('UsersService.cancelGameAdmin', () => {
  let prisma: any;
  let service: UsersService;

  beforeEach(() => {
    prisma = { game: { updateMany: vi.fn(), findUnique: vi.fn() } };
    service = new UsersService(prisma);
  });

  it('скасовує лише WAITING/ACTIVE', async () => {
    prisma.game.updateMany.mockResolvedValue({ count: 1 });
    prisma.game.findUnique.mockResolvedValue({ id: 'g1', status: 'CANCELLED' });
    await service.cancelGameAdmin('g1');
    expect(prisma.game.updateMany.mock.calls[0][0].where.status).toEqual({
      in: ['WAITING', 'ACTIVE'],
    });
  });

  it('завершена партія -> 409', async () => {
    prisma.game.updateMany.mockResolvedValue({ count: 0 });
    prisma.game.findUnique.mockResolvedValue({ id: 'g1' });
    await expect(service.cancelGameAdmin('g1')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('невідома партія -> 404', async () => {
    prisma.game.updateMany.mockResolvedValue({ count: 0 });
    prisma.game.findUnique.mockResolvedValue(null);
    await expect(service.cancelGameAdmin('x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
