import { existsSync } from 'node:fs';

// Neither Nest nor the Prisma CLI loads .env on its own. Variables that are
// already set in the environment take precedence over the file.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@127.0.0.1:55432/call_center?schema=public';
