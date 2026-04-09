import { prisma } from '@/lib/prisma';
import { Header } from '@/components/Header';
import LogbookCalendarWrapper from '@/components/LogbookCalendarWrapper';

export default async function LogbookPage() {
  // Fetch initial data: All employees for filter and all logbooks for the current view
  const employees = await prisma.user.findMany({
    where: { role: 'STAFF' },
    select: { id: true, name: true, avatar: true, jobRole: true }
  });

  const logbooks = await prisma.logbook.findMany({
    include: { user: true },
    orderBy: { date: 'desc' }
  });

  const schedules = await prisma.schedule.findMany({
    orderBy: { date: 'asc' }
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <Header />

      <div className="bg-white/70 backdrop-blur-md rounded-[3rem] border border-white/50 shadow-[0_15px_60px_rgba(0,0,0,0.03)] overflow-hidden min-h-[800px]">
        {/* Pass data to the Client Component for interactive calendar */}
        <LogbookCalendarWrapper 
          employees={employees} 
          initialLogbooks={logbooks} 
          initialSchedules={schedules} 
        />
      </div>
    </div>
  );
}
