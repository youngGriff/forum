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

const parseBoolean = (key: string, value: string | undefined, fallback: boolean): boolean => {
  const raw = (value ?? '').trim().toLowerCase();
  if (!raw) {
    return fallback;
  }

  if (raw === 'true') {
    return true;
  }

  if (raw === 'false') {
    return false;
  }

  throw new Error(`${key} must be either "true" or "false"`);
};

const parseStorageProvider = (value: string | undefined): 'minio' | 's3' => {
  const provider = (value ?? 'minio').trim().toLowerCase();

  if (provider === 'minio' || provider === 's3') {
    return provider;
  }

  throw new Error('FILE_STORAGE_PROVIDER must be either "minio" or "s3"');
};

const parseLogLevel = (
  value: string | undefined,
): 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' => {
  const level = (value ?? 'info').trim().toLowerCase();
  const allowed = new Set(['fatal', 'error', 'warn', 'info', 'debug', 'trace']);

  if (!allowed.has(level)) {
    throw new Error('LOG_LEVEL must be one of: fatal, error, warn, info, debug, trace');
  }

  return level as 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';
};

const normalizeSingleUrl = (key: string, raw: string): string => {
  const trimmed = raw.trim();
  if (trimmed.includes(',')) {
    throw new Error(`${key} must contain a single URL`);
  }
  return trimmed.replace(/\/$/, '');
};

const normalizeOptionalUrl = (key: string, raw: string | undefined): string | undefined => {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return undefined;
  }

  return normalizeSingleUrl(key, trimmed);
};

const nodeEnv = (process.env.NODE_ENV ?? 'development').trim();
const isProduction = nodeEnv === 'production';
const fileStorageProvider = parseStorageProvider(process.env.FILE_STORAGE_PROVIDER);
const storageBucket = requireEnv(
  'STORAGE_BUCKET',
  process.env.STORAGE_BUCKET ??
    process.env.S3_BUCKET ??
    process.env.MINIO_BUCKET ??
    'forum-uploads',
);
const storageRegion = (process.env.STORAGE_REGION ?? process.env.S3_REGION ?? 'us-east-1').trim();

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT ?? 3000),
  logLevel: parseLogLevel(process.env.LOG_LEVEL),
  dbLogQueries: parseBoolean('DB_LOG_QUERIES', process.env.DB_LOG_QUERIES, false),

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
  rateLimit: {
    authWindowMs: parsePositiveInt(
      'RATE_LIMIT_AUTH_WINDOW_MS',
      process.env.RATE_LIMIT_AUTH_WINDOW_MS,
      60_000,
    ),
    authMax: parsePositiveInt('RATE_LIMIT_AUTH_MAX', process.env.RATE_LIMIT_AUTH_MAX, 10),
    writeWindowMs: parsePositiveInt(
      'RATE_LIMIT_WRITE_WINDOW_MS',
      process.env.RATE_LIMIT_WRITE_WINDOW_MS,
      60_000,
    ),
    writeMax: parsePositiveInt('RATE_LIMIT_WRITE_MAX', process.env.RATE_LIMIT_WRITE_MAX, 20),
    reportWindowMs: parsePositiveInt(
      'RATE_LIMIT_REPORT_WINDOW_MS',
      process.env.RATE_LIMIT_REPORT_WINDOW_MS,
      300_000,
    ),
    reportMax: parsePositiveInt('RATE_LIMIT_REPORT_MAX', process.env.RATE_LIMIT_REPORT_MAX, 5),
    reactionWindowMs: parsePositiveInt(
      'RATE_LIMIT_REACTION_WINDOW_MS',
      process.env.RATE_LIMIT_REACTION_WINDOW_MS,
      60_000,
    ),
    reactionMax: parsePositiveInt(
      'RATE_LIMIT_REACTION_MAX',
      process.env.RATE_LIMIT_REACTION_MAX,
      40,
    ),
    uploadWindowMs: parsePositiveInt(
      'RATE_LIMIT_UPLOAD_WINDOW_MS',
      process.env.RATE_LIMIT_UPLOAD_WINDOW_MS,
      600_000,
    ),
    uploadMax: parsePositiveInt('RATE_LIMIT_UPLOAD_MAX', process.env.RATE_LIMIT_UPLOAD_MAX, 10),
  },
  storage:
    fileStorageProvider === 'minio'
      ? {
          provider: 'minio' as const,
          bucket: storageBucket,
          region: storageRegion,
          endpoint: normalizeSingleUrl(
            'MINIO_ENDPOINT',
            process.env.MINIO_ENDPOINT ?? process.env.S3_ENDPOINT ?? 'http://localhost:9000',
          ),
          publicBaseUrl: normalizeSingleUrl(
            'MINIO_PUBLIC_BASE_URL',
            process.env.MINIO_PUBLIC_BASE_URL ??
              process.env.S3_PUBLIC_BASE_URL ??
              'http://localhost:9000',
          ),
          accessKeyId: requireEnv(
            'MINIO_ROOT_USER',
            process.env.MINIO_ROOT_USER ?? process.env.S3_ACCESS_KEY ?? 'forumminio',
          ),
          secretAccessKey: requireEnv(
            'MINIO_ROOT_PASSWORD',
            process.env.MINIO_ROOT_PASSWORD ?? process.env.S3_SECRET_KEY ?? 'forumminiosecret',
          ),
          forcePathStyle: true,
          ensureBucketOnBoot: true,
        }
      : {
          provider: 's3' as const,
          bucket: storageBucket,
          region: storageRegion,
          endpoint: normalizeOptionalUrl('S3_ENDPOINT', process.env.S3_ENDPOINT),
          publicBaseUrl: normalizeSingleUrl(
            'S3_PUBLIC_BASE_URL',
            process.env.S3_PUBLIC_BASE_URL ?? `https://s3.${storageRegion}.amazonaws.com`,
          ),
          accessKeyId: requireEnv('S3_ACCESS_KEY', process.env.S3_ACCESS_KEY),
          secretAccessKey: requireEnv('S3_SECRET_KEY', process.env.S3_SECRET_KEY),
          forcePathStyle: parseBoolean(
            'S3_FORCE_PATH_STYLE',
            process.env.S3_FORCE_PATH_STYLE,
            false,
          ),
          ensureBucketOnBoot: false,
        },
  redisHost: process.env.REDIS_HOST ?? 'localhost',
  redisPort: Number(process.env.REDIS_PORT ?? 6379),
} as const;

export const getCsrfHmacKey = () => {
  return env.csrfHmacKey || env.cookieSecret;
};
