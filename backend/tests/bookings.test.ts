import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import { createAuthenticatedUser } from './helpers/auth';
import { resetDatabase } from './helpers/db';

const app = createApp();

const futureDate = (daysFromNow: number) =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);

const pastDate = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

describe('Bookings API (/api/events/:id/book & /api/bookings)', () => {
  let userToken: string;
  let userId: string;
  let otherUserToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

  beforeEach(async () => {
    await resetDatabase();
    const u1 = await createAuthenticatedUser('USER', 'alice@example.com');
    const u2 = await createAuthenticatedUser('USER', 'bob@example.com');
    userToken = u1.token;
    userId = u1.user.id;
    otherUserToken = u2.token;

    const upcoming = await prisma.event.create({
      data: {
        eventCode: 'BOOK-01',
        name: 'Jazz Evening',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 50,
        seatsAvailable: 5,
      },
    });
    upcomingEventId = upcoming.id;

    const past = await prisma.event.create({
      data: {
        eventCode: 'PAST-BOOK',
        name: 'Yesterday Show',
        venue: 'Old Theatre',
        category: 'theatre',
        dateTime: pastDate(1),
        ticketPrice: 40,
        seatsAvailable: 10,
      },
    });
    pastEventId = past.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Authentication', () => {
    it('rejects unauthenticated booking and listing requests with 401', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .send({ tickets: 1 });
      expect(bookRes.status).toBe(401);

      const listRes = await request(app).get('/api/bookings/me');
      expect(listRes.status).toBe(401);
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, and decrements seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        userId,
        eventId: upcomingEventId,
        tickets: 2,
        totalPrice: 100,
        status: 'confirmed',
      });
      expect(res.body.booking.bookedAt).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(updatedEvent?.seatsAvailable).toBe(3);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seats', async () => {
      for (const badTickets of [0, -1, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(5);
    });

    it('rejects booking more tickets than seatsAvailable without changing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 6 });

      expect(res.status).toBe(409);

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(5);
    });

    it('rejects booking a past event', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);

      const event = await prisma.event.findUnique({ where: { id: pastEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const res = await request(app)
        .post('/api/events/00000000-0000-0000-0000-000000000000/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(2);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        userId,
        tickets: 2,
        totalPrice: 100,
        status: 'confirmed',
        event: {
          eventCode: 'BOOK-01',
          name: 'Jazz Evening',
        },
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seatsAvailable, and blocks double-cancel', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(5);

      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(doubleCancel.status).toBe(409);
    });

    it('forbids cancelling another user booking with 403', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      const bookingId = bookRes.body.booking.id;

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(res.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has started', async () => {
      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: pastEventId,
          tickets: 2,
          totalPrice: 80,
          status: 'confirmed',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });

    it('returns 404 when cancelling a non-existent booking', async () => {
      const res = await request(app)
        .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(404);
    });
  });
});
