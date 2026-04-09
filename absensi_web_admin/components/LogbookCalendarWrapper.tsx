'use client';

import React, { useState, useMemo, useRef } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  parseISO
} from 'date-fns';
import { id } from 'date-fns/locale';
import { Search, ChevronLeft, ChevronRight, Check, X, Clock, AlertCircle } from 'lucide-react';

interface LogbookEntry {
  id: string;
  userId: string;
  date: string;
  deskripsi: string;
  hasilKerja: string;
  kendala: string | null;
  durasi: string | null;
  category: string | null;
  user: {
    id: string;
    name: string;
    avatar: string | null;
    jobRole: string | null;
  };
}

interface LogbookCalendarWrapperProps {
  employees: any[];
  initialLogbooks: LogbookEntry[];
  initialSchedules: any[];
}

export default function LogbookCalendarWrapper({ employees, initialLogbooks, initialSchedules }: LogbookCalendarWrapperProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLogbook, setSelectedLogbook] = useState<LogbookEntry | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Generate all days for the current month
  const days = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    return eachDayOfInterval({ start: monthStart, end: monthEnd });
  }, [currentMonth]);

  // Map logbooks for quick lookup: logbookMap[userId][dateStr]
  const logbookMap = useMemo(() => {
    const map: { [userId: string]: { [date: string]: LogbookEntry } } = {};
    initialLogbooks.forEach(lb => {
      if (!map[lb.userId]) map[lb.userId] = {};
      map[lb.userId][lb.date] = lb;
    });
    return map;
  }, [initialLogbooks]);
  
  // Map schedules for quick lookup: scheduleMap[userId][dateStr]
  const scheduleMap = useMemo(() => {
    const map: { [userId: string]: { [date: string]: string } } = {};
    initialSchedules.forEach(s => {
      if (!map[s.userId]) map[s.userId] = {};
      map[s.userId][s.date] = s.shift;
    });
    return map;
  }, [initialSchedules]);

  const filteredEmployees = useMemo(() => {
    if (!searchQuery) return employees;
    return employees.filter(emp => emp.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [employees, searchQuery]);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  return (
    <div className="flex flex-col h-full bg-[#f8fbff]">
      {/* Header / Controls */}
      <div className="p-8 pb-6 flex justify-between items-center bg-white/80 backdrop-blur-md sticky top-0 z-30 border-b border-slate-100">
        <div className="flex items-center gap-4">
          <div className="group relative">
            <button 
              onClick={prevMonth}
              className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-100 hover:bg-blue-50/50 transition-all shadow-sm"
            >
              <ChevronLeft size={20} />
            </button>
          </div>
          <div className="px-8 h-12 flex items-center bg-white border border-slate-100 rounded-2xl shadow-sm min-w-[240px] justify-center">
             <h2 className="text-base font-black text-[#1e293b] uppercase tracking-widest">
                {format(currentMonth, 'MMMM yyyy', { locale: id })}
             </h2>
          </div>
          <button 
            onClick={nextMonth}
            className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-100 hover:bg-blue-50/50 transition-all shadow-sm"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="relative">
           <input 
             type="text"
             placeholder="Cari karyawan..."
             value={searchQuery}
             onChange={(e) => setSearchQuery(e.target.value)}
             className="pl-12 pr-6 py-3.5 bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 w-[300px] focus:ring-4 focus:ring-blue-500/5 transition-all shadow-sm outline-none"
           />
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col p-6">
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden flex flex-col flex-1">
          {/* Calendar Grid Container */}
          <div className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar" ref={scrollRef}>
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-20">
                <tr className="bg-white">
                  <th className="sticky left-0 z-30 bg-white p-6 pr-10 text-left border-b border-slate-50 min-w-[280px]">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Karyawan</span>
                  </th>
                  <th className="bg-white p-6 border-b border-slate-50 min-w-[120px] text-center">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none block">Jumlah<br/>Logbook</span>
                  </th>
                  {days.map((day, idx) => {
                    const isToday = isSameDay(day, new Date());
                    return (
                      <th key={idx} className="bg-white p-4 border-b border-slate-50 min-w-[80px] text-center">
                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-1">{format(day, 'EEE', { locale: id })}</p>
                        <div className={`w-10 h-10 flex items-center justify-center mx-auto rounded-full text-sm font-black transition-all ${isToday ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/40 scale-110' : 'text-slate-600'}`}>
                           {format(day, 'd')}
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => {
                  const empLogs = logbookMap[emp.id] || {};
                  const totalFilled = Object.keys(empLogs).length;

                  return (
                    <tr key={emp.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50/50 p-6 pr-10 border-b border-slate-50 shadow-[10px_0_15px_-10px_rgba(0,0,0,0.03)] transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-100 flex items-center justify-center font-bold text-slate-400 overflow-hidden shrink-0 shadow-inner">
                            {emp.avatar ? <img src={emp.avatar} className="w-full h-full object-cover" /> : emp.name[0]}
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-800 leading-tight mb-0.5">{emp.name}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter truncate max-w-[150px]">{emp.jobRole || 'Staff'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 border-b border-slate-50 text-center">
                         <span className="text-lg font-black text-slate-800">{totalFilled}</span>
                      </td>
                      {days.map((day, idx) => {
                        const dateStr = format(day, 'yyyy-MM-dd');
                        const entry = empLogs[dateStr];
                        const shift = scheduleMap[emp.id]?.[dateStr] || 'OFF';
                        const isOff = shift === 'OFF';

                        return (
                          <td key={idx} className="p-2 border-b border-slate-50 text-center">
                             {entry ? (
                               <button 
                                 onClick={() => setSelectedLogbook(entry)}
                                 className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100/50 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all shadow-sm active:scale-95"
                               >
                                 LOG
                               </button>
                             ) : (
                               <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${isOff ? 'bg-slate-100 text-slate-400' : 'bg-rose-50 text-rose-400 border border-rose-100/30'}`}>
                                  {isOff ? 'OFF' : 'EMPTY'}
                               </div>
                             )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detail Modal / Side Panel */}
      {selectedLogbook && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-sm">
           <div className="w-[500px] h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                 <div>
                    <h3 className="text-xl font-black text-slate-800">Detail Logbook</h3>
                    <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase mt-1">
                       {format(parseISO(selectedLogbook.date), 'EEEE, d MMMM yyyy', { locale: id })}
                    </p>
                 </div>
                 <button 
                   onClick={() => setSelectedLogbook(null)}
                   className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-rose-500 transition-all hover:rotate-90"
                 >
                   <X size={24} />
                 </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10 space-y-10">
                 <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-[2rem] bg-slate-100 border-2 border-white shadow-md flex items-center justify-center overflow-hidden">
                       {selectedLogbook.user.avatar ? <img src={selectedLogbook.user.avatar} className="w-full h-full object-cover" /> : <span className="text-xl font-bold">{selectedLogbook.user.name[0]}</span>}
                    </div>
                    <div>
                       <h4 className="text-xl font-black text-slate-800 leading-none mb-1.5">{selectedLogbook.user.name}</h4>
                       <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{selectedLogbook.user.jobRole || 'Staff'}</span>
                          <span className="w-1 h-1 bg-slate-200 rounded-full" />
                          <div className="flex items-center gap-1.5 text-blue-600">
                             <Clock size={14} className="mb-0.5" />
                             <span className="text-xs font-black">{selectedLogbook.durasi || '8 JAM'}</span>
                          </div>
                       </div>
                    </div>
                 </div>

                 <div className="grid grid-cols-1 gap-8">
                    <section>
                       <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-3">Deskripsi Pekerjaan</p>
                       <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                          <p className="text-sm text-slate-600 leading-relaxed font-medium">{selectedLogbook.deskripsi}</p>
                       </div>
                    </section>

                    <section>
                       <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-3">Hasil Kerja</p>
                       <div className="bg-emerald-50 p-6 rounded-[2rem] border border-emerald-100/50">
                          <p className="text-sm text-slate-700 leading-relaxed font-medium font-outfit">{selectedLogbook.hasilKerja}</p>
                       </div>
                    </section>

                    {selectedLogbook.kendala && (
                      <section>
                        <p className="text-[10px] font-black text-rose-500 uppercase tracking-[0.2em] mb-3">Kendala & Catatan</p>
                        <div className="bg-rose-50 p-6 rounded-[2rem] border border-rose-100/50 relative overflow-hidden">
                           <AlertCircle className="absolute -right-4 -bottom-4 w-20 h-20 text-rose-500/10" />
                           <p className="text-sm text-rose-700 leading-relaxed font-medium italic relative z-10">{selectedLogbook.kendala}</p>
                        </div>
                      </section>
                    )}
                 </div>
              </div>

              <div className="p-8 bg-slate-50 border-t border-slate-100">
                 <button 
                   onClick={() => setSelectedLogbook(null)}
                   className="w-full py-5 bg-[#1e293b] text-white rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-xl shadow-slate-900/20 active:scale-95 transition-all"
                 >
                   Selesai Meninjau
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
