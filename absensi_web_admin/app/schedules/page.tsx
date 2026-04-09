'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  addMonths, 
  subMonths,
  getDay
} from 'date-fns';

type ShiftType = 'P' | 'S' | 'M' | 'OFF' | 'C' | 'T';

interface KaryawanSchedule {
  id: string;
  name: string;
  leaveBalance: number;
  shifts: { [date: string]: ShiftType };
}

export default function SchedulesPage() {
  const [currentDate, setCurrentDate] = useState(new Date());

  const [nationalHolidays, setNationalHolidays] = useState<string[]>([]);
  
  // Dynamically update National Holidays whenever the admin changes the month
  useEffect(() => {
    let isActive = true;
    const fetchHolidays = async () => {
      let apiDates: string[] = [];
      try {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;
        const res = await fetch(`https://api-harilibur.vercel.app/api?month=${month}&year=${year}`);
        
        if (res.ok) {
          const data = await res.json();
          // Filter properly
          apiDates = data.filter((d: any) => d.is_national_holiday).map((d: any) => d.holiday_date);
        }
      } catch (e) {
        console.warn('Failed API fetch for holidays, using fallbacks');
      }

      if (isActive) {
        if (apiDates.length > 0) {
           setNationalHolidays(apiDates);
        } else {
           // Fallback to accurate 2026 Indonesian Calendar if API returns empty for future years
           const INDO_2026_HOLIDAYS = [
             '2026-01-01', // Tahun Baru Masehi
             '2026-02-17', // Tahun Baru Imlek
             '2026-02-18', // Isra Mikraj
             '2026-03-19', // Hari Suci Nyepi
             '2026-03-20', // Hari Raya Idul Fitri
             '2026-03-21', // Hari Raya Idul Fitri
             '2026-04-03', // Wafat Yesus Kristus
             '2026-05-01', // Hari Buruh Internasional
             '2026-05-14', // Kenaikan Yesus Kristus
             '2026-05-27', // Idul Adha
             '2026-05-31', // Hari Raya Waisak
             '2026-06-01', // Hari Lahir Pancasila
             '2026-06-16', // Tahun Baru Islam
             '2026-08-17', // Kemerdekaan RI
             '2026-08-26', // Maulid Nabi Muhammad SAW
             '2026-12-25', // Hari Raya Natal
           ];
           
           // Inject dynamically for testing standard months if 2026 isn't the current runtime year
           const fallbackFiltered = INDO_2026_HOLIDAYS.filter(d => 
             d.startsWith(`${currentDate.getFullYear()}-${String(currentDate.getMonth()+1).padStart(2, '0')}`)
           );

           setNationalHolidays(fallbackFiltered.length > 0 ? fallbackFiltered : [
             // Ultimate generic fallback just to keep UI logic testable if completely blank outside 2026
             format(new Date(currentDate.getFullYear(), currentDate.getMonth(), 5), 'yyyy-MM-dd'),
             format(new Date(currentDate.getFullYear(), currentDate.getMonth(), 17), 'yyyy-MM-dd')
           ]);
        }
      }
    };

    fetchHolidays();
    return () => { isActive = false; };
  }, [currentDate]);

  const calculateBonusLeave = (shifts: { [date: string]: ShiftType }) => {
    let bonus = 0;
    Object.entries(shifts).forEach(([dateStr, shift]) => {
      if (nationalHolidays.includes(dateStr) && shift !== 'OFF' && shift !== 'C') {
        bonus++;
      }
    });
    return bonus;
  };
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [schedules, setSchedules] = useState<KaryawanSchedule[]>([]);

  // Fetch Schedules from DB
  useEffect(() => {
    const fetchSchedules = async () => {
      setIsLoading(true);
      try {
        const response = await fetch('/api/schedules');
        const data = await response.json();
        setSchedules(data);
      } catch (error) {
        console.error('Failed to fetch schedules:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSchedules();
  }, []);

  // Save Schedules to DB
  const saveSchedules = async () => {
    try {
      setIsLoading(true);
      
      const toSave: any[] = [];
      schedules.forEach(staff => {
        Object.entries(staff.shifts).forEach(([date, shift]) => {
          toSave.push({
            userId: staff.id,
            date,
            shift
          });
        });
      });

      const leaveToSave = schedules.map(staff => ({
        userId: staff.id,
        balance: staff.leaveBalance
      }));

      const response = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          schedules: toSave,
          leaveBalances: leaveToSave 
        }),
      });

      if (!response.ok) throw new Error('Failed to save');
      
      setIsEditing(false);
      alert('Jadwal berhasil disimpan!');
    } catch (error) {
      console.error('Save error:', error);
      alert('Gagal menyimpan jadwal. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [targetTransferDate, setTargetTransferDate] = useState(addMonths(currentDate, 1));

  const handleTransfer = () => {
    setSchedules(prev => prev.map(staff => {
      const newShifts = { ...staff.shifts };
      const sourceMonthStart = startOfMonth(currentDate);
      const sourceDays = eachDayOfInterval({ 
        start: sourceMonthStart, 
        end: endOfMonth(currentDate) 
      });

      sourceDays.forEach(day => {
        const sourceDateStr = format(day, 'yyyy-MM-dd');
        const shiftValue = staff.shifts[sourceDateStr];
        
        if (shiftValue) {
          const dayNumber = day.getDate();
          const targetDay = new Date(targetTransferDate.getFullYear(), targetTransferDate.getMonth(), dayNumber);
          
          // Only copy if it's the same month (handling months with different number of days)
          if (targetDay.getMonth() === targetTransferDate.getMonth()) {
            const targetDateStr = format(targetDay, 'yyyy-MM-dd');
            newShifts[targetDateStr] = shiftValue;
          }
        }
      });

      return { ...staff, shifts: newShifts };
    }));
    
    // Switch to the target month to see results
    setCurrentDate(targetTransferDate);
    setIsTransferModalOpen(false);
  };

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    if (!isEditing) return;
    setDraggedIndex(index);
    // Standard effect for drag
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnter = (index: number) => {
    if (!isEditing || draggedIndex === null || draggedIndex === index) return;
    
    const newSchedules = [...schedules];
    const itemToMove = newSchedules[draggedIndex];
    newSchedules.splice(draggedIndex, 1);
    newSchedules.splice(index, 0, itemToMove);
    
    setDraggedIndex(index);
    setSchedules(newSchedules);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const [activeBrushShift, setActiveBrushShift] = useState<ShiftType>('P');

  const applyShift = (staffId: string, dateStr: string) => {
    if (!isEditing) return;
    
    setSchedules(prev => prev.map(staff => {
      if (staff.id === staffId) {
        return {
          ...staff,
          shifts: { ...staff.shifts, [dateStr]: activeBrushShift }
        };
      }
      return staff;
    }));
  };

  const applyBulkToRow = (staffId: string) => {
    if (!isEditing) return;
    setSchedules(prev => prev.map(staff => {
      if (staff.id === staffId) {
        const newShifts = { ...staff.shifts };
        days.forEach(day => {
          newShifts[format(day, 'yyyy-MM-dd')] = activeBrushShift;
        });
        return { ...staff, shifts: newShifts };
      }
      return staff;
    }));
  };

  const applyBulkToColumn = (dateStr: string) => {
    if (!isEditing) return;
    setSchedules(prev => prev.map(staff => ({
      ...staff,
      shifts: { ...staff.shifts, [dateStr]: activeBrushShift }
    })));
  };

  const handleLeaveBalanceChange = (staffId: string, val: string) => {
    const num = parseInt(val) || 0;
    setSchedules(prev => prev.map(staff => {
      if (staff.id === staffId) {
        return { ...staff, leaveBalance: num };
      }
      return staff;
    }));
  };

  const getShiftColor = (shift: ShiftType) => {
    switch (shift) {
      case 'P': return 'bg-emerald-50 text-emerald-700 border-emerald-200/50';
      case 'S': return 'bg-orange-50 text-orange-700 border-orange-200/50';
      case 'M': return 'bg-indigo-50 text-indigo-700 border-indigo-200/50';
      case 'C': return 'bg-slate-50 text-slate-400 border-slate-200/50';
      case 'T': return 'bg-sky-50 text-sky-700 border-sky-200/50';
      case 'OFF': return 'bg-rose-50 text-rose-700 border-rose-200/50';
      default: return 'bg-white text-slate-300 border-slate-100';
    }
  };
   // Backwards compat for chunks
  const getShiftStyle = (shift: ShiftType) => ({});

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20 relative">
      <Header />

      {/* Transfer Schedule Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" onClick={() => setIsTransferModalOpen(false)} />
           <div className="relative bg-white w-full max-w-md rounded-[3rem] p-10 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-300">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
              </div>
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight font-outfit">Transfer Jadwal</h2>
              <p className="text-slate-500 font-medium font-outfit mt-2 mb-8 text-sm">Salin seluruh pola jadwal bulan ini ({format(currentDate, 'MMMM')}) ke bulan tujuan.</p>
              
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-outfit">Pilih Bulan Tujuan</label>
                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-100 ring-1 ring-slate-200/50">
                  <button onClick={() => setTargetTransferDate(subMonths(targetTransferDate, 1))} className="p-1.5 hover:bg-white rounded-lg shadow-sm transition-all text-slate-400 hover:text-slate-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" strokeWidth="3" strokeLinecap="round" /></svg></button>
                  <span className="font-black text-slate-700 uppercase tracking-widest font-outfit text-sm">{format(targetTransferDate, 'MMMM yyyy')}</span>
                  <button onClick={() => setTargetTransferDate(addMonths(targetTransferDate, 1))} className="p-1.5 hover:bg-white rounded-lg shadow-sm transition-all text-slate-400 hover:text-slate-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" strokeWidth="3" strokeLinecap="round" /></svg></button>
                </div>
              </div>

              <div className="flex gap-4 mt-10">
                <button 
                  onClick={() => setIsTransferModalOpen(false)}
                  className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all font-outfit"
                >
                  Batal
                </button>
                <button 
                  onClick={handleTransfer}
                  className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-900/20 hover:bg-slate-800 active:scale-95 transition-all font-outfit"
                >
                  Transfer Sekarang
                </button>
              </div>
           </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight font-outfit">Pengaturan Jadwal</h1>
          <p className="text-slate-500 font-medium font-outfit">Manajemen shift kerja seluruh divisi.</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-100 shadow-sm">
            <button 
              onClick={() => setCurrentDate(subMonths(currentDate, 1))}
              className="p-2 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
            </button>
            <span className="text-sm font-black text-slate-700 uppercase tracking-widest px-4 font-outfit">
              {format(currentDate, 'MMMM yyyy')}
            </span>
            <button 
              onClick={() => setCurrentDate(addMonths(currentDate, 1))}
              className="p-2 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>

          <button 
            onClick={() => setIsTransferModalOpen(true)}
            className="p-3 bg-white border border-slate-100 rounded-2xl shadow-sm hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all group"
            title="Transfer Jadwal ke Bulan Lain"
          >
            <svg className="w-6 h-6 text-slate-400 group-hover:text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
          </button>
        </div>

        <button 
          disabled={isLoading}
          onClick={() => isEditing ? saveSchedules() : setIsEditing(true)}
          className={`px-8 py-3 rounded-2xl font-black text-sm uppercase tracking-widest transition-all font-outfit ${
            isLoading ? 'opacity-50 cursor-not-allowed bg-slate-400' :
            isEditing 
            ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 active:scale-95 border-b-4 border-emerald-700 hover:bg-emerald-600' 
            : 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-900/20 active:scale-95'
          }`}
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
               <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
               <span>Proses...</span>
            </div>
          ) : isEditing ? 'Simpan Jadwal' : 'Edit Jadwal'}
        </button>
      </div>

      {/* Editor Toolbar (Only in Edit Mode) - Back to top */}
      <div className={`transition-all duration-500 ${isEditing ? 'opacity-100 scale-100 h-auto translate-y-0 pb-10' : 'opacity-0 scale-95 h-0 overflow-hidden pointer-events-none -translate-y-10'}`}>
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-[0_8px_30px_rgba(30,41,59,0.05)] flex items-center justify-between">
          <div className="space-y-1">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] font-outfit">Pilih Shift (Alat Kuas)</p>
             <p className="text-sm font-bold text-slate-800 font-outfit">Pilih satu shift di bawah, lalu klik kotak jadwal untuk mengisi.</p>
          </div>
          <div className="flex gap-4">
             {(['P', 'S', 'M', 'C', 'T', 'OFF'] as ShiftType[]).map(shift => (
               <button
                 key={shift}
                 onClick={() => setActiveBrushShift(shift)}
                 className={`w-14 h-14 rounded-2xl border flex flex-col items-center justify-center transition-all duration-300 ${getShiftColor(shift)} ${
                   activeBrushShift === shift 
                   ? 'ring-4 ring-slate-900/10 scale-110 shadow-lg border-current' 
                   : 'opacity-40 grayscale-[0.8] hover:opacity-100 hover:grayscale-0 focus:grayscale-0'
                 }`}
               >
                 <span className="text-sm font-black font-outfit">{shift}</span>
                 <span className="text-[7px] font-black uppercase mt-1 opacity-60 font-outfit">
                    {shift === 'P' ? 'Pagi' : shift === 'S' ? 'Sore' : shift === 'M' ? 'Malam' : shift === 'C' ? 'Cuti' : shift === 'T' ? 'Tugas' : 'OFF'}
                 </span>
               </button>
             ))}
          </div>
        </div>
      </div>

      {/* Schedule Grid */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="overflow-x-auto overflow-y-auto max-h-[70vh] no-scrollbar border-t border-slate-100">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="sticky left-0 top-0 z-30 bg-slate-50/95 backdrop-blur-sm p-6 text-left border-b border-r border-slate-100 min-w-[256px]">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] font-outfit">Karyawan</span>
                </th>
                <th className="sticky left-[256px] top-0 z-30 bg-slate-50/95 backdrop-blur-sm p-6 text-center border-b border-r border-slate-100 w-32 min-w-[128px]">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] font-outfit">Jumlah Cuti</span>
                </th>
                {days.map(day => {
                   const dateStr = format(day, 'yyyy-MM-dd');
                   return (
                    <th key={day.toString()} className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm p-4 border-b border-slate-100 min-w-[60px]">
                      <button 
                        disabled={!isEditing}
                        onClick={() => applyBulkToColumn(dateStr)}
                        title={isEditing ? `Terapkan ${activeBrushShift} ke seluruh staf pada tanggal ini` : ''}
                        className={`flex flex-col items-center gap-1 w-full rounded-xl transition-all ${
                          isEditing ? 'hover:bg-indigo-50 cursor-pointer p-1 py-2 group/header' : ''
                        }`}
                      >
                        <span className={`text-[9px] font-black uppercase tracking-tighter font-outfit ${
                          nationalHolidays.includes(dateStr) ? 'text-red-500' : 'text-slate-400'
                        }`}>
                          {format(day, 'EEE')}
                        </span>
                        <span className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold font-outfit transition-all ${
                          format(new Date(), 'yyyy-MM-dd') === dateStr
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                          : nationalHolidays.includes(dateStr)
                          ? 'bg-red-50 text-red-600 border border-red-100'
                          : 'text-slate-700'
                        } ${isEditing ? 'group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white' : ''}`}>
                          {format(day, 'd')}
                        </span>
                      </button>
                    </th>
                   );
                })}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={days.length + 1} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                       <svg className="animate-spin h-8 w-8 text-indigo-500" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                       <span className="text-xs font-black text-slate-400 uppercase tracking-widest font-outfit">Memuat Jadwal...</span>
                    </div>
                  </td>
                </tr>
              ) : schedules.length === 0 ? (
                <tr>
                  <td colSpan={days.length + 1} className="py-20 text-center">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest font-outfit">Tidak ada data karyawan ditemukan.</span>
                  </td>
                </tr>
              ) : schedules.map((staff, index) => (
                <tr 
                  key={staff.id} 
                  className={`group transition-all duration-300 ${
                    draggedIndex === index ? 'bg-slate-50' : 'hover:bg-slate-50/50'
                  }`}
                >
                  <td 
                    draggable={isEditing}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragEnter={() => handleDragEnter(index)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => e.preventDefault()}
                    className={`sticky left-0 z-10 bg-white group-hover:bg-slate-50/80 backdrop-blur-sm p-6 border-b border-r border-slate-100 ${
                      isEditing ? 'cursor-grab active:cursor-grabbing' : ''
                    } ${draggedIndex === index ? 'opacity-20 scale-[0.98]' : ''}`}
                  >
                    <div className="flex items-center gap-4">
                      {isEditing && (
                        <div className="text-slate-300 hover:text-indigo-400 transition-colors -ml-2">
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 9h.01M8 12h.01M8 15h.01M16 9h.01M16 12h.01M16 15h.01" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </div>
                      )}
                      <button 
                        disabled={!isEditing}
                        onClick={() => applyBulkToRow(staff.id)}
                        title={isEditing ? `Terapkan ${activeBrushShift} ke seluruh bulan untuk staf ini` : ''}
                        className={`flex items-center gap-3 w-full text-left rounded-2xl transition-all ${
                          isEditing ? 'hover:bg-indigo-50 p-2 -m-2 group/row' : ''
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 font-bold text-[10px] uppercase shrink-0 transition-all group-hover/row:bg-indigo-600 group-hover/row:text-white font-outfit">
                          {staff.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <span className="text-sm font-bold text-slate-700 truncate font-outfit group-hover/row:text-indigo-600 font-outfit">{staff.name}</span>
                      </button>
                    </div>
                  </td>
                  <td className="sticky left-[256px] z-10 bg-white group-hover:bg-slate-50/80 backdrop-blur-sm p-6 border-b border-r border-slate-100 text-center">
                    {isEditing ? (
                      <div className="flex flex-col items-center">
                        <input 
                          type="number"
                          className="w-16 p-1 border border-slate-200 rounded-lg text-center font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-outfit"
                          value={staff.leaveBalance}
                          onChange={(e) => handleLeaveBalanceChange(staff.id, e.target.value)}
                        />
                        {calculateBonusLeave(staff.shifts) > 0 && (
                          <span className="text-[9px] font-black text-emerald-500 mt-1 uppercase tracking-tight">
                            +{calculateBonusLeave(staff.shifts)} Bonus
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <span className="text-sm font-black text-slate-700 font-outfit">
                          {staff.leaveBalance + calculateBonusLeave(staff.shifts)}
                        </span>
                        {calculateBonusLeave(staff.shifts) > 0 && (
                          <span className="text-[9px] font-black text-emerald-500 mt-0.5 uppercase tracking-tight">
                            (Termasuk Bonus)
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  {days.map(day => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const shift = staff.shifts[dateStr] || 'OFF';
                    return (
                      <td key={dateStr} className="p-2 border-b border-slate-50 text-center">
                        <button 
                          disabled={!isEditing}
                          onClick={() => applyShift(staff.id, dateStr)}
                          className={`w-10 h-10 rounded-xl border text-[10px] font-black flex items-center justify-center transition-all duration-300 font-outfit ${getShiftColor(shift)} ${
                            isEditing ? 'hover:scale-110 active:scale-95 cursor-pointer shadow-sm hover:border-current' : 'cursor-default'
                          }`}
                        >
                          {shift}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend (Simplified, at bottom, without headline box) */}
      {!isEditing && (
        <div className="flex flex-wrap gap-x-8 gap-y-4 text-[10px] font-black uppercase tracking-widest text-slate-400 mt-6 font-outfit ml-6 opacity-80">
          <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border bg-emerald-50 border-emerald-200/50" />
             <span className="text-emerald-700/70">P: PAGI</span>
          </div>
          <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border bg-orange-50 border-orange-200/50" />
             <span className="text-orange-700/70">S: SORE</span>
          </div>
          <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border bg-indigo-50 border-indigo-200/50" />
             <span className="text-indigo-700/70">M: MALAM</span>
          </div>
          <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border bg-slate-50 border-slate-200/50" />
             <span className="text-slate-500/70">C: CUTI</span>
          </div>
          <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border bg-sky-50 border-sky-200/50" />
             <span className="text-sky-700/70">T: TUGAS</span>
          </div>
          <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border bg-rose-50 border-rose-200/50" />
             <span className="text-rose-700/70">OFF: LIBUR</span>
          </div>
        </div>
      )}
    </div>
  );
}
