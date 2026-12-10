import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().optional().default(''),
  JWT_SECRET: z
    .string()
    .min(16)
    .default('dev-only-incux-careerforge-secret-change-in-prod-2026'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECRET: z
    .string()
    .min(16)
    .default('dev-only-incux-cookie-secret-change-in-prod-2026'),
  COOKIE_SAME_SITE: z.enum(['lax', 'none']).optional(),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
  JUDGE0_API_URL: z.string().optional().default(''),
  JUDGE0_API_KEY: z.string().optional().default(''),
  SEED_ADMIN_EMAIL: z.string().email().default('admin@incux.ai'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('AdminForge!2026'),
  SEED_ADMIN_NAME: z.string().default('IncuX Placement Admin'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';

if (
  isProduction &&
  (env.JWT_SECRET.startsWith('dev-only') ||
    env.COOKIE_SECRET.startsWith('dev-only') ||
    env.SEED_ADMIN_PASSWORD === 'AdminForge!2026' ||
    env.SEED_ADMIN_PASSWORD === 'REPLACE_WITH_STRONG_ADMIN_PASSWORD')
) {
  console.error('Fatal security error: default dev/demo secrets must not be used in production.');
  process.exit(1);
}

export const hasGeminiKey =
  env.NODE_ENV !== 'test' && Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);
export const hasJudge0Config = Boolean(env.JUDGE0_API_URL && env.JUDGE0_API_URL.trim().length > 8);
