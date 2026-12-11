import { Event as PrismaEvent, Prisma, PrismaClient } from '@prisma/client';
import {
  CreateEventData,
  EventRecord,
  EventSearchFilters,
  IEventRepository,
  UpdateEventData,
} from '../interfaces/event';

export function toEventRecord(row: PrismaEvent): EventRecord {
  return {
    id: row.id,
    eventCode: row.eventCode,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.dateTime,
    ticketPrice: Number(row.ticketPrice),
    seatsAvailable: row.seatsAvailable,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row ? toEventRecord(row) : null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { eventCode } });
    return row ? toEventRecord(row) : null;
  }

  async findUpcoming(includePast = false): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({
      where: includePast ? undefined : { dateTime: { gt: new Date() } },
      orderBy: { dateTime: 'asc' },
    });
    return rows.map(toEventRecord);
  }

  async search(filters: EventSearchFilters): Promise<EventRecord[]> {
    const now = new Date();
    const dateFilter: Prisma.DateTimeFilter = filters.includePast ? {} : { gt: now };

    if (filters.startDate) {
      dateFilter.gte = filters.startDate > now || filters.includePast ? filters.startDate : now;
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (filters.minPrice !== undefined) priceFilter.gte = filters.minPrice;
    if (filters.maxPrice !== undefined) priceFilter.lte = filters.maxPrice;

    const where: Prisma.EventWhereInput = {
      dateTime: dateFilter,
      ...(filters.name && { name: { contains: filters.name, mode: 'insensitive' } }),
      ...(filters.venue && { venue: { contains: filters.venue, mode: 'insensitive' } }),
      ...(filters.category && { category: { equals: filters.category, mode: 'insensitive' } }),
      ...(Object.keys(priceFilter).length > 0 && { ticketPrice: priceFilter }),
    };

    const rows = await this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
    return rows.map(toEventRecord);
  }

  async create(data: CreateEventData): Promise<EventRecord> {
    const row = await this.prisma.event.create({ data });
    return toEventRecord(row);
  }

  async update(id: string, data: UpdateEventData): Promise<EventRecord> {
    const row = await this.prisma.event.update({ where: { id }, data });
    return toEventRecord(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const row = await this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
    return toEventRecord(row);
  }
}