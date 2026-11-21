import { join } from 'path';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { Response } from 'express';
import { Logger } from 'nestjs-pino';

import { FILE_UPLOAD_LOCAL_STATIC_PATH } from '@/shared/constants';
import { AppModule } from './app.module';
import { env } from './env';
import { HttpExceptionFilter } from './global-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(Logger));

  app.useStaticAssets(join(process.cwd(), env.FILE_UPLOAD_LOCAL_PATH), {
    prefix: FILE_UPLOAD_LOCAL_STATIC_PATH,
    // Uploaded files are user content: stop browsers guessing a type (e.g.
    // rendering a file as HTML) instead of using the served Content-Type.
    setHeaders: (response: Response) =>
      response.setHeader('X-Content-Type-Options', 'nosniff'),
  });

  // Populates req.cookies — read by the staff/contact JWT strategies
  app.use(cookieParser());

  const apiVersion = env.API_VERSION;

  app.setGlobalPrefix(`/api/${apiVersion}`);

  app.useGlobalFilters(new HttpExceptionFilter());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strips unknow properties
      forbidNonWhitelisted: true, // throws if unknown properties are sent
      transform: true, // auto-transforms payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.enableCors({
    origin: env.ALLOWED_ORIGINS,
    credentials: true,
    // Lets the browser read the file name of an Excel download.
    exposedHeaders: ['Content-Disposition'],
  });

  // Swagger config
  const config = new DocumentBuilder()
    .setTitle('API Documentation')
    .setDescription('API documentation for the application')
    .setVersion('1.0')
    .addBearerAuth() // for JWT auth
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      filter: true,
    },
  });

  await app.listen(env.PORT ?? 3000);
}
void bootstrap();
