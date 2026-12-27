import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GameLobbyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Створення партії ідемпотентне: поки у гравця є власна партія у статусі
   * WAITING, повторний запит повертає її, а не створює дублікат.
   *
   * Перевірка й створення виконуються в одній транзакції з блокуванням рядка
   * гравця (FOR UPDATE), тому одночасні запити одного гравця стають у чергу,
   * і другий уже бачить партію, створену першим.
   */
  async createGame(userId: string) {
    const include = {
      players: {
        include: {
          user: { select: { id: true, username: true, rating: true } },
        },
      },
    };

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;

      const existing = await tx.game.findFirst({
        where: {
          status: 'WAITING',
          players: { some: { userId, color: 'WHITE' } },
        },
        include,
        orderBy: { createdAt: 'asc' },
      });
      if (existing) {
        return existing;
      }

      return tx.game.create({
        data: {
          status: 'WAITING',
          players: { create: { userId, color: 'WHITE' } },
        },
        include,
      });
    });
  }

  async getWaitingGames() {
    return this.prisma.game.findMany({
      where: {
        status: 'WAITING',
      },
      include: {
        players: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                rating: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async joinGame(gameId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.game.updateMany({
        where: {
          id: gameId,
          status: 'WAITING',
          players: {
            none: { userId },
          },
        },
        data: {
          status: 'ACTIVE',
          startedAt: new Date(),
        },
      });

      if (locked.count === 0) {
        const existing = await tx.game.findUnique({
          where: { id: gameId },
          include: { players: true },
        });

        if (!existing) {
          throw new NotFoundException('Game not found');
        }
        if (existing.players.some((p) => p.userId === userId)) {
          throw new ConflictException('You are already in this game');
        }
        throw new BadRequestException('Game has already started or finished');
      }

      await tx.gamePlayer.create({
        data: {
          gameId,
          userId,
          color: 'BLACK',
        },
      });

      return tx.game.findUnique({
        where: { id: gameId },
        include: {
          players: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  rating: true,
                },
              },
            },
          },
        },
      });
    });
  }
}
