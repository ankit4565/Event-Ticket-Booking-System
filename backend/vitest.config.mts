import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { defineConfig } from 'vitest/config';

/**
 * Test settings from .env.test, applied before any test module is imported.
 *
 * Prisma Client loads backend/.env as soon as it is imported, and dotenv never
 * overrides a variable that is already set. Loading .env.test here first keeps
 * the suite on the test database even when .env points at a real one.
 * Variables already exported by the shell or CI still take precedence.
 */
const fileEnv = parse(readFileSync(new URL('.env.test', import.meta.url)));
const testEnv = Object.fromEntries(
  Object.entries(fileEnv).map(([key, value]) => [key, process.env[key] ?? value])
);

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    env: testEnv,
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts', 'src/config/**'],
    },
  },
});
