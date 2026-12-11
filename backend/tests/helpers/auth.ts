import { Role } from '@prisma/client';
import { prisma } from '../../src/config/prisma';
import { BcryptPasswordHasher, JwtTokenService } from '../../src/services/security';

const hasher = new BcryptPasswordHasher(4);
const tokenService = new JwtTokenService();

export async function createAuthenticatedUser(
  role: Role = 'USER',
  email = `${role.toLowerCase()}-${Date.now()}@example.com`
) {
  const passwordHash = await hasher.hash('password123');
  const user = await prisma.user.create({
    data: {
      name: role === 'ADMIN' ? 'Admin User' : 'Regular User',
      email,
      passwordHash,
      role,
    },
  });

  const token = tokenService.sign({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return { user, token };
}