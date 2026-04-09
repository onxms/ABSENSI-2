'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ApprovalsModal } from './ApprovalsModal';

export function ApprovalsCard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaves();
  }, [isModalOpen]); // Refresh when modal closes too

  const fetchLeaves = async () => {
    try {
      const res = await fetch('/api/leave');
      const data = await res.json();
      setLeaves(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const pendingLeaves = leaves.filter(l => l.status === 'PENDING').slice(0, 3);

  return (
    <>
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-[0_8px_40px_rgba(0,0,0,0.02)] h-[400px] flex flex-col relative overflow-hidden group">
         {/* Integrated "Kelola Semua" Button */}
         <div className="absolute top-8 right-8 z-20">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-slate-50 hover:bg-indigo-600 text-[10px] font-black text-slate-400 hover:text-white rounded-xl border border-slate-100 hover:border-indigo-600 transition-all shadow-sm flex items-center gap-2 group/btn active:scale-95"
            >
               Kelola Semua
               <svg className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
            </button>
         </div>

         {loading ? (
             <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4" />
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">Sinkronisasi Data...</p>
             </div>
         ) : pendingLeaves.length > 0 ? (
            <div className="flex-1 flex flex-col pt-12">
               <div className="mb-6">
                  <h4 className="text-slate-900 font-black text-lg tracking-tight mb-1">Pengajuan Masuk</h4>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{leaves.filter(l => l.status === 'PENDING').length} Baru perlu ditinjau</p>
               </div>
               <div className="space-y-3">
                  {pendingLeaves.map((l) => (
                     <div key={l.id} onClick={() => setIsModalOpen(true)} className="flex items-center gap-4 p-4 bg-slate-50/50 hover:bg-white border border-transparent hover:border-slate-100 rounded-2xl transition-all cursor-pointer group/item">
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-indigo-600 font-black text-xs shadow-sm group-hover/item:scale-110 transition-transform">
                           {l.user.name.charAt(0)}
                        </div>
                        <div className="flex-1">
                           <p className="text-sm font-black text-slate-800 leading-none">{l.user.name}</p>
                           <p className="text-[10px] font-bold text-slate-400 uppercase mt-1.5">{l.type === 'SICK' ? 'Sakit' : 'Izin'} • {new Date(l.startDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</p>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                     </div>
                  ))}
                  {leaves.filter(l => l.status === 'PENDING').length > 3 && (
                     <p className="text-center text-[10px] font-bold text-indigo-400 uppercase mt-4 tracking-widest">+ {leaves.filter(l => l.status === 'PENDING').length - 3} Lainnya</p>
                  )}
               </div>
            </div>
         ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
               <div className="w-20 h-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-500 mb-8 border border-indigo-100/50 shadow-sm relative z-10 transition-transform group-hover:rotate-6">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
               </div>
               
               <h4 className="text-slate-900 font-black text-xl mb-3 relative z-10 tracking-tight">Tidak ada pengajuan baru</h4>
               <p className="text-slate-500 text-sm font-medium max-w-[320px] mb-8 relative z-10 leading-relaxed">
                  Semua permohonan <strong>Izin Libur</strong>, <strong>Pertukaran Jadwal</strong>, dan <strong>Cuti</strong> telah diproses dengan baik.
               </p>
               
               <div className="flex gap-3 relative z-10">
                  <span className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 rounded-lg border border-slate-100 uppercase tracking-tight">Izin Libur</span>
                  <span className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 rounded-lg border border-slate-100 uppercase tracking-tight">Tukar Jadwal</span>
                  <span className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 rounded-lg border border-slate-100 uppercase tracking-tight">Cuti</span>
               </div>
            </div>
         )}
      </div>

      <ApprovalsModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
}
