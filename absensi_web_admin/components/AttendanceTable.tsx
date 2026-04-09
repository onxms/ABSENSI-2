"use client";

import React, { useState } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { X, AlertCircle } from 'lucide-react';

export function AttendanceTable({ attendances }: { attendances: any[] }) {
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string, title: string } | null>(null);

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50/50">
              <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest pl-12">Karyawan</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tanggal</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Check In</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Check Out</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Lokasi Terakhir</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right pr-12">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50/50">
            {attendances.length > 0 ? attendances.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/40 transition-colors group">
                <td className="px-10 py-6 pl-12">
                  <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-slate-200 to-slate-100 border-2 border-white shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden font-bold text-slate-400">
                        {item.user.avatar ? <img src={item.user.avatar} className="w-full h-full object-cover" /> : item.user.name[0]}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#1e293b] leading-none mb-1">{item.user.name}</p>
                        <p className="text-[10px] text-slate-400 font-medium tracking-tight uppercase">{item.user.jobRole || 'Staff Karyawan'}</p>
                      </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                   <p className="text-xs font-black text-slate-600 uppercase tracking-tighter">{format(new Date(item.date), 'dd MMM yyyy', { locale: id })}</p>
                </td>
                <td className="px-8 py-6">
                   <div className="flex flex-col items-center">
                      <p className="text-sm font-black text-slate-700 leading-none mb-1">{format(new Date(item.checkInTime), 'HH:mm', { locale: id })} WIB</p>
                      <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                        item.checkInStatus === 'ON_TIME' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'
                      }`}>
                        {item.checkInStatus === 'ON_TIME' ? 'TEPAT WAKTU' : 'TERLAMBAT'}
                      </div>
                   </div>
                </td>
                <td className="px-8 py-6">
                   <div className="flex flex-col items-center">
                      {item.checkOutTime ? (
                        <>
                          <p className="text-sm font-black text-blue-900 leading-none mb-1">{format(new Date(item.checkOutTime), 'HH:mm', { locale: id })} WIB</p>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Selesai</span>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-100 rounded-lg">
                           <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-pulse"></div>
                           <span className="text-[9px] font-black text-slate-300 uppercase italic">Aktif</span>
                        </div>
                      )}
                   </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                      <p className="text-[11px] font-medium text-slate-500 max-w-[150px] truncate leading-tight">
                        {item.checkOutLocation || item.checkInLocation || 'Markas Besar Nustech'}
                      </p>
                  </div>
                </td>
                <td className="px-8 py-6 text-right pr-12">
                   <div className="flex justify-end gap-1">
                      <button 
                        onClick={() => setSelectedPhoto({ url: item.checkInPhoto, title: `Check In - ${item.user.name}` })}
                        className="w-10 h-10 flex items-center justify-center bg-slate-50 hover:bg-blue-50 text-slate-300 hover:text-blue-600 rounded-xl transition-all border border-transparent hover:border-blue-100"
                        title="View Check-In Photo"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
                      </button>
                      {item.checkOutPhoto && (
                        <button 
                          onClick={() => setSelectedPhoto({ url: item.checkOutPhoto, title: `Check Out - ${item.user.name}` })}
                          className="w-10 h-10 flex items-center justify-center bg-slate-50 hover:bg-indigo-50 text-slate-300 hover:text-indigo-600 rounded-xl transition-all border border-transparent hover:border-indigo-100"
                          title="View Check-Out Photo"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
                        </button>
                      )}
                   </div>
                </td>
              </tr>
            )) : (
              <tr>
                  <td colSpan={6} className="px-10 py-32">
                    <div className="flex flex-col items-center justify-center text-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-[2rem] flex items-center justify-center text-slate-200 mb-6">
                           <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <h3 className="text-xl font-bold text-slate-400">Belum Ada Presensi</h3>
                        <p className="text-sm text-slate-300 mt-2 font-medium">Data kehadiran hari ini belum tersedia.</p>
                    </div>
                  </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedPhoto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/90 backdrop-blur-md transition-opacity"
            onClick={() => setSelectedPhoto(null)}
          />
          
          <div className="bg-white rounded-[3.5rem] w-full max-w-lg shadow-[0_30px_100px_rgba(0,0,0,0.5)] relative animate-in zoom-in-95 duration-300 flex flex-col items-center overflow-hidden">
            {/* Header / Close Button */}
            <div className="absolute top-6 right-6 z-50">
               <button 
                 onClick={() => setSelectedPhoto(null)}
                 className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white hover:bg-rose-500 hover:scale-110 transition-all border border-white/20"
               >
                 <X size={24} />
               </button>
            </div>

            {/* Title Section */}
            <div className="w-full p-8 pb-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Photo Preview</p>
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">{selectedPhoto.title}</h3>
            </div>
            
            <div className="w-full px-8 pb-8 flex-1">
              <div className="relative w-full aspect-[3/4] bg-slate-100 rounded-[2.5rem] overflow-hidden border-2 border-slate-50 shadow-inner group">
                {selectedPhoto.url && !selectedPhoto.url.startsWith('file://') ? (
                  <img src={selectedPhoto.url} className="w-full h-full object-cover" alt="Attendance" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-10 text-center">
                     <AlertCircle className="w-20 h-20 mb-4 opacity-20" size={80} />
                     <p className="text-xs font-black uppercase tracking-widest">Foto tidak tersedia di server</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              </div>
            </div>

            <div className="w-full p-8 pt-0 flex gap-4">
               <button 
                onClick={() => setSelectedPhoto(null)}
                className="flex-1 bg-slate-100 text-slate-600 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95"
               >
                Kembali
               </button>
               <button 
                onClick={() => setSelectedPhoto(null)}
                className="flex-[2] bg-blue-600 text-white py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all active:scale-95"
               >
                Selesai Lihat
               </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
