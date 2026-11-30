import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getLeaderboard(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        select: {
          id: true,
          username: true,
          rating: true,
          role: true,
          createdAt: true,
        },
        orderBy: { rating: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.user.count(),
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
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        games: {
          include: {
            game: {
              include: {
                players: {
                  include: {
                    user: { select: { id: true, username: true, rating: true } },
                  },
                },
              },
            },
          },
          orderBy: { game: { createdAt: "desc" } },
          take: 20,
        },
      },
    });

    if (!user) {
      throw new NotFoundException("Пользователь не найден");
    }

    return user;
  }

  async getAllGamesAdmin(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.game.findMany({
        include: {
          players: {
            include: {
              user: { select: { id: true, username: true, rating: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.game.count(),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async cancelGameAdmin(gameId: string) {
    const game = await this.prisma.game.findUnique({ where: { id: gameId } });
    if (!game) {
      throw new NotFoundException("Партия не найдена");
    }

    return this.prisma.game.update({
      where: { id: gameId },
      data: {
        status: "CANCELLED",
        finishedAt: new Date(),
      },
    });
  }
}