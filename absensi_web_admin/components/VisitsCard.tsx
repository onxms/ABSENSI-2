'use client';

import { useEffect, useState } from 'react';
import { VisitsModal } from './VisitsModal';

interface Visit {
  id: string;
  instansi: string;
  createdAt: string;
  user?: { name: string };
}

export function VisitsCard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [latestVisits, setLatestVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const res = await fetch('/api/visit');
        const data = await res.json();
        if (Array.isArray(data)) {
          setLatestVisits(data.slice(0, 3));
        }
      } catch (e) {
      } finally {
        setLoading(false);
      }
    };
    fetchLatest();
    const interval = setInterval(fetchLatest, 60000); // 1 min
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-[0_4px_30px_rgba(0,0,0,0.02)] h-[400px] relative overflow-hidden group flex flex-col">
         <div className="flex justify-between items-center mb-8 relative z-10">
            <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest">Aktivitas Terkini</h4>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="text-[10px] font-black text-blue-600 hover:text-blue-700 uppercase tracking-widest transition-colors"
            >
               Lihat Semua
            </button>
         </div>

         <div className="flex-1 relative z-10">
            {loading ? (
               <div className="h-full flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin" />
               </div>
            ) : latestVisits.length === 0 ? (
               <div className="h-full border-2 border-dashed border-slate-100 rounded-[2rem] flex flex-col items-center justify-center text-center p-6 bg-slate-50/20">
                  <div className="w-12 h-12 bg-white shadow-sm rounded-xl flex items-center justify-center text-slate-300 mb-4 border border-slate-100 group-hover:bg-blue-50 group-hover:text-blue-400 transition-all">
                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  </div>
                  <p className="text-slate-400 text-xs font-bold leading-relaxed px-4">Belum ada riwayat kunjungan lapangan yang dilaporkan.</p>
               </div>
            ) : (
               <div className="space-y-4">
                  {latestVisits.map((visit) => (
                     <div key={visit.id} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50/50 border border-slate-100/50 hover:bg-blue-50/30 hover:border-blue-100 transition-all cursor-pointer group/item">
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-blue-500 group-hover/item:scale-110 transition-transform shadow-sm">
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                        </div>
                        <div className="flex-1 min-w-0">
                           <p className="text-[13px] font-black text-slate-800 truncate leading-none mb-1.5">{visit.instansi}</p>
                           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{visit.user?.name}</p>
                        </div>
                        <div className="text-right">
                           <p className="text-[9px] font-black text-slate-300 uppercase tracking-tighter">{new Date(visit.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</p>
                           <p className="text-[9px] font-bold text-blue-500 uppercase tracking-tighter mt-1">{new Date(visit.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                     </div>
                  ))}
               </div>
            )}
         </div>
         
         <div className="mt-6 flex justify-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
            <div className="w-1 h-1 rounded-full bg-blue-500 w-4"></div>
         </div>
      </div>

      <VisitsModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
}

