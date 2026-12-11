import { Booking as PrismaBooking, Event as PrismaEvent, PrismaClient } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/AppError';
import { BookingWithEvent, IBookingRepository } from '../interfaces/booking';
import { toEventRecord } from './prismaEventRepository';

function toBookingWithEvent(row: PrismaBooking & { event: PrismaEvent }): BookingWithEvent {
  return {
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    tickets: row.tickets,
    totalPrice: Number(row.totalPrice),
    bookedAt: row.bookedAt,
    status: row.status,
    event: toEventRecord(row.event),
  };
}

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async bookTicketsAtomically(params: {
    userId: string;
    eventId: string;
    tickets: number;
  }): Promise<BookingWithEvent> {
    const { userId, eventId, tickets } = params;

    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      const now = new Date();
      if (event.dateTime <= now) {
        throw new BadRequestError('Cannot book tickets for a past event');
      }

      // Conditional update acquires a row lock in Postgres so concurrent requests cannot oversell.
      const decremented = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
          dateTime: { gt: now },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (decremented.count === 0) {
        throw new ConflictError('Not enough seats available for this event');
      }

      const totalPrice = Number((Number(event.ticketPrice) * tickets).toFixed(2));
      const created = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'confirmed',
        },
        include: { event: true },
      });

      return toBookingWithEvent(created);
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return rows.map(toBookingWithEvent);
  }

  async cancelBookingAtomically(params: {
    userId: string;
    bookingId: string;
  }): Promise<BookingWithEvent> {
    const { userId, bookingId } = params;

    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking is already cancelled');
      }

      if (booking.event.dateTime <= new Date()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      const updated = await tx.booking.updateMany({
        where: { id: bookingId, status: 'confirmed' },
        data: { status: 'cancelled' },
      });

      if (updated.count === 0) {
        throw new ConflictError('Booking is already cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      const refreshed = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });

      return toBookingWithEvent(refreshed);
    });
  }
}
