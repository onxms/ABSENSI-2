'use client';

import { useState } from 'react';

interface VisitsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VisitsModal({ isOpen, onClose }: VisitsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[3rem] shadow-2xl relative z-10 flex flex-col overflow-hidden border border-white/20 animate-in fade-in zoom-in duration-300">
        {/* Header */}
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
           <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight underline decoration-indigo-500 decoration-4 underline-offset-4">LOG KUNJUNGAN</h2>
              <p className="text-xs text-slate-400 font-bold uppercase mt-1 tracking-widest">Daftar Kunjungan Kerja Bulanan</p>
           </div>
           <button 
             onClick={onClose}
             className="w-12 h-12 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-white rounded-2xl transition-all border border-transparent hover:border-slate-100"
           >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
           </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
           <div className="bg-slate-50 border border-slate-100 rounded-[2.5rem] p-12 flex flex-col items-center justify-center text-center">
              <div className="w-24 h-24 bg-white rounded-[2.5rem] shadow-sm flex items-center justify-center text-indigo-400 mb-8 border border-slate-100 relative group cursor-pointer">
                 <div className="absolute inset-0 bg-indigo-50 rounded-[2.5rem] scale-90 opacity-0 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300"></div>
                 <svg className="w-10 h-10 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
              </div>
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">Belum ada laporan kunjungan</h3>
              <p className="text-sm text-slate-400 mt-3 max-w-sm leading-relaxed">Seluruh data kunjungan lapangan karyawan yang dilaporkan melalui GPS akan tampil secara rinci di bagian ini.</p>
              
              <div className="mt-10 flex flex-wrap justify-center gap-3">
                 <div className="px-5 py-2.5 bg-white rounded-xl border border-slate-200 text-xs font-bold text-slate-400 tracking-tight flex items-center gap-2">
                    <span className="w-2 h-2 bg-slate-300 rounded-full"></span>
                    Scheduled
                 </div>
                 <div className="px-5 py-2.5 bg-white rounded-xl border border-slate-200 text-xs font-bold text-slate-400 tracking-tight flex items-center gap-2">
                    <span className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></span>
                    On Progress
                 </div>
                 <div className="px-5 py-2.5 bg-white rounded-xl border border-slate-200 text-xs font-bold text-slate-400 tracking-tight flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full"></span>
                    Completed
                 </div>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
}
