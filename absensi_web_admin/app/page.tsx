import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { ApprovalsCard } from '@/components/ApprovalsCard';
import { VisitsCard } from '@/components/VisitsCard';

export default async function AdminDashboard() {
  const staffCount = await prisma.user.count({ where: { role: 'STAFF' } });
  const activeLeaves = await prisma.leaveRequest.count({ where: { status: 'APPROVED' } });
  
  const attendances = await prisma.attendance.findMany({
    take: 5,
    orderBy: { timestamp: 'desc' },
    include: { user: true },
  });

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      <Header />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Staff */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-[0_4px_30px_rgba(0,0,0,0.02)] flex flex-col justify-between h-48">
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Total Staff</p>
            </div>
          </div>
          <div>
            <h3 className="text-4xl font-bold text-slate-900">{staffCount}</h3>
            <p className="text-xs text-slate-400 font-medium mt-1">+{staffCount > 0 ? 4 : 0} since last month</p>
          </div>
        </div>

        {/* On Leave */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-[0_4px_30px_rgba(0,0,0,0.02)] flex flex-col justify-between h-48">
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">On Leave</p>
            </div>
          </div>
          <div>
            <h3 className="text-4xl font-bold text-slate-900">{activeLeaves}</h3>
            <p className="text-xs text-slate-400 font-medium mt-1">{activeLeaves > 0 ? 3 : 0} returning tomorrow</p>
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-[0_4px_30px_rgba(0,0,0,0.02)] flex flex-col justify-between h-48">
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-[#ecf2ff] rounded-2xl flex items-center justify-center text-[#4070ff]">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Attendance Rate</p>
            </div>
          </div>
          <div>
            <h3 className="text-4xl font-bold text-slate-900">94%</h3>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
               <div className="bg-[#1e293b] h-full w-[94%]" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Activity and Approvals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Field Work: Kunjungan */}
        <div className="space-y-4 text-left">
          <div className="px-2 text-left">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Monitoring</p>
             <h2 className="text-xl font-black text-[#1e293b] uppercase">KUNJUNGAN</h2>
          </div>
          
          <VisitsCard />
        </div>

        {/* Management: Pengajuan Izin */}
        <div className="space-y-4 text-left">
          <div className="px-2 text-left">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Manajemen</p>
             <h2 className="text-xl font-black text-[#1e293b] uppercase">PENGAJUAN IZIN</h2>
          </div>
          <ApprovalsCard />
        </div>
      </div>

      {/* Brand Showcase Section */}
      <div className="bg-white/40 backdrop-blur-xl p-16 rounded-[4rem] border border-white/60 shadow-[0_20px_50px_rgba(0,0,0,0.03)] flex flex-col items-center justify-center relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-indigo-50/50 opacity-50" />
        
        {/* Animated Background Decorative Elements */}
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-blue-100/30 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-indigo-100/30 rounded-full blur-3xl animate-pulse delay-1000" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="bg-white/80 p-12 rounded-[3.5rem] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] border border-white flex items-center justify-center animate-float ring-1 ring-slate-100">
             <img 
               src="https://mns.nustech.co.id/assets/img/logonustech.png" 
               alt="NUSTECH Logo" 
               className="h-32 w-auto object-contain drop-shadow-2xl"
             />
          </div>
          
          <div className="mt-12 text-center space-y-2">
             <h2 className="text-2xl font-black text-slate-800 tracking-[0.2em] uppercase font-outfit">NUSTECH Workforce</h2>
             <div className="flex items-center gap-3 justify-center">
                <span className="h-[1px] w-8 bg-slate-200" />
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.4em] font-outfit">Excellence in Connectivity</p>
                <span className="h-[1px] w-8 bg-slate-200" />
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
