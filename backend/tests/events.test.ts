import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import { createAuthenticatedUser } from './helpers/auth';
import { resetDatabase } from './helpers/db';

const app = createApp();

const futureDate = (daysFromNow: number) =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Events API (/api/events)', () => {
  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    const regular = await createAuthenticatedUser('USER', 'user@example.com');
    const admin = await createAuthenticatedUser('ADMIN', 'admin@example.com');
    userToken = regular.token;
    adminToken = admin.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated access to GET /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects a forged or malformed bearer token with 401', async () => {
      const forged = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer not-a-real-jwt');
      expect(forged.status).toBe(401);
      expect(forged.body.error.message).toBe('Invalid or expired token');

      const wrongScheme = await request(app)
        .get('/api/events')
        .set('Authorization', `Token ${userToken}`);
      expect(wrongScheme.status).toBe(401);
    });

    it('rejects regular USER creating an event with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Rock Night',
          venue: 'Main Arena',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 49.99,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events (Admin only)', () => {
    it('creates a new event and returns 201', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'TypeScript Summit',
          venue: 'Tech Center',
          category: 'conference',
          dateTime: futureDate(10),
          ticketPrice: 120,
          seatsAvailable: 250,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Tech Center',
        category: 'conference',
        ticketPrice: 120,
        seatsAvailable: 250,
      });
      expect(res.body.event.id).toBeTruthy();
    });

    it('rejects duplicate eventCode with 409', async () => {
      const payload = {
        eventCode: 'DUP-101',
        name: 'First Event',
        venue: 'Hall A',
        category: 'concert',
        dateTime: futureDate(7),
        ticketPrice: 50,
        seatsAvailable: 100,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(res.status).toBe(409);
      expect(res.body.error?.message).toBeTruthy();
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-01',
            name: 'Past Gala',
            venue: 'Old Hall',
            category: 'theatre',
            dateTime: new Date(pastDate(2)),
            ticketPrice: 30,
            seatsAvailable: 50,
          },
          {
            eventCode: 'CONC-01',
            name: 'Indie Rock Live',
            venue: 'Madison Square',
            category: 'concert',
            dateTime: new Date(futureDate(3)),
            ticketPrice: 75,
            seatsAvailable: 120,
          },
          {
            eventCode: 'SPRT-01',
            name: 'City Finals',
            venue: 'National Stadium',
            category: 'sports',
            dateTime: new Date(futureDate(15)),
            ticketPrice: 150,
            seatsAvailable: 500,
          },
          {
            eventCode: 'CONF-01',
            name: 'Cloud Conf',
            venue: 'Convention Center',
            category: 'conference',
            dateTime: new Date(futureDate(30)),
            ticketPrice: 250,
            seatsAvailable: 80,
          },
        ],
      });
    });

    it('lists only upcoming events ordered by dateTime ascending', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CONC-01',
        'SPRT-01',
        'CONF-01',
      ]);
    });

    it('searches upcoming events by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('CONC-01');

      const byVenueAndCategory = await request(app)
        .get('/api/events/search?venue=stadium&category=sports')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndCategory.status).toBe(200);
      expect(byVenueAndCategory.body.events).toHaveLength(1);
      expect(byVenueAndCategory.body.events[0].eventCode).toBe('SPRT-01');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('SPRT-01');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${futureDate(10)}&endDate=${futureDate(20)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('SPRT-01');
    });

    it('rejects inverted ranges and malformed filter values with a clear 400', async () => {
      const cases = [
        { query: 'minPrice=200&maxPrice=100', message: 'minPrice cannot be greater than maxPrice' },
        {
          query: `startDate=${futureDate(20)}&endDate=${futureDate(10)}`,
          message: 'startDate cannot be after endDate',
        },
        { query: 'minPrice=cheap', message: 'Invalid numeric query parameter: minPrice' },
        { query: 'startDate=someday', message: 'Invalid date query parameter: startDate' },
      ];

      for (const { query, message } of cases) {
        const res = await request(app)
          .get(`/api/events/search?${query}`)
          .set('Authorization', `Bearer ${userToken}`);
        expect(res.status, query).toBe(400);
        expect(res.body.error.message, query).toBe(message);
      }
    });

    it('includes past events only when an admin asks for them', async () => {
      const asAdmin = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(asAdmin.status).toBe(200);
      expect(asAdmin.body.events.map((e: { eventCode: string }) => e.eventCode)).toContain('PAST-01');

      const asUser = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${userToken}`);
      expect(asUser.status).toBe(200);
      expect(asUser.body.events.map((e: { eventCode: string }) => e.eventCode)).not.toContain(
        'PAST-01'
      );
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id & POST /api/events/:id/add-seats', () => {
    it('allows admin to update event and rejects colliding eventCode', async () => {
      const e1 = await prisma.event.create({
        data: {
          eventCode: 'EVT-1',
          name: 'Event One',
          venue: 'Venue 1',
          category: 'concert',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 40,
          seatsAvailable: 50,
        },
      });
      await prisma.event.create({
        data: {
          eventCode: 'EVT-2',
          name: 'Event Two',
          venue: 'Venue 2',
          category: 'theatre',
          dateTime: new Date(futureDate(6)),
          ticketPrice: 60,
          seatsAvailable: 40,
        },
      });

      const okRes = await request(app)
        .put(`/api/events/${e1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event One Updated', eventCode: 'EVT-1', ticketPrice: 45 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.name).toBe('Event One Updated');
      expect(okRes.body.event.ticketPrice).toBe(45);

      const conflictRes = await request(app)
        .put(`/api/events/${e1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-2' });
      expect(conflictRes.status).toBe(409);
    });

    it('allows admin to delete an event and rejects regular user', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'To Delete',
          venue: 'Hall',
          category: 'theatre',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 25,
          seatsAvailable: 30,
        },
      });

      const forbidden = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbidden.status).toBe(403);

      const deleted = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);
    });

    it('allows admin to add valid whole-number seats and rejects invalid counts', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEAT-1',
          name: 'Seat Test',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 55,
          seatsAvailable: 20,
        },
      });

      const badRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badRes.status).toBe(400);

      const userRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(userRes.status).toBe(403);

      const okRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.seatsAvailable).toBe(70);
    });

    it('returns 404 when updating, deleting, or adding seats to an unknown event', async () => {
      const unknownId = '00000000-0000-0000-0000-000000000000';
      const auth = { Authorization: `Bearer ${adminToken}` };

      const update = await request(app).put(`/api/events/${unknownId}`).set(auth).send({ name: 'X' });
      const remove = await request(app).delete(`/api/events/${unknownId}`).set(auth);
      const addSeats = await request(app)
        .post(`/api/events/${unknownId}/add-seats`)
        .set(auth)
        .send({ seats: 5 });

      for (const res of [update, remove, addSeats]) {
        expect(res.status).toBe(404);
        expect(res.body.error.message).toBe('Event not found');
      }
    });
  });
});