import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';
import {
  CreateEventData,
  EventRecord,
  EventSearchFilters,
  IEventRepository,
  UpdateEventData,
} from '../interfaces/event';

export class EventService {
  constructor(private readonly eventRepo: IEventRepository) {}

  async createEvent(data: CreateEventData): Promise<EventRecord> {
    const existing = await this.eventRepo.findByEventCode(data.eventCode);
    if (existing) {
      throw new ConflictError(`Event code "${data.eventCode}" already exists`);
    }
    return this.eventRepo.create(data);
  }

  listUpcoming(includePast = false): Promise<EventRecord[]> {
    return this.eventRepo.findUpcoming(includePast);
  }

  searchEvents(filters: EventSearchFilters): Promise<EventRecord[]> {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot be greater than maxPrice');
    }
    if (
      filters.startDate !== undefined &&
      filters.endDate !== undefined &&
      filters.startDate > filters.endDate
    ) {
      throw new BadRequestError('startDate cannot be after endDate');
    }
    return this.eventRepo.search(filters);
  }

  async updateEvent(id: string, data: UpdateEventData): Promise<EventRecord> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (data.eventCode && data.eventCode !== existing.eventCode) {
      const codeOwner = await this.eventRepo.findByEventCode(data.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`Event code "${data.eventCode}" already exists`);
      }
    }

    return this.eventRepo.update(id, data);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }
    await this.eventRepo.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }
    return this.eventRepo.addSeats(id, seats);
  }
}