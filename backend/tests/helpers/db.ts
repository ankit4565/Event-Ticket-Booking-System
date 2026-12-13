import { prisma } from '../../src/config/prisma';

/** Integration tests only ever run against a database whose name ends in this suffix. */
const TEST_DATABASE_SUFFIX = '_test';

/**
 * Throws unless the connection string points at a dedicated test database.
 *
 * resetDatabase() deletes every row, so this guards against a misconfigured
 * environment (e.g. a DATABASE_URL for the live database) wiping real data.
 * Only the database name is reported, never the credentials.
 */
export function assertTestDatabase(databaseUrl: string | undefined): void {
  let databaseName: string;
  try {
    databaseName = new URL(databaseUrl ?? '').pathname.replace(/^\//, '');
  } catch {
    throw new Error('Refusing to reset the database: DATABASE_URL is missing or invalid.');
  }

  if (!databaseName.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `Refusing to reset database "${databaseName}": tests only run against a database ` +
        `whose name ends in "${TEST_DATABASE_SUFFIX}". Check DATABASE_URL in backend/.env.test.`
    );
  }
}

export async function resetDatabase(): Promise<void> {
  assertTestDatabase(process.env.DATABASE_URL);
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
