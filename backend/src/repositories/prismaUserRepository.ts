import { PrismaClient, Role } from '@prisma/client';
import { IUserRepository, UserRecord } from '../interfaces/auth';

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByEmail(email: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: Role;
  }): Promise<UserRecord> {
    return this.prisma.user.create({ data });
  }
}