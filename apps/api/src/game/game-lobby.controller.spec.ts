import { describe, expect, it, vi } from 'vitest';
import { GameLobbyController } from './game-lobby.controller';

vi.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('GameLobbyController.joinGame', () => {
  const req = { user: { sub: 'u2' } };

  it('після приєднання сповіщає кімнату партії', async () => {
    const game = { id: 'g1', status: 'ACTIVE' };
    const lobby: any = { joinGame: vi.fn().mockResolvedValue(game) };
    const gateway: any = { notifyGameStarted: vi.fn() };
    const controller = new GameLobbyController(lobby, {} as any, gateway);

    await expect(controller.joinGame('g1', req)).resolves.toBe(game);
    expect(gateway.notifyGameStarted).toHaveBeenCalledWith('g1', game);
  });

  it('не сповіщає, якщо приєднатися не вдалося', async () => {
    const lobby: any = { joinGame: vi.fn().mockRejectedValue(new Error('x')) };
    const gateway: any = { notifyGameStarted: vi.fn() };
    const controller = new GameLobbyController(lobby, {} as any, gateway);

    await expect(controller.joinGame('g1', req)).rejects.toThrow('x');
    expect(gateway.notifyGameStarted).not.toHaveBeenCalled();
  });
});
