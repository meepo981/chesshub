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

describe('UsersService: фільтри та стабільне сортування', () => {
  let prisma: any;
  let service: UsersService;

  beforeEach(() => {
    prisma = {
      user: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
      game: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
    };
    service = new UsersService(prisma);
  });

  it('лідерборд: сортування завершується унікальним id', async () => {
    await service.getLeaderboard(2, 10);
    const args = prisma.user.findMany.mock.calls[0][0];
    expect(args.orderBy).toEqual([{ rating: 'desc' }, { id: 'asc' }]);
    expect(args.skip).toBe(10);
  });

  it('лідерборд: пошук за username без урахування регістру, total рахується з тим самим фільтром', async () => {
    await service.getLeaderboard(1, 10, 'mag');
    const where = { username: { contains: 'mag', mode: 'insensitive' } };
    expect(prisma.user.findMany.mock.calls[0][0].where).toEqual(where);
    expect(prisma.user.count).toHaveBeenCalledWith({ where });
  });

  it('адмін-список: фільтр за статусом і стабільне сортування', async () => {
    await service.getAllGamesAdmin(1, 10, 'ACTIVE');
    const args = prisma.game.findMany.mock.calls[0][0];
    expect(args.where).toEqual({ status: 'ACTIVE' });
    expect(args.orderBy).toEqual([{ createdAt: 'desc' }, { id: 'desc' }]);
    expect(prisma.game.count).toHaveBeenCalledWith({
      where: { status: 'ACTIVE' },
    });
  });

  it('без фільтрів where порожній', async () => {
    await service.getAllGamesAdmin();
    expect(prisma.game.findMany.mock.calls[0][0].where).toEqual({});
  });
});
