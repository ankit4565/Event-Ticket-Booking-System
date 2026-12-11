import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/bookingController';
import { validateBody } from '../middlewares/validate';
import { bookTicketsSchema } from '../validators/bookingSchemas';

export function createEventBookingRoutes(
  controller: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();
  router.use(authenticate);
  router.post('/:id/book', validateBody(bookTicketsSchema), controller.book);
  return router;
}

export function createBookingRoutes(
  controller: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();
  router.use(authenticate);
  router.get('/me', controller.myBookings);
  router.post('/:id/cancel', controller.cancel);
  return router;
}
