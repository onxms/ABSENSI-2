import { prisma } from '@/lib/prisma';
import { Header } from '@/components/Header';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export default async function AttendancePage() {
  const attendances = await prisma.attendance.findMany({
    orderBy: { timestamp: 'desc' },
    include: { user: true },
    take: 20
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayStats = await prisma.attendance.groupBy({
    by: ['status'],
    where: { timestamp: { gte: today } },
    _count: true,
  });

  const totalToday = todayStats.reduce((acc, curr) => acc + curr._count, 0);
  const onTimeToday = todayStats.find(s => s.status === 'ON_TIME')?._count || 0;
  const lateToday = todayStats.find(s => s.status === 'LATE')?._count || 0;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <Header />

      {/* Attendance Stats Cards */}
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

      {/* Main Content Area */}
      <div className="bg-white/70 backdrop-blur-md rounded-[3rem] border border-white/50 shadow-[0_15px_60px_rgba(0,0,0,0.03)] overflow-hidden">
        {/* Table Filters & Actions */}
        <div className="p-8 border-b border-slate-100 flex flex-wrap justify-between items-center gap-6">
           <div>
              <h2 className="text-xl font-extrabold text-[#1e293b] leading-none mb-1">Rincian Kehadiran</h2>
              <p className="text-xs text-slate-400 font-medium">Monitoring pergerakan karyawan secara real-time</p>
           </div>
           <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 bg-slate-100/50 p-1.5 rounded-2xl border border-slate-200/50">
                 <button className="px-5 py-2 text-xs font-bold bg-white text-blue-900 rounded-xl shadow-sm border border-slate-200/50">Hari Ini</button>
                 <div className="h-6 w-[1px] bg-slate-300 mx-1"></div>
                 <select className="bg-transparent text-xs font-bold text-slate-500 hover:text-slate-800 transition-all focus:outline-none cursor-pointer pr-5 border-none appearance-none">
                    <option value="1">Januari</option>
                    <option value="2">Februari</option>
                    <option value="3">Maret</option>
                    <option value="4">April</option>
                    <option value="5">Mei</option>
                    <option value="6">Juni</option>
                    <option value="7">Juli</option>
                    <option value="8">Agustus</option>
                    <option value="9">September</option>
                    <option value="10">Oktober</option>
                    <option value="11">November</option>
                    <option value="12">Desember</option>
                 </select>
                 <svg className="w-3 h-3 text-slate-400 -ml-3 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
              </div>
              <a href="/api/attendance/export" className="w-11 h-11 bg-white border border-slate-200/50 rounded-2xl flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-100 transition-all hover:shadow-sm shadow-[0_4px_12px_rgba(0,0,0,0.02)]">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </a>
           </div>
        </div>

        {/* Real Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest pl-12">Karyawan</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Tipe</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Waktu Presensi</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Lokasi</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right pr-12">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50/50">
              {attendances.length > 0 ? attendances.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/40 transition-colors group">
                  <td className="px-10 py-5 pl-12">
                    <div className="flex items-center gap-4">
                       <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-slate-200 to-slate-100 border-2 border-white shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden font-bold text-slate-400">
                          {(item.user as any).avatar ? <img src={(item.user as any).avatar} className="w-full h-full object-cover" /> : item.user.name[0]}
                       </div>
                       <div>
                          <p className="text-sm font-bold text-[#1e293b] leading-none mb-1">{item.user.name}</p>
                          <p className="text-[10px] text-slate-400 font-medium tracking-tight uppercase">Staff Karyawan</p>
                       </div>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex justify-center">
                       <span className={`px-4 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider shadow-sm border ${
                          item.type === 'CHECK_IN' ? 'bg-indigo-50 text-indigo-600 border-indigo-100/50' : 'bg-slate-50 text-slate-500 border-slate-200/50'
                       }`}>
                          {item.type === 'CHECK_IN' ? 'Check In' : 'Check Out'}
                       </span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex flex-col">
                       <p className="text-sm font-bold text-slate-700 leading-none mb-1">{format(item.timestamp, 'HH:mm', { locale: id })} WIB</p>
                       <p className="text-[10px] text-slate-400 font-medium">{format(item.timestamp, 'dd MMM yyyy', { locale: id })}</p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                       <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                       <p className="text-[11px] font-medium text-slate-500">
                          {item.location || 'N/A'}
                       </p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full w-fit ${
                       item.status === 'ON_TIME' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-orange-50 text-orange-600 border border-orange-100'
                    }`}>
                       <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'ON_TIME' ? 'bg-emerald-500' : 'bg-orange-500'}`}></span>
                       <span className="text-[10px] font-black uppercase tracking-tight">{item.status === 'ON_TIME' ? 'Tepat Waktu' : 'Terlambat'}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-right pr-12">
                     <button className="p-2.5 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                     </button>
                  </td>
                </tr>
              )) : (
                <tr>
                   <td colSpan={6} className="px-10 py-32">
                      <div className="flex flex-col items-center justify-center text-center">
                         <div className="w-20 h-20 bg-slate-50 rounded-[2rem] flex items-center justify-center text-slate-200 mb-6">
                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                         </div>
                         <h3 className="text-xl font-bold text-slate-400 leading-none">Belum Ada Presensi</h3>
                         <p className="text-sm text-slate-300 mt-2 font-medium">Data kehadiran dari aplikasi mobile belum masuk hari ini.</p>
                      </div>
                   </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination/Status */}
        <div className="p-8 border-t border-slate-100 bg-slate-50/30 flex justify-between items-center text-xs text-slate-400 font-bold uppercase tracking-widest pl-12 pr-12">
           <div>Showing 1 - {attendances.length} of {attendances.length} entries</div>
           <div className="flex gap-2">
              <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white hover:shadow-sm">1</button>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 cursor-not-allowed">2</button>
           </div>
        </div>
      </div>
    </div>
  );
}
