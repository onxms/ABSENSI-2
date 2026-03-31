'use client';

import { useState } from 'react';
import Link from 'next/link';
import { VisitsModal } from './VisitsModal';

export function VisitsCard() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="bg-white p-1 rounded-[2.5rem] border border-slate-100 shadow-[0_4px_30px_rgba(0,0,0,0.02)] h-[400px] relative overflow-hidden group">
         {/* Integrated "Lihat Semua" Button */}
         <div className="absolute top-8 right-8 z-20">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-slate-50 hover:bg-indigo-600 text-[10px] font-black text-slate-400 hover:text-white rounded-xl border border-slate-100 hover:border-indigo-600 transition-all shadow-sm flex items-center gap-2 group/btn active:scale-95"
            >
               Lihat Semua
               <svg className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
            </button>
         </div>

         <div className="w-full h-full border-2 border-dashed border-slate-100 rounded-[2.2rem] flex flex-col items-center justify-center text-center p-8 bg-slate-50/20">
            <div className="w-16 h-16 bg-white shadow-sm rounded-[1.5rem] flex items-center justify-center text-slate-300 mb-6 border border-slate-100 group-hover:scale-110 transition-transform duration-500 relative z-10 group-hover:bg-indigo-50 group-hover:text-indigo-400 group-hover:border-indigo-100">
               <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </div>
            <h4 className="text-slate-900 font-black text-lg tracking-tight relative z-10 transition-colors group-hover:text-indigo-900">Belum ada riwayat kunjungan</h4>
            <p className="text-slate-500 text-sm mt-2 max-w-[240px] leading-relaxed font-bold relative z-10 opacity-60">
              Laporan data kunjungan lapangan dari mobile akan tampil di sini.
            </p>
            
            <div className="mt-8 flex gap-2 relative z-10">
               <div className="w-2 h-2 rounded-full bg-slate-300 scale-100 group-hover:scale-125 transition-transform duration-200"></div>
               <div className="w-2 h-2 rounded-full bg-slate-200 scale-100 group-hover:scale-125 transition-transform duration-300"></div>
               <div className="w-2 h-2 rounded-full bg-slate-100 scale-100 group-hover:scale-125 transition-transform duration-500"></div>
            </div>
         </div>
      </div>

      <VisitsModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
}
