import { BookingStatus } from '@prisma/client';
import { EventRecord } from './event';

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingRecord {
  event: EventRecord;
}

export interface IBookingRepository {
  bookTicketsAtomically(params: {
    userId: string;
    eventId: string;
    tickets: number;
  }): Promise<BookingWithEvent>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  cancelBookingAtomically(params: {
    userId: string;
    bookingId: string;
  }): Promise<BookingWithEvent>;
}
