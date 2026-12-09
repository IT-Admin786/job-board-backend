import { join } from 'path';
import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';

import {
  FILE_UPLOAD_LOCAL_STATIC_PATH,
  METRICS_PATH,
} from '@/shared/constants';
import { AppModule } from './app.module';
import { DatabaseConflictExceptionFilter } from './database-conflict-exception.filter';
import { env } from './env';
import { FetchExceptionFilter } from './fetch-exception.filter';
import { HttpExceptionFilter } from './global-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(Logger));

  // Runs the onModuleDestroy/onApplicationShutdown hooks on SIGTERM/SIGINT so
  // BullMQ workers finish in-flight jobs and DB/Redis connections close
  // cleanly when the process manager (PM2, systemd, ...) restarts the app.
  app.enableShutdownHooks();

  app.useStaticAssets(join(process.cwd(), env.FILE_UPLOAD_LOCAL_PATH), {
    prefix: FILE_UPLOAD_LOCAL_STATIC_PATH,
  });

  // Populates req.cookies — read by the staff/contact JWT strategies
  app.use(cookieParser());

  const apiVersion = env.API_VERSION;

  // /metrics stays outside the prefix: it is for Prometheus, not API clients.
  app.setGlobalPrefix(`/api/${apiVersion}`, {
    exclude: [{ path: METRICS_PATH, method: RequestMethod.GET }],
  });

  app.useGlobalFilters(
    new HttpExceptionFilter(),
    new DatabaseConflictExceptionFilter(app.get(HttpAdapterHost).httpAdapter),
    new FetchExceptionFilter(app.get(HttpAdapterHost).httpAdapter),
  );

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
