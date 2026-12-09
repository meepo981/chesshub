import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

const PROBLEM_REF = { $ref: '#/components/schemas/Problem' };
const ERROR_CODES: Record<string, string> = {
  '400': 'Помилка валідації або порушення правил гри',
  '401': 'Відсутній або недійсний JWT',
  '403': 'Недостатньо прав',
  '404': 'Ресурс не знайдено',
  '409': 'Конфлікт стану (версія, повторна дія)',
  '500': 'Внутрішня помилка сервера (без технічних деталей)',
};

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
  for (const item of Object.values(doc.paths)) {
    for (const op of Object.values(item) as any[]) {
      if (!op || typeof op !== 'object' || !op.responses) continue;
      for (const [code, description] of Object.entries(ERROR_CODES)) {
        op.responses[code] ??= {
          description,
          content: { 'application/problem+json': { schema: PROBLEM_REF } },
        };
      }
    }
  }
  toOpenApi31(doc);
  doc.openapi = '3.1.0';
  return doc;
}
