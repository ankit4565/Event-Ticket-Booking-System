import { NextFunction, Request, Response } from 'express';
import { BadRequestError } from '../errors/AppError';
import { EventSearchFilters } from '../interfaces/event';
import { EventService } from '../services/eventService';
import { getParam } from '../utils/http';

function parseOptionalNumber(val: unknown, label: string): number | undefined {
  if (val === undefined || val === '') return undefined;
  const num = Number(val);
  if (Number.isNaN(num)) {
    throw new BadRequestError(`Invalid numeric query parameter: ${label}`);
  }
  return num;
}

function parseOptionalDate(val: unknown, label: string, endOfDay = false): Date | undefined {
  if (typeof val !== 'string' || val.trim() === '') return undefined;
  const raw = endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())
    ? `${val.trim()}T23:59:59.999Z`
    : val.trim();
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError(`Invalid date query parameter: ${label}`);
  }
  return date;
}

export class EventController {
  constructor(private readonly eventService: EventService) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
      const events = await this.eventService.listUpcoming(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters: EventSearchFilters = {
        name: typeof req.query.name === 'string' ? req.query.name.trim() || undefined : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue.trim() || undefined : undefined,
        category:
          typeof req.query.category === 'string'
            ? req.query.category.trim() || undefined
            : undefined,
        startDate: parseOptionalDate(req.query.startDate, 'startDate'),
        endDate: parseOptionalDate(req.query.endDate, 'endDate', true),
        minPrice: parseOptionalNumber(req.query.minPrice, 'minPrice'),
        maxPrice: parseOptionalNumber(req.query.maxPrice, 'maxPrice'),
        includePast: req.query.includePast === 'true' && req.user?.role === 'ADMIN',
      };

      const events = await this.eventService.searchEvents(filters);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.updateEvent(getParam(req.params.id), req.body);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.eventService.deleteEvent(getParam(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.addSeats(getParam(req.params.id), req.body.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };
}