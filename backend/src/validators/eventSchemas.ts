import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.string().trim().toLowerCase().min(1, 'Category is required').max(50),
  dateTime: z.coerce.date({ invalid_type_error: 'Valid dateTime is required' }),
  ticketPrice: z.coerce.number().min(0, 'Ticket price must be 0 or greater'),
  seatsAvailable: z.coerce
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
});

export const updateEventSchema = createEventSchema.partial();

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;