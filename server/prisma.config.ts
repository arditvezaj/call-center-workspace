import { defineConfig } from 'prisma/config';
import { databaseUrl } from './prisma/database-url';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: databaseUrl,
  },
});
