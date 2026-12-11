import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { validateBody } from '../middlewares/validate';
import { loginSchema, registerSchema } from '../validators/authSchemas';

export function createAuthRoutes(controller: AuthController): Router {
  const router = Router();
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  return router;
}