import dotenv from 'dotenv';
import path from 'path';

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile), quiet: true });

export interface AppEnv {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
}

const MIN_PRODUCTION_SECRET_LENGTH = 32;

/** Only ever used outside production; buildEnv refuses to run production without a real secret. */
const LOCAL_DEV_JWT_SECRET = 'local-development-only-secret';

/**
 * Builds the app configuration from environment variables.
 *
 * Production fails fast on missing or weak settings rather than silently
 * falling back to defaults: a default JWT secret lives in this public
 * repository, so anyone could use it to forge an admin token.
 */
export function buildEnv(source: NodeJS.ProcessEnv): AppEnv {
  const nodeEnv = source.NODE_ENV ?? 'development';

  if (nodeEnv === 'production') {
    if (!source.JWT_SECRET) {
      throw new Error('JWT_SECRET must be set in production');
    }
    if (source.JWT_SECRET.length < MIN_PRODUCTION_SECRET_LENGTH) {
      throw new Error(
        `JWT_SECRET must be at least ${MIN_PRODUCTION_SECRET_LENGTH} characters in production`
      );
    }
    if (!source.DATABASE_URL) {
      throw new Error('DATABASE_URL must be set in production');
    }
  }

  return {
    port: Number(source.PORT ?? 5001),
    nodeEnv,
    databaseUrl: source.DATABASE_URL ?? '',
    jwtSecret: source.JWT_SECRET ?? LOCAL_DEV_JWT_SECRET,
    jwtExpiresIn: source.JWT_EXPIRES_IN ?? '24h',
  };
}

export const env = buildEnv(process.env);
