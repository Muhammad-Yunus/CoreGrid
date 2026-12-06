import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

function cleanEnv(val: string | undefined): string {
  const trimmed = (val ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

const schemaName = cleanEnv(process.env.DB_SCHEMA) || 'coregrid';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  schemaFilter: [schemaName],
  dbCredentials: {
    host: cleanEnv(process.env.DB_HOST) || 'localhost',
    port: Number(cleanEnv(process.env.DB_PORT) || 5432),
    database: cleanEnv(process.env.DB_NAME) || 'postgres',
    user: cleanEnv(process.env.DB_USER) || 'postgres',
    password: cleanEnv(process.env.DB_PASSWORD),
    ssl: cleanEnv(process.env.DB_SSL) === 'false' ? false : 'require',
  },
});
