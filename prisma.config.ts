import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';
import { join } from 'path';

export default defineConfig({
  schema: join('prisma'),
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
