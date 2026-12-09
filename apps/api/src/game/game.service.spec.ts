import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { GameService } from './game.service';

// Юніт-тести не потребують згенерованого Prisma-клієнта
vi.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
// Після 1.f3 e5 2.g4: чорні ходять Qh4# (мат)
const FOOLS_MATE_FEN =
  'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq g3 0 2';

function makeGame(overrides: Record<string, unknown> = {}) {
  return {
    id: 'g1',
    status: 'ACTIVE',
    fen: START_FEN,
    version: 0,
    players: [
      { userId: 'white', color: 'WHITE', user: { id: 'white', rating: 1200 } },
      { userId: 'black', color: 'BLACK', user: { id: 'black', rating: 1200 } },
    ],
    ...overrides,
  };
}

function makePrisma() {
  const prisma: any = {
    game: { findUnique: vi.fn(), updateMany: vi.fn() },
    gamePlayer: { findFirst: vi.fn() },
    move: { create: vi.fn() },
    user: { update: vi.fn() },
    ratingHistory: { createMany: vi.fn() },
  };
  prisma.$transaction = vi.fn(async (cb: (tx: unknown) => unknown) =>
    cb(prisma),
  );
  return prisma;
}

describe('GameService.makeMove', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: GameService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new GameService(prisma);
  });

  it('чужа партія: хід від стороннього -> 404 (існування не розкривається)', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame());
    await expect(
      service.makeMove('g1', { from: 'e2', to: 'e4' }, 'stranger'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('забороняє хід поза чергою', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame());
    await expect(
      service.makeMove('g1', { from: 'e7', to: 'e5' }, 'black'),
    ).rejects.toThrow('Not your turn');
  });

  it('відхиляє нелегальний хід', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame());
    await expect(
      service.makeMove('g1', { from: 'e2', to: 'e5' }, 'white'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('відхиляє хід у неактивній партії -> 409', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame({ status: 'FINISHED' }));
    await expect(
      service.makeMove('g1', { from: 'e2', to: 'e4' }, 'white'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('сторонній у завершеній партії теж отримує 404, а не 409 (без витоку існування)', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame({ status: 'FINISHED' }));
    await expect(
      service.makeMove('g1', { from: 'e2', to: 'e4' }, 'stranger'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('при конфлікті версій повертає ConflictException і не пише хід', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame());
    prisma.game.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service.makeMove('g1', { from: 'e2', to: 'e4' }, 'white'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.move.create).not.toHaveBeenCalled();
  });

  it('легальний хід: умовне оновлення за version та запис ходу', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame());
    prisma.game.updateMany.mockResolvedValue({ count: 1 });

    const res = await service.makeMove('g1', { from: 'e2', to: 'e4' }, 'white');

    const arg = prisma.game.updateMany.mock.calls[0][0];
    expect(arg.where).toMatchObject({ id: 'g1', status: 'ACTIVE', version: 0 });
    expect(arg.data.version).toEqual({ increment: 1 });
    expect(prisma.move.create.mock.calls[0][0].data).toMatchObject({
      moveNumber: 1,
      san: 'e4',
    });
    expect(res.isGameOver).toBe(false);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('мат: партія завершується, рейтинги Ело оновлюються в тій самій транзакції', async () => {
    prisma.game.findUnique.mockResolvedValue(
      makeGame({ fen: FOOLS_MATE_FEN, version: 3 }),
    );
    prisma.game.updateMany.mockResolvedValue({ count: 1 });

    const res = await service.makeMove('g1', { from: 'd8', to: 'h4' }, 'black');

    expect(res.isGameOver).toBe(true);
    expect(prisma.game.updateMany.mock.calls[0][0].data).toMatchObject({
      status: 'FINISHED',
      result: 'BLACK_WIN',
    });
    const updates = prisma.user.update.mock.calls.map((c: any[]) => c[0]);
    expect(updates).toContainEqual({
      where: { id: 'black' },
      data: { rating: 1216 },
    });
    expect(updates).toContainEqual({
      where: { id: 'white' },
      data: { rating: 1184 },
    });
    expect(prisma.ratingHistory.createMany).toHaveBeenCalledTimes(1);
  });
});

describe('GameService.resign / assertPlayerInGame', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: GameService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new GameService(prisma);
  });

  it('assertPlayerInGame кидає NotFound для стороннього', async () => {
    prisma.gamePlayer.findFirst.mockResolvedValue(null);
    await expect(service.assertPlayerInGame('g1', 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('здача чорних = перемога білих і перерахунок рейтингу', async () => {
    prisma.game.findUnique
      .mockResolvedValueOnce(makeGame())
      .mockResolvedValueOnce({ id: 'g1' });
    prisma.game.updateMany.mockResolvedValue({ count: 1 });

    await service.resign('g1', 'black');

    expect(prisma.game.updateMany.mock.calls[0][0].data).toMatchObject({
      status: 'FINISHED',
      result: 'WHITE_WIN',
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'white' },
      data: { rating: 1216 },
    });
  });

  it('здача: сторонній отримує 404 навіть для завершеної/неактивної партії', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame({ status: 'FINISHED' }));
    await expect(service.resign('g1', 'stranger')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.game.updateMany).not.toHaveBeenCalled();
  });

  it('здача в неактивній (не ACTIVE) партії дає Conflict для учасника', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame({ status: 'WAITING' }));
    await expect(service.resign('g1', 'white')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('повторна здача вже завершеної партії дає Conflict', async () => {
    prisma.game.findUnique.mockResolvedValue(makeGame());
    prisma.game.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.resign('g1', 'black')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
