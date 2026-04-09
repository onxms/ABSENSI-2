'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';

interface ApprovalsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ApprovalsModal({ isOpen, onClose }: ApprovalsModalProps) {
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchLeaves();
    }
  }, [isOpen]);

  const fetchLeaves = async () => {
    setLoading(true);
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

  const handleAction = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      const res = await fetch(`/api/leave/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setSelectedLeave(null); // Close detail after action
        fetchLeaves();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus pengajuan ini secara permanen?')) return;
    try {
      const res = await fetch(`/api/leave/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setSelectedLeave(null);
        fetchLeaves();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  const pendingCount = leaves.filter(l => l.status === 'PENDING').length;
  const sickCount = leaves.filter(l => l.type === 'SICK' || l.type === 'Sakit').length;
  const leaveCount = leaves.filter(l => l.type === 'LEAVE' || l.type === 'Cuti').length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="bg-white w-full max-w-6xl max-h-[95vh] rounded-[3rem] shadow-2xl relative z-10 flex flex-col overflow-hidden border border-white/20 animate-in fade-in zoom-in duration-300">
        {/* Header */}
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
           <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">MANAJEMEN IZIN</h2>
              <p className="text-xs text-slate-400 font-bold uppercase mt-1 tracking-widest">
                {pendingCount} Permohonan Tertunda
              </p>
           </div>
           <button 
             onClick={onClose}
             className="w-12 h-12 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-white rounded-2xl transition-all border border-transparent hover:border-slate-100"
           >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
           </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-10 bg-slate-50/10 flex flex-col lg:flex-row gap-10">
           
           {/* Left Side: List */}
           <div className="flex-1 space-y-4">
              <div className="px-2 mb-6">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Daftar Permohonan</h3>
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-900 mb-4" />
                  <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Memuat Data...</p>
                </div>
              ) : leaves.length > 0 ? (
                leaves.map((l) => (
                  <div 
                    key={l.id} 
                    onClick={() => setSelectedLeave(l)}
                    className={`p-6 rounded-[2rem] border transition-all cursor-pointer ${
                      selectedLeave?.id === l.id 
                        ? 'bg-indigo-600 border-indigo-600 shadow-xl shadow-indigo-600/20 translate-x-3' 
                        : 'bg-white border-slate-100 shadow-sm hover:shadow-md'
                    } flex items-center justify-between group`}
                  >
                    <div className="flex items-center gap-5">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold overflow-hidden border ${
                        selectedLeave?.id === l.id ? 'bg-white/20 border-white/20 text-white' : 'bg-indigo-50 border-indigo-100 text-indigo-600'
                      }`}>
                        {l.user.avatar ? (
                          <img src={l.user.avatar} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-lg uppercase">{l.user.name.charAt(0)}</span>
                        )}
                      </div>
                      <div>
                        <h4 className={`font-black tracking-tight ${selectedLeave?.id === l.id ? 'text-white' : 'text-slate-800'}`}>
                          {l.user.name}
                        </h4>
                        <p className={`text-[11px] font-bold uppercase mt-0.5 ${selectedLeave?.id === l.id ? 'text-indigo-100' : 'text-slate-400'}`}>
                          {l.type === 'SICK' ? 'Sakit' : l.type === 'LEAVE' ? 'Cuti' : 'Izin'} • {format(new Date(l.startDate), 'dd MMM')}
                        </p>
                      </div>
                    </div>
                    <div className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                      l.status === 'PENDING' ? (selectedLeave?.id === l.id ? 'bg-white/20 text-white' : 'bg-orange-50 text-orange-500') :
                      l.status === 'APPROVED' ? (selectedLeave?.id === l.id ? 'bg-emerald-400 text-white' : 'bg-emerald-50 text-emerald-500') :
                      (selectedLeave?.id === l.id ? 'bg-rose-400 text-white' : 'bg-rose-50 text-rose-500')
                    }`}>
                      {l.status}
                    </div>
                  </div>
                ))
              ) : (
                <div className="bg-white/50 border border-dashed border-slate-200 rounded-[2.5rem] p-12 text-center">
                  <p className="text-slate-400 font-bold text-sm">Tidak ada data permohonan</p>
                </div>
              )}
           </div>

           {/* Right Side: Detail & Action */}
           <div className="w-full lg:w-[400px]">
              <div className="sticky top-0">
                 {selectedLeave ? (
                   <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-xl shadow-slate-200/50 animate-in slide-in-from-right-4 duration-300">
                      <div className="flex flex-col items-center text-center mb-8">
                         <div className="w-24 h-24 rounded-[2rem] bg-slate-50 border border-slate-100 p-1 mb-4 shadow-sm">
                            <div className="w-full h-full rounded-[1.7rem] bg-indigo-50 border border-indigo-100 flex items-center justify-center overflow-hidden">
                               {selectedLeave.user.avatar ? (
                                 <img src={selectedLeave.user.avatar} className="w-full h-full object-cover" />
                               ) : (
                                 <span className="text-3xl font-black text-indigo-600 uppercase">{selectedLeave.user.name.charAt(0)}</span>
                               )}
                            </div>
                         </div>
                         <h3 className="text-xl font-black text-slate-800">{selectedLeave.user.name}</h3>
                         <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">{selectedLeave.user.department}</p>
                      </div>

                      <div className="space-y-6 mb-10">
                         <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Isi Pengajuan / Alasan</p>
                            <p className="text-slate-700 text-sm font-medium leading-relaxed italic">
                               "{selectedLeave.reason}"
                            </p>
                         </div>

                         <div className="flex gap-4">
                            <div className="flex-1">
                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Mulai</p>
                               <p className="text-sm font-bold text-slate-800">{format(new Date(selectedLeave.startDate), 'dd MMM yyyy')}</p>
                            </div>
                            <div className="flex-1">
                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Sampai</p>
                               <p className="text-sm font-bold text-slate-800">{format(new Date(selectedLeave.endDate), 'dd MMM yyyy')}</p>
                            </div>
                         </div>

                         {selectedLeave.attachment && (
                            <div>
                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Dokumen Bukti</p>
                               <a 
                                 href={selectedLeave.attachment} 
                                 target="_blank"
                                 className="flex items-center gap-3 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl group/link hover:bg-indigo-600 transition-all shadow-sm"
                               >
                                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm border border-indigo-50 group-hover/link:rotate-12 transition-transform">
                                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                                  </div>
                                  <div className="flex-1">
                                     <p className="text-[11px] font-black group-hover/link:text-white transition-colors">LIHAT DOKUMEN</p>
                                     <p className="text-[9px] font-bold text-slate-400 group-hover/link:text-indigo-100 transition-colors uppercase">Tap untuk membuka file</p>
                                  </div>
                               </a>
                            </div>
                         )}
                      </div>

                      {selectedLeave.status === 'PENDING' ? (
                         <div className="flex flex-col gap-3">
                            <button 
                              onClick={() => handleAction(selectedLeave.id, 'APPROVED')}
                              className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] text-sm font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all hover:-translate-y-1 active:scale-95"
                            >
                               Setujui Izin
                            </button>
                            <button 
                              onClick={() => handleAction(selectedLeave.id, 'REJECTED')}
                              className="w-full py-5 bg-white border-2 border-rose-100 hover:border-rose-500 text-rose-500 rounded-[2rem] text-sm font-black uppercase tracking-[0.2em] transition-all hover:bg-rose-50"
                            >
                               Tolak Izin
                            </button>
                            <button 
                              onClick={() => handleDelete(selectedLeave.id)}
                              className="w-full py-4 text-rose-300 hover:text-rose-600 text-[10px] font-black uppercase tracking-[0.2em] transition-colors"
                            >
                               Hapus Pengajuan
                            </button>
                         </div>
                      ) : (
                         <div className="flex flex-col items-center gap-4">
                            <div className={`w-full py-4 rounded-[2rem] text-center border font-black text-xs uppercase tracking-widest ${
                               selectedLeave.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'
                            }`}>
                               Keputusan: {selectedLeave.status}
                            </div>
                            <button 
                              onClick={() => handleDelete(selectedLeave.id)}
                              className="text-slate-300 hover:text-rose-500 text-[10px] font-black uppercase tracking-widest transition-colors"
                            >
                               Hapus Teratipan / Histori
                            </button>
                         </div>
                      )}
                   </div>
                 ) : (
                   <div className="bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-[3rem] p-12 flex flex-col items-center justify-center text-center opacity-60">
                      <div className="w-20 h-20 bg-white rounded-[2rem] flex items-center justify-center text-slate-200 mb-6">
                         <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      </div>
                      <p className="text-sm font-bold text-slate-400 leading-relaxed uppercase tracking-widest">
                         Pilih permohonan<br/>untuk melihat detail
                      </p>
                   </div>
                 )}
              </div>
           </div>
        </div>

      </div>
    </div>
  );
}
