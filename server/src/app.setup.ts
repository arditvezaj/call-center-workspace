import { INestApplication, ValidationPipe } from '@nestjs/common';

const LOCAL_FRONTEND = /^http:\/\/(localhost|127\.0\.0\.1):300\d$/;

/** Shared by main.ts and the e2e tests so both run the same configuration. */
export function configureApp(app: INestApplication): void {
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins?.length ? allowedOrigins : LOCAL_FRONTEND,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableShutdownHooks();
}
