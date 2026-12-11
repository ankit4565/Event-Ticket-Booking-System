import { BadRequestError } from '../errors/AppError';
import { BookingWithEvent, IBookingRepository } from '../interfaces/booking';

export class BookingService {
  constructor(private readonly bookingRepo: IBookingRepository) {}

  bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Tickets must be a whole number of at least 1');
    }
    return this.bookingRepo.bookTicketsAtomically({ userId, eventId, tickets });
  }

  getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepo.findByUserId(userId);
  }

  cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return this.bookingRepo.cancelBookingAtomically({ userId, bookingId });
  }
}
