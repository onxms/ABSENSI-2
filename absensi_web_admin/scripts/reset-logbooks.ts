import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Resetting logbook data...');
  
  const deleted = await prisma.logbook.deleteMany({});
  
  console.log(`Successfully deleted ${deleted.count} logbook entries.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
