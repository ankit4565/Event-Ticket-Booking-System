import express from 'express';
import cors from 'cors';
import { prisma } from './config/prisma';
import { AuthController } from './controllers/authController';
import { BookingController } from './controllers/bookingController';
import { EventController } from './controllers/eventController';
import { createAuthenticateMiddleware } from './middlewares/authMiddleware';
import { errorHandler } from './middlewares/errorHandler';
import { PrismaBookingRepository } from './repositories/prismaBookingRepository';
import { PrismaEventRepository } from './repositories/prismaEventRepository';
import { PrismaUserRepository } from './repositories/prismaUserRepository';
import { createAuthRoutes } from './routes/authRoutes';
import { createBookingRoutes, createEventBookingRoutes } from './routes/bookingRoutes';
import { createEventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { BcryptPasswordHasher, JwtTokenService } from './services/security';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const userRepo = new PrismaUserRepository(prisma);
  const eventRepo = new PrismaEventRepository(prisma);
  const bookingRepo = new PrismaBookingRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService();
  const authenticate = createAuthenticateMiddleware(tokenService);

  const authService = new AuthService(userRepo, passwordHasher, tokenService);
  const authController = new AuthController(authService);

  const eventService = new EventService(eventRepo);
  const eventController = new EventController(eventService);

  const bookingService = new BookingService(bookingRepo);
  const bookingController = new BookingController(bookingService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/events', createEventRoutes(eventController, authenticate));
  app.use('/api/events', createEventBookingRoutes(bookingController, authenticate));
  app.use('/api/bookings', createBookingRoutes(bookingController, authenticate));
  app.use(errorHandler);

  return app;
}