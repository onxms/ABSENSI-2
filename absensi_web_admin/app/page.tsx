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
    orderBy: { date: 'desc' },
    include: { user: true },
  });

  const swapHistory = await prisma.leaveRequest.findMany({
    where: { 
      type: 'DAY_SWAP',
      status: 'APPROVED' 
    },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { user: true }
  });

  const todayStr = new Date().toISOString().split('T')[0];

  const todayStats = await prisma.attendance.groupBy({
    by: ['checkInStatus'],
    where: { date: todayStr },
    _count: true,
  });

  const totalToday = todayStats.reduce((acc, curr) => acc + curr._count, 0);
  const onTimeToday = todayStats.find(s => s.checkInStatus === 'ON_TIME')?._count || 0;
  const lateToday = todayStats.find(s => s.checkInStatus === 'LATE')?._count || 0;

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      <Header />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white/60 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/50 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:scale-[1.02] transition-transform cursor-pointer overflow-hidden group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform">
              <svg className="w-20 h-20" fill="currentColor" viewBox="0 0 20 20"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a7 7 0 00-7 7v1h11v-1a7 7 0 00-7-7z" /></svg>
           </div>
           <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1.5 pl-1">Kehadiran Hari Ini</p>
           <h3 className="text-4xl font-black text-[#1e293b]">{totalToday}</h3>
           <div className="flex items-center gap-2 mt-3 bg-green-50 w-fit px-3 py-1 rounded-full border border-green-100/50">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
              <p className="text-[10px] font-bold text-green-600 uppercase">Live Updates</p>
           </div>
        </div>

        <div className="bg-white/60 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/50 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:scale-[1.02] transition-transform cursor-pointer">
           <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1.5 pl-1">On Time</p>
           <h3 className="text-4xl font-black text-emerald-500">{onTimeToday}</h3>
           <p className="text-[10px] text-slate-400 font-bold mt-3 pl-1 uppercase tracking-wider">Target: 100%</p>
        </div>

        <div className="bg-white/60 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/50 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:scale-[1.02] transition-transform cursor-pointer">
           <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1.5 pl-1">Terlambat</p>
           <h3 className="text-4xl font-black text-orange-400">{lateToday}</h3>
           <p className="text-[10px] text-slate-400 font-bold mt-3 pl-1 uppercase tracking-wider">{lateToday > 0 ? "⚠️ Perlu Ditinjau" : "✅ Bagus Sekali"}</p>
        </div>

        <div className="bg-[#1e293b] p-8 rounded-[2.5rem] shadow-[0_20px_40px_rgba(30,41,59,0.2)] hover:scale-[1.02] transition-transform cursor-pointer flex flex-col justify-center overflow-hidden relative group">
           <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
              <svg className="w-24 h-24 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
           </div>
           <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1 pl-1">Daily Rate</p>
           <h3 className="text-5xl font-black text-white">{totalToday > 0 ? Math.round((onTimeToday/totalToday)*100) : 0}%</h3>
           <p className="text-[10px] text-slate-500 font-bold mt-2 pl-1 uppercase tracking-wider">Kehadiran Hari Ini</p>
        </div>
      </div>

      {/* Main Grid: Activity, Approvals, and Swap History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Field Work: Kunjungan */}
        <div className="space-y-4 text-left flex flex-col">
          <div className="px-2 text-left">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Monitoring</p>
             <h2 className="text-xl font-black text-[#1e293b] uppercase">KUNJUNGAN</h2>
          </div>
          
          <div className="flex-1">
             <VisitsCard />
          </div>
        </div>

        {/* Management: Pengajuan Izin */}
        <div className="space-y-4 text-left flex flex-col">
          <div className="px-2 text-left">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Manajemen</p>
             <h2 className="text-xl font-black text-[#1e293b] uppercase">PENGAJUAN IZIN</h2>
          </div>
          <div className="flex-1">
             <ApprovalsCard />
          </div>
        </div>

        {/* Log: Riwayat Tukar Jadwal */}
        <div className="space-y-4 text-left flex flex-col">
          <div className="px-2 text-left">
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Log Sistem</p>
             <h2 className="text-xl font-black text-[#1e293b] uppercase">RIWAYAT TUKAR JADWAL</h2>
          </div>
          
          <div className="flex-1 bg-white rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.04)] p-2">
             {swapHistory.length === 0 ? (
               <div className="p-8 h-full flex items-center justify-center text-slate-400 text-[10px] font-bold uppercase tracking-widest font-outfit">Belum ada riwayat pertukaran</div>
             ) : (
               <div className="flex flex-col">
                 {swapHistory.map((swap, i) => (
                   <div key={swap.id} className={`flex items-center justify-between p-4 ${i !== swapHistory.length - 1 ? 'border-b border-slate-50' : ''}`}>
                     <div className="flex items-center gap-4">
                       <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-500 shadow-inner">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                       </div>
                       <div>
                         <p className="text-sm font-bold text-[#1e293b] leading-tight">{swap.user.name}</p>
                         <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 truncate max-w-[120px]">{swap.reason}</p>
                       </div>
                     </div>
                     <div className="text-right">
                       <p className="text-[10px] font-black text-emerald-500 uppercase tracking-tight">Disetujui</p>
                       <p className="text-[9px] font-medium text-slate-400 mt-0.5">{new Date(swap.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</p>
                     </div>
                   </div>
                 ))}
               </div>
             )}
          </div>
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
