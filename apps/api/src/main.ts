import { NestFactory } from "@nestjs/core";
import { SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { configureApp } from "./app.setup";
import { buildOpenApiDocument } from "./openapi/openapi";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const document = buildOpenApiDocument(app);
  SwaggerModule.setup("api/docs", app, document);

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();