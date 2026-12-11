import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const daysFromNow = (days: number, hour = 19): Date => {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
};

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin123!', 10);
  const userPasswordHash = await bcrypt.hash('User123!', 10);

  await prisma.user.upsert({
    where: { email: 'admin@stagepass.dev' },
    update: {},
    create: {
      name: 'StagePass Admin',
      email: 'admin@stagepass.dev',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@stagepass.dev' },
    update: {},
    create: {
      name: 'Demo Attendee',
      email: 'user@stagepass.dev',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CONC-2026-01',
      name: 'Midnight Synthwave Live',
      venue: 'Starlight Amphitheatre',
      category: 'concert',
      dateTime: daysFromNow(7, 20),
      ticketPrice: 75.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Full-Stack & AI Engineering Summit',
      venue: 'Metro Convention Hall',
      category: 'conference',
      dateTime: daysFromNow(14, 9),
      ticketPrice: 199.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPRT-2026-03',
      name: 'Champions League City Derby',
      venue: 'National Arena',
      category: 'sports',
      dateTime: daysFromNow(21, 18),
      ticketPrice: 140.0,
      seatsAvailable: 0,
    },
    {
      eventCode: 'THTR-2026-04',
      name: 'The Glass Orchestra',
      venue: 'Royal Playhouse',
      category: 'theatre',
      dateTime: daysFromNow(28, 19),
      ticketPrice: 95.0,
      seatsAvailable: 8,
    },
    {
      eventCode: 'CONC-2026-05',
      name: 'Acoustic Sessions Under Stars',
      venue: 'Harbor Pavilion',
      category: 'concert',
      dateTime: daysFromNow(35, 20),
      ticketPrice: 55.0,
      seatsAvailable: 200,
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'Cloud Native Architecture Day',
      venue: 'Innovation Hub',
      category: 'conference',
      dateTime: daysFromNow(42, 10),
      ticketPrice: 150.0,
      seatsAvailable: 60,
    },
  ];

  for (const evt of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: {},
      create: evt,
    });
  }

  console.log('Seeded admin, demo user, and sample upcoming events.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
