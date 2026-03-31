'use client';

import { useState } from 'react';

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type NotificationCategory = 'ALL' | 'LEAVE' | 'WORK' | 'LATE' | 'SWAP';

interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  description: string;
  time: string;
  user: {
    name: string;
    avatar?: string;
    initials: string;
    color: string;
  };
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'READ';
}

export function NotificationModal({ isOpen, onClose }: NotificationModalProps) {
  const notifications: NotificationItem[] = [
    {
      id: '1',
      category: 'LEAVE',
      title: 'Pengajuan Izin Sakit',
      description: 'Budi Santoso mengajukan izin sakit untuk 2 hari kedepan.',
      time: '2 menit yang lalu',
      user: { name: 'Budi Santoso', initials: 'BS', color: 'bg-rose-500' },
      status: 'PENDING'
    },
    {
      id: '2',
      category: 'WORK',
      title: 'Laporan Pekerjaan Baru',
      description: 'Siti Aminah telah mengunggah laporan kunjungan lapangan hari ini.',
      time: '15 menit yang lalu',
      user: { name: 'Siti Aminah', initials: 'SA', color: 'bg-amber-500' },
      status: 'READ'
    },
    {
      id: '3',
      category: 'LATE',
      title: 'Keterlambatan Masuk',
      description: 'Andi Wijaya terlambat 45 menit pada shift pagi.',
      time: '1 jam yang lalu',
      user: { name: 'Andi Wijaya', initials: 'AW', color: 'bg-slate-800' },
      status: 'PENDING'
    },
    {
      id: '4',
      category: 'SWAP',
      title: 'Permintaan Tukar Jadwal',
      description: 'Rina Pratama mengajukan tukar shift dengan Nata Nael. Menunggu konfirmasi dari Nata Nael.',
      time: '3 jam yang lalu',
      user: { name: 'Rina Pratama', initials: 'RP', color: 'bg-indigo-600' }
    },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-700"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="bg-white/90 backdrop-blur-xl w-full max-w-lg h-[650px] rounded-[3rem] shadow-[0_30px_70px_rgba(0,0,0,0.2)] relative z-10 flex flex-col overflow-hidden animate-in fade-in zoom-in duration-500 border border-white/50">
        
        {/* Header Section */}
        <div className="p-10 pb-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                Notifikasi
                <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">4 Baru</span>
              </h2>
              <p className="text-sm text-slate-500 font-medium mt-1">Aktivitas terbaru dari tim Anda.</p>
            </div>
            <button 
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-all active:scale-90"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content Section - Scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-3 no-scrollbar">
          {notifications.map((noti) => (
            <div 
              key={noti.id}
              className="group p-6 rounded-[2.5rem] bg-white border border-slate-100 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-500/5 transition-all cursor-pointer relative overflow-hidden"
            >
              <div className="flex gap-5">
                {/* Avatar */}
                <div className={`w-12 h-12 rounded-2xl ${noti.user.color} flex items-center justify-center text-white font-bold text-sm shadow-inner shrink-0 group-hover:scale-110 transition-transform duration-500`}>
                  {noti.user.initials}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1 gap-2">
                    <h4 className="text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors uppercase tracking-tight truncate">
                      {noti.title}
                    </h4>
                    <span className="text-[9px] font-bold text-slate-400 uppercase shrink-0 mt-1">{noti.time}</span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed pr-2">
                    {noti.description}
                  </p>

                  {/* Quick Action */}
                  <div className="flex gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
                    <button className="px-5 py-2.5 bg-indigo-600 text-[10px] font-black text-white rounded-xl shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all uppercase tracking-widest">
                      Detail
                    </button>
                    {noti.status === 'PENDING' && (
                      <button className="px-5 py-2.5 bg-emerald-50 text-[10px] font-black text-emerald-600 rounded-xl hover:bg-emerald-500 hover:text-white transition-all uppercase tracking-widest border border-emerald-100/50">
                        Setujui
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Tag Category */}
              <div className={`absolute top-0 right-10 transform -translate-y-full group-hover:translate-y-0 transition-transform duration-500 py-1 px-3 rounded-b-xl text-[8px] font-black text-white uppercase tracking-[0.15em] ${
                noti.category === 'LEAVE' ? 'bg-rose-500' :
                noti.category === 'WORK' ? 'bg-amber-500' :
                noti.category === 'LATE' ? 'bg-slate-800' :
                'bg-indigo-600'
              }`}>
                {noti.category}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-slate-50 bg-slate-50/30">
           <button className="w-full py-4 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-indigo-600 transition-colors">
              Tandai Semua Telah Dibaca
           </button>
        </div>
      </div>
    </div>
  );
}


function NotificationIcon({ category, className }: { category: NotificationCategory, className: string }) {
  if (category === 'LEAVE') return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
  if (category === 'WORK') return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
  if (category === 'LATE') return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
  if (category === 'SWAP') return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>;
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>;
}
