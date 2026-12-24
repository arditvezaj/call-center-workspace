import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';

const LOCAL_FRONTEND = /^http:\/\/(localhost|127\.0\.0\.1):300\d$/;

/** Shared by main.ts and the e2e tests so both run the same configuration. */
export function configureApp(app: INestApplication): void {
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins?.length ? allowedOrigins : LOCAL_FRONTEND,
  });
  // The default 100 KB is too small for a full lead import.
  (app as NestExpressApplication).useBodyParser('json', { limit: '2mb' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableShutdownHooks();
}
