import { describe, expect, it } from 'vitest';
import { assertTestDatabase } from './helpers/db';

/**
 * Every integration test starts by wiping all tables, so the suite must never
 * run against a development or production database by mistake.
 */
describe('assertTestDatabase', () => {
  it('accepts a database whose name ends in _test', () => {
    expect(() =>
      assertTestDatabase('postgresql://postgres:postgres@localhost:5432/event_booking_test?schema=public')
    ).not.toThrow();
  });

  it('refuses the local development database', () => {
    expect(() =>
      assertTestDatabase('postgresql://postgres:postgres@localhost:5432/event_booking_dev?schema=public')
    ).toThrow(/event_booking_dev/);
  });

  it('refuses a hosted production database', () => {
    expect(() =>
      assertTestDatabase('postgresql://owner:secret@db.example.com/neondb?sslmode=require')
    ).toThrow(/neondb/);
  });

  it('does not echo credentials from the connection string in the error', () => {
    expect(() =>
      assertTestDatabase('postgresql://owner:secret@db.example.com/neondb?sslmode=require')
    ).toThrow(expect.objectContaining({ message: expect.not.stringContaining('secret') }));
  });

  it('refuses when DATABASE_URL is missing or not a URL', () => {
    expect(() => assertTestDatabase(undefined)).toThrow(/DATABASE_URL/);
    expect(() => assertTestDatabase('not a url')).toThrow(/DATABASE_URL/);
  });
});
