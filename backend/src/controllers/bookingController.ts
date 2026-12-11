import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { BookingService } from '../services/bookingService';
import { getParam } from '../utils/http';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const eventId = getParam(req.params.id);
      const booking = await this.bookingService.bookTickets(
        req.user.sub,
        eventId,
        req.body.tickets
      );
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  myBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const bookings = await this.bookingService.getMyBookings(req.user.sub);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const bookingId = getParam(req.params.id);
      const booking = await this.bookingService.cancelBooking(req.user.sub, bookingId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
