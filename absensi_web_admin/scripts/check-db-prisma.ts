import { PrismaClient } from '@prisma/client';

// We specify the URL explicitly to point to the other DB
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'file:../prisma/dev.db',
    },
  },
});

async function main() {
  const userCount = await prisma.user.count();
  const scheduleCount = await prisma.schedule.count();
  const allSchedules = await prisma.schedule.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' }
  });

  console.log('--- DATABASE STATS (PRISMA/DEV.DB) ---');
  console.log(`Users: ${userCount}`);
  console.log(`Schedules: ${scheduleCount}`);
  console.log('--- LATEST 10 SCHEDULES ---');
  console.log(JSON.stringify(allSchedules, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
