import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { GameLobbyService } from './game-lobby.service';

// Юніт-тести не потребують згенерованого Prisma-клієнта
vi.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('GameLobbyService.joinGame', () => {
  let prisma: any;
  let service: GameLobbyService;

  beforeEach(() => {
    prisma = {
      game: { updateMany: vi.fn(), findUnique: vi.fn() },
      gamePlayer: { create: vi.fn() },
    };
    prisma.$transaction = vi.fn(async (cb: any) => cb(prisma));
    service = new GameLobbyService(prisma);
  });

  it('успіх: статус ACTIVE і другий гравець отримує BLACK', async () => {
    prisma.game.updateMany.mockResolvedValue({ count: 1 });
    prisma.game.findUnique.mockResolvedValue({ id: 'g1', status: 'ACTIVE' });

    await service.joinGame('g1', 'u2');

    expect(prisma.game.updateMany.mock.calls[0][0].where).toMatchObject({
      id: 'g1',
      status: 'WAITING',
    });
    expect(prisma.gamePlayer.create).toHaveBeenCalledWith({
      data: { gameId: 'g1', userId: 'u2', color: 'BLACK' },
    });
  });

  it('гонитва: програв конкурентний join -> 400, гравець не додається', async () => {
    prisma.game.updateMany.mockResolvedValue({ count: 0 });
    prisma.game.findUnique.mockResolvedValue({
      id: 'g1',
      players: [{ userId: 'u1' }, { userId: 'u3' }],
    });
    await expect(service.joinGame('g1', 'u2')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.gamePlayer.create).not.toHaveBeenCalled();
  });

  it('повторний вхід у власну партію -> 409', async () => {
    prisma.game.updateMany.mockResolvedValue({ count: 0 });
    prisma.game.findUnique.mockResolvedValue({
      id: 'g1',
      players: [{ userId: 'u1' }],
    });
    await expect(service.joinGame('g1', 'u1')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('неіснуюча партія -> 404', async () => {
    prisma.game.updateMany.mockResolvedValue({ count: 0 });
    prisma.game.findUnique.mockResolvedValue(null);
    await expect(service.joinGame('nope', 'u1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('GameLobbyService.createGame', () => {
  let prisma: any;
  let service: GameLobbyService;

  beforeEach(() => {
    prisma = {
      game: { findFirst: vi.fn(), create: vi.fn() },
      $queryRaw: vi.fn(),
    };
    prisma.$transaction = vi.fn(async (cb: any) => cb(prisma));
    service = new GameLobbyService(prisma);
  });

  it('створює нову партію, якщо власної WAITING-партії ще немає', async () => {
    prisma.game.findFirst.mockResolvedValue(null);
    prisma.game.create.mockResolvedValue({ id: 'g-new' });

    const game = await service.createGame('u1');

    expect(game).toEqual({ id: 'g-new' });
    expect(prisma.game.create).toHaveBeenCalledTimes(1);
  });

  it('блокує рядок гравця до перевірки наявної партії', async () => {
    prisma.game.findFirst.mockResolvedValue(null);

    await service.createGame('u1');

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(prisma.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      prisma.game.findFirst.mock.invocationCallOrder[0],
    );
  });

  it('ідемпотентність: повторний запит повертає наявну партію без дубліката', async () => {
    prisma.game.findFirst.mockResolvedValue({ id: 'g-existing' });

    const game = await service.createGame('u1');

    expect(game).toEqual({ id: 'g-existing' });
    expect(prisma.game.create).not.toHaveBeenCalled();
  });
});
