import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as bcrypt from "bcrypt";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const BCRYPT_ROUNDS = 12;

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (isProd && (!adminPassword || adminPassword.length < 12)) {
    throw new Error(
      "У production потрібен SEED_ADMIN_PASSWORD (щонайменше 12 символів)",
    );
  }
  // Лише для локальної розробки; у production сюди не потрапляємо
  const seedPassword = process.env.SEED_PASSWORD ?? "password123";
  const passwordHash = await bcrypt.hash(seedPassword, BCRYPT_ROUNDS);
  const adminHash = adminPassword
    ? await bcrypt.hash(adminPassword, BCRYPT_ROUNDS)
    : passwordHash;

  const admin = await prisma.user.upsert({
    where: { email: "admin@chesshub.com" },
    // існуючому адміну пароль міняємо лише якщо SEED_ADMIN_PASSWORD задано явно
    update: adminPassword
      ? { role: "ADMIN", passwordHash: adminHash }
      : { role: "ADMIN" },
    create: {
      email: "admin@chesshub.com",
      username: "admin",
      passwordHash: adminHash,
      role: "ADMIN",
      rating: 1800,
    },
  });

  const users = [admin];

  for (let i = 1; i <= 120; i++) {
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

  let createdGames = 0;

  for (let i = 1; i <= 100; i++) {
    const white = users[i];
    const black = users[i + 1];
    const isFinished = i <= 20;

    const existing = await prisma.game.findFirst({
      where: {
        AND: [
          { players: { some: { userId: white.id, color: "WHITE" as const } } },
          ...(isFinished
            ? [{ players: { some: { userId: black.id, color: "BLACK" as const } } }]
            : []),
        ],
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

    createdGames += 1;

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
        skipDuplicates: true,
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
        skipDuplicates: true,
      });
    }
  }

  console.log(`Seed completed: ${users.length} users, ${createdGames} new games`);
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