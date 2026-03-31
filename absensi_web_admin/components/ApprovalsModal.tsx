'use client';

import { useState } from 'react';
import Link from 'next/link';

interface ApprovalsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ApprovalsModal({ isOpen, onClose }: ApprovalsModalProps) {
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
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">MANAJEMEN IZIN</h2>
              <p className="text-xs text-slate-400 font-bold uppercase mt-1 tracking-widest">Laporan Bulanan Keseluruhan</p>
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
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-indigo-50/50 p-6 rounded-[2rem] border border-indigo-100/50 flex flex-col items-center text-center">
                 <p className="text-[10px] font-bold text-indigo-400 uppercase mb-2">Izin Libur</p>
                 <span className="text-3xl font-black text-indigo-600">0</span>
              </div>
              <div className="bg-orange-50/50 p-6 rounded-[2rem] border border-orange-100/50 flex flex-col items-center text-center">
                 <p className="text-[10px] font-bold text-orange-400 uppercase mb-2">Tukar Jadwal</p>
                 <span className="text-3xl font-black text-orange-600">0</span>
              </div>
              <div className="bg-emerald-50/50 p-6 rounded-[2rem] border border-emerald-100/50 flex flex-col items-center text-center">
                 <p className="text-[10px] font-bold text-emerald-400 uppercase mb-2">Cuti Tahunan</p>
                 <span className="text-3xl font-black text-emerald-600">0</span>
              </div>
           </div>

           <div className="bg-slate-50 border border-slate-100 rounded-[2.5rem] p-10 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-white rounded-[2rem] shadow-sm flex items-center justify-center text-slate-200 mb-6 border border-slate-100">
                 <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </div>
              <h3 className="text-xl font-bold text-slate-800">Tidak ada pengajuan izin bulan ini</h3>
              <p className="text-sm text-slate-400 mt-2 max-w-xs">Data permohonan izin dari aplikasi mobile akan muncul di sini secara rinci.</p>
           </div>
        </div>

      </div>
    </div>
  );
}
