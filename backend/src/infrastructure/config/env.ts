import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: '../.env' });

const requireEnv = (key: string, value: string | undefined): string => {
  if (!value || value.trim() === '') {
    throw new Error(`${key} is required`);
  }
  return value.trim();
};

const parsePositiveInt = (key: string, value: string | undefined, fallback: number): number => {
  const raw = (value ?? '').trim();
  if (!raw) {
    return fallback;
  }

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${key} must be a positive integer`);
  }

  return parsed;
};

const normalizeSingleUrl = (key: string, raw: string): string => {
  const trimmed = raw.trim();
  if (trimmed.includes(',')) {
    throw new Error(`${key} must contain a single URL`);
  }
  return trimmed.replace(/\/$/, '');
};

const nodeEnv = (process.env.NODE_ENV ?? 'development').trim();
const isProduction = nodeEnv === 'production';

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT ?? 3000),

  databaseUrl: requireEnv('DATABASE_URL', process.env.DATABASE_URL),
  frontendUrl: normalizeSingleUrl(
    'FRONTEND_URL',
    requireEnv('FRONTEND_URL', process.env.FRONTEND_URL),
  ),

  cookieSecret: requireEnv('COOKIE_SECRET', process.env.COOKIE_SECRET),
  csrfHmacKey: (process.env.CSRF_HMAC_KEY ?? '').trim(),

  jwtAccessSecret: requireEnv('JWT_ACCESS_SECRET', process.env.JWT_ACCESS_SECRET),
  accessTokenTtlMinutes: parsePositiveInt(
    'ACCESS_TOKEN_TTL_MINUTES',
    process.env.ACCESS_TOKEN_TTL_MINUTES,
    15,
  ),
  refreshTokenTtlDays: parsePositiveInt(
    'REFRESH_TOKEN_TTL_DAYS',
    process.env.REFRESH_TOKEN_TTL_DAYS,
    7,
  ),
} as const;

export const getCsrfHmacKey = () => {
  return env.csrfHmacKey || env.cookieSecret;
};
