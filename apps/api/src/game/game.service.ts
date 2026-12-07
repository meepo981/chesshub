import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Chess } from "chess.js";
import { MakeMoveDto } from "./dto/make-move.dto";

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}


async assertPlayerInGame(gameId: string, userId: string) {
  const player = await this.prisma.gamePlayer.findFirst({
    where: {
      gameId,
      userId,
    },
  });

  if (!player) {
    throw new ForbiddenException("You are not a player in this game");
  }
}


private calculateElo(
  whiteRating: number,
  blackRating: number,
  result: "WHITE_WIN" | "BLACK_WIN" | "DRAW",
) {
  const k = 32;

  const expectedWhite =
    1 / (1 + Math.pow(10, (blackRating - whiteRating) / 400));

  const expectedBlack = 1 - expectedWhite;

  const actualWhite =
    result === "WHITE_WIN" ? 1 : result === "DRAW" ? 0.5 : 0;

  const actualBlack = 1 - actualWhite;

  return {
    whiteNew: Math.max(
      100,
      Math.round(whiteRating + k * (actualWhite - expectedWhite)),
    ),
    blackNew: Math.max(
      100,
      Math.round(blackRating + k * (actualBlack - expectedBlack)),
    ),
  };
}

async getGame(gameId: string, userId: string) {
  await this.assertPlayerInGame(gameId, userId);

  const game = await this.prisma.game.findUnique({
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
      moves: {
        orderBy: { moveNumber: "asc" },
      },
    },
  });

  if (!game) {
    throw new NotFoundException("Game not found");
  }

  return game;
}


  async makeMove(gameId: string, dto: MakeMoveDto, userId: string) {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId },
      include: {
        players: {
          include: { user: true },
        },
      },
    });

    if (!game) {
      throw new NotFoundException("Game not found");
    }

    if (game.status !== "ACTIVE") {
      throw new BadRequestException("Game is not active");
    }

    const chess = new Chess(game.fen);

  const player = game.players.find((p) => p.userId === userId);

  if (!player) {
    throw new ForbiddenException("You are not a player in this game");
  }

  const expectedColor = chess.turn() === "w" ? "WHITE" : "BLACK";

  if (player.color !== expectedColor) {
    throw new ForbiddenException("Not your turn");
  }

    let move;
    try {
      move = chess.move({
        from: dto.from,
        to: dto.to,
        promotion: dto.promotion?.toLowerCase() as
          | "q"
          | "r"
          | "b"
          | "n"
          | undefined,
      });
    } catch {
      throw new BadRequestException("Invalid chess move");
    }

    if (!move) {
      throw new BadRequestException("Illegal chess move");
    }

    const isGameOver = chess.isGameOver();
    const result = isGameOver
      ? chess.isDraw()
        ? "DRAW"
        : chess.turn() === "b"
          ? "WHITE_WIN"
          : "BLACK_WIN"
      : null;

    const updatedGame = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.game.updateMany({
        where: {
          id: gameId,
          status: "ACTIVE",
          version: game.version,
        },
        data: {
          fen: chess.fen(),
          version: { increment: 1 },
          ...(isGameOver
            ? {
                status: "FINISHED",
                result,
                finishedAt: new Date(),
              }
            : {}),
        },
      });

      if (locked.count === 0) {
        throw new ConflictException("Concurrent move detected, try again");
      }

      await tx.move.create({
        data: {
          gameId,
          moveNumber: game.version + 1,
          fromSquare: move.from,
          toSquare: move.to,
          san: move.san,
          fenAfter: chess.fen(),
        },
      });

      if (isGameOver && result && game.players.length === 2) {
        const white = game.players.find((p) => p.color === "WHITE")!;
        const black = game.players.find((p) => p.color === "BLACK")!;

        const delta = result === "DRAW" ? 0 : 15;
        const { whiteNew, blackNew } = this.calculateElo(
          white.user.rating,
          black.user.rating,
          result,
        );

        await tx.user.update({
          where: { id: white.userId },
          data: { rating: whiteNew },
        });
        await tx.user.update({
          where: { id: black.userId },
          data: { rating: blackNew },
        });

        await tx.ratingHistory.createMany({
          data: [
            {
              userId: white.userId,
              gameId,
              oldRating: white.user.rating,
              newRating: whiteNew,
            },
            {
              userId: black.userId,
              gameId,
              oldRating: black.user.rating,
              newRating: blackNew,
            },
          ],
        });
      }

      return tx.game.findUnique({
        where: { id: gameId },
        include: {
          players: {
            include: {
              user: { select: { id: true, username: true, rating: true } },
            },
          },
          moves: { orderBy: { moveNumber: "asc" } },
        },
      });
    });

    return {
      move,
      game: updatedGame,
      fen: chess.fen(),
      isGameOver,
    };
  }

  async resign(gameId: string, userId: string) {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId },
      include: {
        players: {
          include: { user: true },
        },
      },
    });

    if (!game) {
      throw new NotFoundException("Game not found");
    }

    if (game.status !== "ACTIVE") {
      throw new BadRequestException("Game is not active");
    }

    const player = game.players.find((p) => p.userId === userId);
    if (!player) {
      throw new ForbiddenException("You are not a player in this game");
    }

    const result = player.color === "WHITE" ? "BLACK_WIN" : "WHITE_WIN";

    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.game.updateMany({
        where: { id: gameId, status: "ACTIVE" },
        data: {
          status: "FINISHED",
          result,
          finishedAt: new Date(),
        },
      });

      if (locked.count === 0) {
        throw new ConflictException("Game already finished");
      }

      if (game.players.length === 2) {
        const white = game.players.find((p) => p.color === "WHITE")!;
        const black = game.players.find((p) => p.color === "BLACK")!;
        const delta = 15;

        const { whiteNew, blackNew } = this.calculateElo(
          white.user.rating,
          black.user.rating,
          result,
        );

        await tx.user.update({
          where: { id: white.userId },
          data: { rating: whiteNew },
        });
        await tx.user.update({
          where: { id: black.userId },
          data: { rating: blackNew },
        });

        await tx.ratingHistory.createMany({
          data: [
            {
              userId: white.userId,
              gameId,
              oldRating: white.user.rating,
              newRating: whiteNew,
            },
            {
              userId: black.userId,
              gameId,
              oldRating: black.user.rating,
              newRating: blackNew,
            },
          ],
        });
      }

      return tx.game.findUnique({
        where: { id: gameId },
        include: {
          players: {
            include: {
              user: { select: { id: true, username: true, rating: true } },
            },
          },
        },
      });
    });
  }
}