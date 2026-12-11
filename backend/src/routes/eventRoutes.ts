import { RequestHandler, Router } from 'express';
import { EventController } from '../controllers/eventController';
import { requireRole } from '../middlewares/authMiddleware';
import { validateBody } from '../middlewares/validate';
import { addSeatsSchema, createEventSchema, updateEventSchema } from '../validators/eventSchemas';

export function createEventRoutes(
  controller: EventController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/search', controller.search);
  router.get('/', controller.list);

  router.post('/', requireRole('ADMIN'), validateBody(createEventSchema), controller.create);
  router.put('/:id', requireRole('ADMIN'), validateBody(updateEventSchema), controller.update);
  router.delete('/:id', requireRole('ADMIN'), controller.remove);
  router.post(
    '/:id/add-seats',
    requireRole('ADMIN'),
    validateBody(addSeatsSchema),
    controller.addSeats
  );

  return router;
}