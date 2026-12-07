import { INestApplication, ValidationPipe } from '@nestjs/common';

/**
 * Єдина конфігурація застосунку для main.ts та e2e-тестів.
 * Глобальна валідація DTO на межі сервера (whitelist відкидає зайві поля).
 */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
}
