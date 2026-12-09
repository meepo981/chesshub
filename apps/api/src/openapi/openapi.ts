import { HttpStatus, INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { problemType } from '../common/problem-details.filter';

const PROBLEM_REF = { $ref: '#/components/schemas/Problem' };
const ERROR_DESCRIPTIONS: Record<string, string> = {
  '400': 'Помилка валідації або порушення правил гри',
  '401': 'Відсутній або недійсний JWT',
  '403': 'Недостатньо прав або не ваш хід',
  '404': 'Ресурс не знайдено (або недоступний користувачу)',
  '409': 'Конфлікт стану (версія, повторна дія, партія неактивна)',
  '500': 'Внутрішня помилка сервера (без технічних деталей)',
};

/** Помилки, які операція реально може повернути (а не весь набір для всіх). */
const OPERATION_ERRORS: Record<string, string[]> = {
  'GET /health': ['500'],
  'POST /auth/register': ['400', '409', '500'],
  'POST /auth/login': ['400', '401', '500'],
  'GET /users/me': ['401', '404', '500'],
  'GET /users/leaderboard': ['400', '401', '500'],
  'GET /users/admin/games': ['400', '401', '403', '500'],
  'PATCH /users/admin/games/{id}/cancel': ['401', '403', '404', '409', '500'],
  'POST /games': ['401', '500'],
  'GET /games/waiting': ['401', '500'],
  'POST /games/{id}/join': ['400', '401', '404', '409', '500'],
  'POST /games/{id}/resign': ['401', '404', '409', '500'],
  'GET /games/{id}': ['401', '404', '500'],
  'POST /games/{id}/moves': ['400', '401', '403', '404', '409', '500'],
};
// Для нової, ще не описаної операції лишається повний набір (безпечний запасний варіант).
const ALL_ERRORS = Object.keys(ERROR_DESCRIPTIONS);

function problemExample(status: number, instance: string) {
  return {
    type: problemType(status),
    title: HttpStatus[status] ?? 'ERROR',
    status,
    detail: status >= 500 ? 'Internal server error' : 'Опис помилки',
    instance,
    correlationId: '3f6c1a52-8d0e-4b7a-9c1d-2e5b7a9f0c11',
  };
}

/** OpenAPI 3.1: `nullable: true` замінюється на `type: [..., 'null']`. */
function toOpenApi31(node: unknown): void {
  if (Array.isArray(node)) return node.forEach(toOpenApi31);
  if (!node || typeof node !== 'object') return;
  const obj = node as Record<string, any>;
  if (obj.nullable === true) {
    delete obj.nullable;
    if (typeof obj.type === 'string') obj.type = [obj.type, 'null'];
  } else if ('nullable' in obj) {
    delete obj.nullable;
  }
  Object.values(obj).forEach(toOpenApi31);
}

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('ChessHub API')
    .setDescription('REST API для онлайн-платформи шахів у реальному часі')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, config);

  // Єдиний формат помилок (RFC 9457) для всіх операцій
  doc.components ??= {};
  doc.components.schemas ??= {};
  doc.components.schemas['Problem'] = {
    type: 'object',
    required: ['type', 'title', 'status', 'detail', 'instance'],
    properties: {
      type: {
        type: 'string',
        example: 'https://chesshub.app/problems/not-found',
      },
      title: { type: 'string', example: 'NOT_FOUND' },
      status: { type: 'integer', example: 404 },
      detail: { type: 'string', example: 'Game not found' },
      instance: {
        type: 'string',
        example: '/games/00000000-0000-0000-0000-000000000000',
      },
      correlationId: { type: 'string' },
    },
  };
  for (const [path, item] of Object.entries(doc.paths)) {
    for (const [method, op] of Object.entries(item as Record<string, any>)) {
      if (!op || typeof op !== 'object' || !op.responses) continue;
      const codes = OPERATION_ERRORS[`${method.toUpperCase()} ${path}`] ?? ALL_ERRORS;
      for (const code of codes) {
        op.responses[code] ??= {
          description: ERROR_DESCRIPTIONS[code],
          content: {
            'application/problem+json': {
              schema: PROBLEM_REF,
              example: problemExample(Number(code), path),
            },
          },
        };
      }
    }
  }
  toOpenApi31(doc);
  doc.openapi = '3.1.0';
  return doc;
}
