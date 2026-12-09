import { Test } from '@nestjs/testing';
import { writeFileSync } from 'fs';
import { resolve } from 'path';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';
import { buildOpenApiDocument } from './openapi';

// Експорт специфікації не потребує справжніх секретів: підставляємо заглушку,
// щоб скрипт працював локально й у CI без змінних оточення.
process.env.JWT_SECRET ??= 'openapi-export-placeholder-not-a-secret';

/** Генерує openapi.json без підключення до БД: PrismaService підміняється заглушкою. */
async function main() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.init();
  const doc = buildOpenApiDocument(app);
  const out = resolve(__dirname, '../../../../docs/openapi.json');
  writeFileSync(out, JSON.stringify(doc, null, 2) + '\n');
  console.log(`OpenAPI ${doc.openapi} -> ${out}`);
  await app.close();
}
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
