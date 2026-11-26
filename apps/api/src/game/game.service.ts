
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { Chess } from "chess.js";
import { MakeMoveDto } from "./dto/make-move.dto";

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}

  async getGame(gameId: string) {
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

  async makeMove(gameId: string, dto: MakeMoveDto) {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId },
    });

    if (!game) {
      throw new NotFoundException("Game not found");
    }

    if (game.status !== "ACTIVE") {
      throw new BadRequestException("Game is not active");
    }

    const chess = new Chess(game.fen);

    let move;

    try {
      move = chess.move({
        from: dto.from,
        to: dto.to,
        promotion: dto.promotion?.toLowerCase() as
          "q" | "r" | "b" | "n" | undefined,
      });
    } catch {
      throw new BadRequestException("Invalid chess move");
    }

    if (!move) {
      throw new BadRequestException("Illegal chess move");
    }

    const moveNumber = await this.prisma.move.count({
      where: { gameId },
    });

    const updatedGame = await this.prisma.$transaction(async (tx) => {
      await tx.move.create({
        data: {
          gameId,
          moveNumber: moveNumber + 1,
          fromSquare: move.from,
          toSquare: move.to,
          san: move.san,
          fenAfter: chess.fen(),
        },
      });

      return tx.game.update({
        where: { id: gameId },
        data: {
          fen: chess.fen(),
          version: { increment: 1 },
          ...(chess.isGameOver()
            ? {
                status: "FINISHED",
                result: chess.isDraw()
                  ? "DRAW"
                  : chess.turn() === "b"
                    ? "WHITE_WIN"
                    : "BLACK_WIN",
                finishedAt: new Date(),
              }
            : {}),
        },
      });
    });

    return {
      move,
      game: updatedGame,
      fen: chess.fen(),
      isGameOver: chess.isGameOver(),
    };
  }
}
