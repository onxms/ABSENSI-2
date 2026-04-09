import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const userCount = await prisma.user.count();
  const scheduleCount = await prisma.schedule.count();
  const attendanceCount = await prisma.attendance.count();
  const leaveCount = await prisma.leaveRequest.count();
  const logbookCount = await prisma.logbook.count();
  const visitCount = await prisma.visit.count();

  console.log('--- DATABASE AUDIT ---');
  console.log(`Users: ${userCount}`);
  console.log(`Schedules: ${scheduleCount}`);
  console.log(`Attendances: ${attendanceCount}`);
  console.log(`Leave Requests: ${leaveCount}`);
  console.log(`Logbooks: ${logbookCount}`);
  console.log(`Visits: ${visitCount}`);
  
  const userSample = await prisma.user.findMany({ take: 5 });
  console.log('--- USER NAMES ---');
  console.log(userSample.map(u => u.name).join(', '));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
