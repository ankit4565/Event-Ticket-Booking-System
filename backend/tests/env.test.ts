import { describe, expect, it } from 'vitest';
import { buildEnv } from '../src/config/env';

const STRONG_SECRET = 'a'.repeat(32);
const DB_URL = 'postgresql://user:pass@db.example.com:5432/app';

describe('buildEnv', () => {
  describe('in production', () => {
    it('uses the provided configuration', () => {
      const env = buildEnv({
        NODE_ENV: 'production',
        PORT: '8080',
        DATABASE_URL: DB_URL,
        JWT_SECRET: STRONG_SECRET,
        JWT_EXPIRES_IN: '12h',
      });

      expect(env).toEqual({
        port: 8080,
        nodeEnv: 'production',
        databaseUrl: DB_URL,
        jwtSecret: STRONG_SECRET,
        jwtExpiresIn: '12h',
      });
    });

    it('refuses to start without JWT_SECRET, so tokens can never be signed with a known default', () => {
      expect(() => buildEnv({ NODE_ENV: 'production', DATABASE_URL: DB_URL })).toThrow(
        /JWT_SECRET/
      );
    });

    it('rejects a JWT_SECRET shorter than 32 characters', () => {
      expect(() =>
        buildEnv({ NODE_ENV: 'production', DATABASE_URL: DB_URL, JWT_SECRET: 'too-short' })
      ).toThrow(/at least 32 characters/);
    });

    it('refuses to start without DATABASE_URL', () => {
      expect(() => buildEnv({ NODE_ENV: 'production', JWT_SECRET: STRONG_SECRET })).toThrow(
        /DATABASE_URL/
      );
    });
  });

  describe('outside production', () => {
    it('falls back to local development defaults', () => {
      const env = buildEnv({});

      expect(env.port).toBe(5001);
      expect(env.nodeEnv).toBe('development');
      expect(env.jwtExpiresIn).toBe('24h');
      expect(env.jwtSecret.length).toBeGreaterThan(0);
    });

    it('accepts a short JWT_SECRET for local and test runs', () => {
      expect(buildEnv({ NODE_ENV: 'test', JWT_SECRET: 'short' }).jwtSecret).toBe('short');
    });
  });
});
