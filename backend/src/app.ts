import express from 'express';
import cors from 'cors';
import { prisma } from './config/prisma';
import { AuthController } from './controllers/authController';
import { errorHandler } from './middlewares/errorHandler';
import { PrismaUserRepository } from './repositories/prismaUserRepository';
import { createAuthRoutes } from './routes/authRoutes';
import { AuthService } from './services/authService';
import { BcryptPasswordHasher, JwtTokenService } from './services/security';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const userRepo = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService();

  const authService = new AuthService(userRepo, passwordHasher, tokenService);
  const authController = new AuthController(authService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use(errorHandler);

  return app;
}