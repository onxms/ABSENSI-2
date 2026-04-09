import { prisma } from '@/lib/prisma';
import { Header } from '@/components/Header';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { ResetButton } from '@/components/ResetButton';
import { AttendanceTable } from '@/components/AttendanceTable';

export default async function AttendancePage() {
  const attendances = await prisma.attendance.findMany({
    orderBy: { date: 'desc' },
    include: { user: true },
    take: 20
  });



  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <Header />



      {/* Main Content Area */}
      <div className="bg-white/70 backdrop-blur-md rounded-[3rem] border border-white/50 shadow-[0_15px_60px_rgba(0,0,0,0.03)] overflow-hidden">
        {/* Table Filters & Actions */}
        <div className="p-8 border-b border-slate-100 flex flex-wrap justify-between items-center gap-6">
           <div>
              <h2 className="text-xl font-extrabold text-[#1e293b] leading-none mb-1">Rincian Kehadiran</h2>
              <p className="text-xs text-slate-400 font-medium">Monitoring pergerakan karyawan secara real-time</p>
           </div>
           <div className="flex items-center gap-4">
              <ResetButton />
              <div className="h-6 w-[1px] bg-slate-200 ml-2"></div>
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
        <AttendanceTable attendances={attendances} />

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
