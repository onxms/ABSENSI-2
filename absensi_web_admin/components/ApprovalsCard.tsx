'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ApprovalsModal } from './ApprovalsModal';

export function ApprovalsCard() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      {/* Approvals Card Component */}
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-[0_8px_40px_rgba(0,0,0,0.02)] h-[400px] flex flex-col items-center justify-center text-center relative overflow-hidden group">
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

         {/* Decorative Background for Section */}
         <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500 opacity-50"></div>
         
         <div className="w-20 h-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-500 mb-8 border border-indigo-100/50 shadow-sm relative z-10 transition-transform group-hover:rotate-6">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
         </div>
         
         <h4 className="text-slate-900 font-black text-xl mb-3 relative z-10 tracking-tight">Tidak ada pengajuan baru</h4>
         <p className="text-slate-500 text-sm font-medium max-w-[320px] mb-8 relative z-10 leading-relaxed">
            Semua permohonan <strong>Izin Libur</strong>, <strong>Pertukaran Jadwal</strong>, dan <strong>Cuti</strong> telah diproses dengan baik.
         </p>
         
         <div className="flex gap-3 relative z-10">
            <span className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 rounded-lg border border-slate-100 uppercase tracking-tight hover:text-indigo-500 hover:border-indigo-100 transition-colors cursor-default">Izin Libur</span>
            <span className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 rounded-lg border border-slate-100 uppercase tracking-tight hover:text-indigo-500 hover:border-indigo-100 transition-colors cursor-default">Tukar Jadwal</span>
            <span className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 rounded-lg border border-slate-100 uppercase tracking-tight hover:text-indigo-500 hover:border-indigo-100 transition-colors cursor-default">Cuti</span>
         </div>
      </div>

      <ApprovalsModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
}
