import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as bcrypt from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@chesshub.com" },
    update: { role: "ADMIN" },
    create: {
      email: "admin@chesshub.com",
      username: "admin",
      passwordHash,
      role: "ADMIN",
      rating: 1800,
    },
  });

  const users = [admin];

  for (let i = 1; i <= 50; i++) {
    const user = await prisma.user.upsert({
      where: { email: `player${i}@chesshub.com` },
      update: {},
      create: {
        email: `player${i}@chesshub.com`,
        username: `grandmaster_${i}`,
        passwordHash,
        role: "PLAYER",
        rating: 1000 + i * 20,
      },
    });
    users.push(user);
  }

  for (let i = 1; i <= 30; i++) {
    const white = users[i];
    const black = users[i + 1];
    const isFinished = i <= 20;

    const existing = await prisma.game.findFirst({
      where: {
        players: {
          every: {
            userId: { in: [white.id, black.id] },
          },
        },
      },
    });

    if (existing) continue;

    const game = await prisma.game.create({
      data: {
        status: isFinished ? "FINISHED" : "WAITING",
        result: isFinished ? (i % 2 === 0 ? "WHITE_WIN" : "BLACK_WIN") : null,
        fen: isFinished
          ? "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"
          : "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        version: isFinished ? 2 : 0,
        startedAt: isFinished ? new Date(Date.now() - 3600000) : null,
        finishedAt: isFinished ? new Date() : null,
        players: {
          create: isFinished
            ? [
                { userId: white.id, color: "WHITE" },
                { userId: black.id, color: "BLACK" },
              ]
            : [{ userId: white.id, color: "WHITE" }],
        },
      },
    });

    if (isFinished) {
      await prisma.move.createMany({
        data: [
          {
            gameId: game.id,
            moveNumber: 1,
            fromSquare: "e2",
            toSquare: "e4",
            san: "e4",
            fenAfter:
              "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
          },
          {
            gameId: game.id,
            moveNumber: 2,
            fromSquare: "e7",
            toSquare: "e5",
            san: "e5",
            fenAfter:
              "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          },
        ],
      });

      await prisma.ratingHistory.createMany({
        data: [
          {
            userId: white.id,
            gameId: game.id,
            oldRating: white.rating,
            newRating: i % 2 === 0 ? white.rating + 15 : white.rating - 15,
          },
          {
            userId: black.id,
            gameId: game.id,
            oldRating: black.rating,
            newRating: i % 2 === 0 ? black.rating - 15 : black.rating + 15,
          },
        ],
      });
    }
  }

  console.log("Seed completed: 51 users, 30 games");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });