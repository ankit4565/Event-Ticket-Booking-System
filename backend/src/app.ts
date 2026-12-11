import express from 'express';
import cors from 'cors';
import { prisma } from './config/prisma';
import { AuthController } from './controllers/authController';
import { EventController } from './controllers/eventController';
import { createAuthenticateMiddleware } from './middlewares/authMiddleware';
import { errorHandler } from './middlewares/errorHandler';
import { PrismaEventRepository } from './repositories/prismaEventRepository';
import { PrismaUserRepository } from './repositories/prismaUserRepository';
import { createAuthRoutes } from './routes/authRoutes';
import { createEventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';
import { BcryptPasswordHasher, JwtTokenService } from './services/security';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const userRepo = new PrismaUserRepository(prisma);
  const eventRepo = new PrismaEventRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService();
  const authenticate = createAuthenticateMiddleware(tokenService);

  const authService = new AuthService(userRepo, passwordHasher, tokenService);
  const authController = new AuthController(authService);

  const eventService = new EventService(eventRepo);
  const eventController = new EventController(eventService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/events', createEventRoutes(eventController, authenticate));
  app.use(errorHandler);

  return app;
}