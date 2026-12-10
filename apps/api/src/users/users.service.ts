import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { GameStatusFilter } from './dto/admin-games-query.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Пагінація зі зміщенням (offset): обсяг даних невеликий, а інтерфейс потребує
   * переходу на довільну сторінку. Щоб сторінки не дублювали й не пропускали
   * записи з однаковим рейтингом, сортування завершується унікальним id.
   */
  async getLeaderboard(page = 1, limit = 10, search?: string) {
    const skip = (page - 1) * limit;
    const where = search
      ? { username: { contains: search, mode: 'insensitive' as const } }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          rating: true,
          role: true,
          createdAt: true,
        },
        orderBy: [{ rating: 'desc' }, { id: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        rating: true,
        createdAt: true,
        ratingHistory: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        games: {
          include: {
            game: {
              include: {
                players: {
                  include: {
                    user: {
                      select: { id: true, username: true, rating: true },
                    },
                  },
                },
              },
            },
          },
          orderBy: { game: { createdAt: 'desc' } },
          take: 20,
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async getAllGamesAdmin(page = 1, limit = 10, status?: GameStatusFilter) {
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};
    const [items, total] = await Promise.all([
      this.prisma.game.findMany({
        where,
        include: {
          players: {
            include: {
              user: { select: { id: true, username: true, rating: true } },
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.game.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async cancelGameAdmin(gameId: string) {
    // Скасувати можна лише партію, що ще триває: завершену не чіпаємо.
    const { count } = await this.prisma.game.updateMany({
      where: { id: gameId, status: { in: ['WAITING', 'ACTIVE'] } },
      data: { status: 'CANCELLED', finishedAt: new Date() },
    });

    if (count === 0) {
      const exists = await this.prisma.game.findUnique({
        where: { id: gameId },
        select: { id: true },
      });
      if (!exists) {
        throw new NotFoundException('Game not found');
      }
      throw new ConflictException('Game is already finished or cancelled');
    }

    return this.prisma.game.findUnique({ where: { id: gameId } });
  }
}
