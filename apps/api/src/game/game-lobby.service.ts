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

  async createGame(userId: string) {
    return this.prisma.game.create({
      data: {
        status: 'WAITING',
        players: {
          create: {
            userId,
            color: 'WHITE',
          },
        },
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
          throw new NotFoundException('Партия не найдена');
        }
        if (existing.players.some((p) => p.userId === userId)) {
          throw new ConflictException('Вы уже находитесь в этой партии');
        }
        throw new BadRequestException('Эта партия уже началась или завершена');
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
