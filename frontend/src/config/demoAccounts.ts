import { Role } from '../types';

export interface DemoAccount {
  label: string;
  role: Role;
  email: string;
  password: string;
  description: string;
}

/**
 * Accounts created by backend/prisma/seed.ts. Keep the two in sync: these are
 * shown on the login page so reviewers can try both roles without registering.
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    label: 'Demo User',
    role: 'USER',
    email: 'user@stagepass.dev',
    password: 'User123!',
    description: 'Browse, book and cancel tickets',
  },
  {
    label: 'Demo Admin',
    role: 'ADMIN',
    email: 'admin@stagepass.dev',
    password: 'Admin123!',
    description: 'Also create, edit and delete events',
  },
];
