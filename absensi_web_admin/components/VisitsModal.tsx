'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

interface Visit {
  id: string;
  userId: string;
  instansi: string;
  pic: string;
  kegiatan: string;
  kendala?: string;
  penyelesaian?: string;
  photos: string;
  additionalStaff?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
  user?: {
    name: string;
    jobRole?: string;
    avatar?: string;
  }
}

interface VisitsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VisitsModal({ isOpen, onClose }: VisitsModalProps) {
  const getFlattenedPhotos = (photosStr: string): string[] => {
    try {
      const data = JSON.parse(photosStr || '[]');
      if (Array.isArray(data)) return data; // Compatibility with old flat format
      
      // Handle new structured format
      let all: string[] = [];
      if (Array.isArray(data.masuk)) all = [...all, ...data.masuk];
      if (Array.isArray(data.keluar)) all = [...all, ...data.keluar];
      if (Array.isArray(data.documents)) {
        data.documents.forEach((doc: any) => {
          Object.values(doc).forEach((arr: any) => {
            if (Array.isArray(arr)) all = [...all, ...arr];
          });
        });
      }
      return all;
    } catch (e) {
      return [];
    }
  };

  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchVisits();
    }
  }, [isOpen]);

  const fetchVisits = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/visit');
      const data = await res.json();
      if (Array.isArray(data)) {
        setVisits(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = async (visit: Visit) => {
    let locationName = 'Wilayah Operasional';
    
    // Reverse Geocoding to get human readable address
    if (visit.latitude && visit.longitude) {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${visit.latitude}&lon=${visit.longitude}&zoom=10`);
        const data = await response.json();
        if (data.address) {
          const city = data.address.city || data.address.town || data.address.village || data.address.county || '';
          const state = data.address.state || '';
          locationName = city && state ? `${city}, ${state}` : city || state || 'Wilayah Operasional';
        }
      } catch (error) {
        console.error('Geocoding error:', error);
      }
    }

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      let photoHtml = '';
      try {
        const data = JSON.parse(visit.photos || '{}');
        const categoryMap: { [key: string]: string } = {
          masuk: 'DOKUMENTASI MASUK LOKASI',
          perangkat: 'DOKUMENTASI PERANGKAT / ALAT',
          cek: 'DOKUMENTASI PENGECEKKAN',
          perbaikan: 'DOKUMENTASI PERBAIKAN',
          progres: 'PROGRES PENGERJAAN',
          hasil: 'DOKUMENTASI HASIL PERBAIKAN',
          keluar: 'DOKUMENTASI KELUAR LOKASI'
        };

        const generatePhotoBox = (title: string, uri: string) => `
          <div class="photo-box">
            <div class="photo-title">${title}</div>
            <div class="photo-img-container">
              <img src="${uri}" />
            </div>
          </div>
        `;

        // Collate all photos with their titles
        let photoBoxes: string[] = [];
        if (data.masuk) data.masuk.forEach((u: string) => photoBoxes.push(generatePhotoBox(categoryMap.masuk, u)));
        
        if (Array.isArray(data.documents)) {
          data.documents.forEach((doc: any, dIdx: number) => {
            const prefix = data.documents.length > 1 ? `[DOK ${dIdx+1}] ` : '';
            ['perangkat', 'cek', 'perbaikan', 'progres', 'hasil'].forEach(key => {
              if (doc[key]) doc[key].forEach((u: string) => photoBoxes.push(generatePhotoBox(prefix + categoryMap[key], u)));
            });
          });
        }
        
        if (data.keluar) data.keluar.forEach((u: string) => photoBoxes.push(generatePhotoBox(categoryMap.keluar, u)));

        // Old format support
        if (photoBoxes.length === 0 && Array.isArray(data)) {
          (data as string[]).forEach((u: string, i: number) => photoBoxes.push(generatePhotoBox(`DOKUMENTASI #${i+1}`, u)));
        }

        // Ensure even number of boxes for a tidy 2-column grid
        if (photoBoxes.length > 0 && photoBoxes.length % 2 !== 0) {
          photoBoxes.push('<div class="photo-box empty-box"></div>');
        }

        photoHtml = photoBoxes.length > 0 
          ? `<div class="photos-grid">${photoBoxes.join('')}</div>`
          : '<div style="height: 100px; border: 1px solid #000; display: flex; align-items: center; justify-content: center; font-style: italic;">Tidak ada dokumentasi foto.</div>';
      } catch (e) {
        photoHtml = '<div style="color: #64748b; font-style: italic;">Gagal memuat dokumentasi foto.</div>';
      }

      const additionalStaffArr = visit.additionalStaff ? visit.additionalStaff.split(',') : [];
      const formattedDate = new Date(visit.createdAt).toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
      
      printWindow.document.write(`
        <html>
          <head>
            <title>BA-${visit.id.slice(-6).toUpperCase()}</title>
            <style>
              @page { size: A4; margin: 5mm; }
              * { box-sizing: border-box; }
              body { 
                font-family: 'Times New Roman', Times, serif; 
                color: #000; 
                line-height: 1.1;
                margin: 0;
                padding: 0;
                font-size: 10.5px;
              }
              .page-content {
                width: 100%;
                max-width: 194mm;
                margin: 0 auto;
                padding: 3mm;
                position: relative;
                min-height: 280mm;
              }
              .page-break { page-break-after: always; }
              
              .ba-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 2px double #000;
                padding-bottom: 6px;
                margin-bottom: 10px;
              }
              
              .ba-title-area { text-align: center; margin-bottom: 10px; }
              .ba-title { font-size: 14px; font-weight: bold; text-decoration: underline; margin: 0; }
              .ba-number { font-size: 9px; margin-top: 2px; }

              .ba-preamble { margin-bottom: 10px; text-align: justify; font-size: 10px; }
              
              .ba-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
              .ba-table th, .ba-table td { border: 1px solid #000; padding: 4px 6px; text-align: left; vertical-align: top; font-size: 10px; }
              .ba-table th { background-color: #f8fafc; width: 25%; font-weight: bold; }

              .section-label { font-size: 9.5px; font-weight: bold; margin-bottom: 4px; text-transform: uppercase; border-bottom: 1.5px solid #000; padding-bottom: 2px; }
              .content-box { padding: 6px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 10px; min-height: 40px; background: #fafafa; font-size: 10px; }
              
              /* Photos Grid (Tabular Column Layout) */
              .photos-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                width: 100%;
                border-top: 1px solid #000;
                border-left: 1px solid #000;
              }
              .photo-box {
                background: #fff;
                display: flex;
                flex-direction: column;
                break-inside: avoid;
                page-break-inside: avoid;
                border-right: 1px solid #000;
                border-bottom: 1px solid #000;
              }
              .empty-box {
                background: #fafafa;
                min-height: 180px;
              }
              .photo-title {
                font-family: sans-serif;
                font-size: 8.5px;
                font-weight: bold;
                text-align: center;
                padding: 6px;
                background: #f8fafc;
                border-bottom: 1px solid #000;
                text-transform: uppercase;
                color: #000;
              }
              .photo-img-container {
                height: 160px;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 5px;
                background: #fff;
              }
              .photo-img-container img {
                max-width: 100%;
                max-height: 100%;
                object-fit: contain;
              }
              
              .signature-area {
                margin-top: 15px;
                display: flex;
                justify-content: space-between;
                text-align: center;
              }
              .sig-block { 
                width: 48%;
                break-inside: avoid; 
                page-break-inside: avoid;
              }
              .sig-title { font-weight: bold; margin-bottom: 40px; font-size: 10px; }
              .sig-name { font-weight: bold; text-decoration: underline; font-size: 10px; }
              .sig-role { font-size: 9px; }

              .footer-info {
                position: absolute;
                bottom: 5px;
                left: 0;
                right: 0;
                font-size: 7px;
                color: #94a3b8;
                text-align: center;
                font-family: sans-serif;
              }
              .page-indicator { 
                position: absolute;
                bottom: 5px;
                right: 5px;
                font-size: 8px; 
                color: #cbd5e1; 
                font-family: sans-serif; 
              }
            </style>
          </head>
          <body>
            <div class="page-content page-break">
              <div class="ba-header">
                <img src="https://mns.nustech.co.id/assets/img/logonustech.png" style="height: 32px; width: auto;" />
                <span style="font-family: sans-serif; font-size: 22px; font-weight: 900; color: #2563eb;">NUSTECH</span>
              </div>

              <div class="ba-title-area">
                <h1 class="ba-title">BERITA ACARA KUNJUNGAN LAPANGAN</h1>
                <p class="ba-number">Nomor: ${visit.userId.slice(0, 4)}/BA-TECH/${new Date().getFullYear()}/${visit.id.slice(-6).toUpperCase()}</p>
              </div>

              <div class="ba-preamble">
                Pada hari ini <strong>${formattedDate}</strong>, telah dilakukan kunjungan lapangan dan pekerjaan teknis oleh tim <strong>PT. NUANSA TEKNOLOGI NUSANTARA</strong> pada lokasi pelanggan dengan rincian sebagai berikut:
              </div>

              <table class="ba-table">
                <tr><th>Instansi / Pelanggan</th><td><strong>${visit.instansi.toUpperCase()}</strong></td></tr>
                <tr><th>PIC / Pendamping</th><td>${visit.pic}</td></tr>
                <tr><th>Lokasi Kunjungan</th><td>${locationName.toUpperCase()}</td></tr>
                <tr><th>Waktu Pelaksanaan</th><td>${new Date(visit.createdAt).toLocaleTimeString('id-ID')} WITA (Selesai)</td></tr>
                <tr><th>Tim NUSTECH</th><td>1. ${visit.user?.name}${additionalStaffArr.length > 0 ? '<br/>' + additionalStaffArr.map((name, i) => `${i+2}. ${name.trim()}`).join('<br/>') : ''}</td></tr>
              </table>

              <div class="section-label">Aktivitas & Pekerjaan</div>
              <div class="content-box">${visit.kegiatan}</div>

              <div class="section-label">Hasil & Rekomendasi</div>
              <div class="content-box">
                <strong>Status Pekerjaan:</strong> SELESAI / TUNTAS<br/>
                <strong>Hasil Akhir:</strong> ${visit.penyelesaian || 'Selesai sesuai rencana.'}<br/>
                <strong>Catatan/Kendala:</strong> ${visit.kendala ? visit.kendala : 'NIHIL'}
              </div>
              
              <div class="page-indicator">Halaman 1 dari 2</div>
            </div>

            <div class="page-content">
              <div class="section-label" style="margin-bottom: 8px;">Lampiran Dokumentasi Lapangan</div>
              
              ${photoHtml}

              <div class="ba-preamble" style="margin-top: 15px; margin-bottom: 10px;">
                Demikian Berita Acara ini dibuat dengan sebenar-benarnya untuk digunakan sebagaimana mestinya. Seluruh pekerjaan telah diperiksa dan disetujui oleh pihak pelanggan tanpa ada keberatan di kemudian hari.
              </div>

              <div class="signature-area">
                <div class="sig-block">
                  <p class="sig-title">Pihak Pertama (NUSTECH),</p>
                  <p class="sig-name">${visit.user?.name.toUpperCase()}</p>
                  <p class="sig-role">Field Engineer</p>
                </div>
                <div class="sig-block">
                  <p class="sig-title">Pihak Kedua (Pelanggan),</p>
                  <p class="sig-name">${visit.pic.toUpperCase()}</p>
                  <p class="sig-role">PIC Lapangan</p>
                </div>
              </div>
              <div class="footer-info">Verified Digital Report ID: ${visit.id.toUpperCase()} • PT. NUANSA TEKNOLOGI NUSANTARA</div>
              <div class="page-indicator">Halaman 2 dari 2</div>
            </div>
            
            <script>
              window.onload = function() {
                setTimeout(() => { window.print(); window.close(); }, 500);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const filteredVisits = visits.filter(v => 
    v.instansi.toLowerCase().includes(searchQuery.toLowerCase()) || 
    v.user?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.pic.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-all duration-500"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="bg-[#f0f4f9] w-full max-w-7xl h-full max-h-[90vh] rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.4)] relative z-10 flex flex-col overflow-hidden border border-white/20 animate-in fade-in zoom-in slide-in-from-bottom-10 duration-500">
        
        {/* Header Section */}
        <div className="p-8 md:p-12 pb-6 bg-white/80 backdrop-blur-xl border-b border-slate-100/50 sticky top-0 z-20">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
               <div className="flex items-center gap-4 mb-2">
                  <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                  </div>
                  <div>
                     <h2 className="text-3xl font-black text-slate-900 tracking-tight leading-none">Monitoring Kunjungan</h2>
                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-2">Log Aktivitas Lapangan Seluruh Tim</p>
                  </div>
               </div>
            </div>

            {/* Search Bar */}
            <div className="relative w-full md:w-96 group">
               <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
               </div>
               <input 
                 type="text" 
                 placeholder="Cari Instansi, Staff, atau PIC..." 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="w-full bg-slate-100/50 border border-slate-200/60 rounded-3xl py-4 pl-14 pr-6 text-sm font-bold placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all shadow-inner"
               />
            </div>

            <button 
              onClick={onClose}
              className="absolute top-8 right-8 md:relative md:top-0 md:right-0 w-14 h-14 bg-white hover:bg-rose-50 border border-slate-100 hover:border-rose-100 rounded-2xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all shadow-sm active:scale-95 group"
            >
              <svg className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* Card Gallery Section */}
        <div className="flex-1 overflow-y-auto p-8 md:p-12 no-scrollbar bg-gradient-to-b from-transparent to-slate-100/30">
          {loading ? (
             <div className="h-full flex flex-col items-center justify-center gap-6">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
                <p className="text-slate-400 font-black text-xs tracking-widest uppercase">Menganalisis Data...</p>
             </div>
          ) : filteredVisits.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-20 bg-white/40 rounded-[4rem] border-2 border-dashed border-slate-200/60">
               <div className="w-32 h-32 bg-white rounded-full shadow-2xl flex items-center justify-center text-slate-200 mb-8 border border-slate-50">
                  <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
               </div>
               <h3 className="text-2xl font-black text-slate-800">Tidak Menemukan Hasil</h3>
               <p className="text-slate-500 mt-2 max-w-sm font-medium">Data kunjungan yang Anda cari tidak tersedia atau belum diinputkan oleh tim lapangan.</p>
               <button 
                 onClick={() => setSearchQuery('')}
                 className="mt-8 px-8 py-3 bg-blue-600 text-white rounded-2xl font-black text-[10px] tracking-widest uppercase hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
               >
                 Tampilkan Semua
               </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-10">
               {filteredVisits.map((visit) => {
                  const photos = getFlattenedPhotos(visit.photos);
                  const dateObj = new Date(visit.createdAt);
                  
                  return (
                    <div key={visit.id} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-[0_15px_40px_rgba(0,0,0,0.02)] hover:shadow-[0_40px_70px_rgba(0,0,0,0.08)] transition-all duration-500 overflow-hidden flex flex-col group">
                       {/* Card Header with Feature Image */}
                       <div className="relative h-48 bg-slate-100 overflow-hidden shrink-0">
                          {photos.length > 0 ? (
                             <img src={photos[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Visit Documentation" />
                          ) : (
                             <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-300">
                                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                             </div>
                          )}
                          <div className="absolute top-5 left-5">
                             <div className="bg-emerald-500 py-1.5 px-4 rounded-xl text-[9px] font-black text-white shadow-sm uppercase tracking-widest">
                                COMPLETED
                             </div>
                          </div>
                       </div>

                       {/* Card Body */}
                       <div className="p-8 flex-1 flex flex-col">
                          <div className="flex justify-between items-start mb-6">
                             <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-blue-600 overflow-hidden shrink-0">
                                   {visit.user?.avatar ? <img src={visit.user.avatar} className="w-full h-full object-cover" /> : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
                                </div>
                                <div className="min-w-0">
                                   <p className="text-[13px] font-black text-slate-800 truncate leading-none mb-1">{visit.user?.name}</p>
                                   <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Field Service</p>
                                </div>
                             </div>
                             <div className="text-right">
                                <p className="text-[10px] font-black text-slate-900 uppercase tracking-tighter">{format(dateObj, 'dd MMM yyyy')}</p>
                                <p className="text-[9px] font-bold text-blue-500 mt-0.5 uppercase">{format(dateObj, 'HH:mm')}</p>
                             </div>
                          </div>

                          <div className="space-y-4 mb-8 flex-1">
                             <div className="min-h-[50px]">
                                <label className="text-[8px] font-black text-slate-300 uppercase tracking-widest block mb-1">Lokasi Kunjungan</label>
                                <h4 className="text-lg font-black text-slate-800 leading-tight group-hover:text-blue-600 transition-colors uppercase truncate">{visit.instansi}</h4>
                             </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex gap-2 pt-6 border-t border-slate-50">
                             <button 
                               onClick={() => setSelectedVisit(visit)}
                               className="flex-1 bg-blue-50 hover:bg-blue-600 border border-blue-100 hover:border-blue-600 py-3 rounded-2xl text-[10px] font-black text-blue-600 hover:text-white uppercase tracking-widest transition-all shadow-sm"
                             >
                                DETAIL
                             </button>
                             <button 
                               onClick={() => handlePrint(visit)}
                               className="flex-1 bg-slate-50 hover:bg-slate-900 border border-slate-100 hover:border-slate-900 py-3 rounded-2xl text-[10px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-all shadow-sm"
                             >
                                CETAK
                             </button>
                          </div>
                       </div>
                    </div>
                  );
               })}
            </div>
          )}
        </div>
      </div>

      {/* DETAIL OVERLAY */}
      {selectedVisit && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-12 animate-in fade-in duration-300">
           <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xl" onClick={() => setSelectedVisit(null)} />
           <div className="bg-white w-full max-w-6xl h-full max-h-[85vh] rounded-[4rem] shadow-2xl relative z-10 flex flex-col overflow-hidden border border-white/20 animate-in zoom-in slide-in-from-bottom-20 duration-500">
              <div className="flex flex-col md:flex-row h-full">
                 {/* Left side: Photos & Basic Info */}
                 <div className="w-full md:w-[45%] bg-slate-900 relative">
                    <div className="absolute inset-0 overflow-y-auto p-12 no-scrollbar pb-32">
                       <p className="text-[10px] font-black text-white/50 uppercase tracking-[0.4em] mb-8">Dokumentasi Lapangan</p>
                       <div className="space-y-6">
                          {getFlattenedPhotos(selectedVisit.photos).map((photo: string, i: number) => (
                             <img key={i} src={photo} className="w-full rounded-[2.5rem] shadow-2xl border-4 border-white/10" alt={`Doc ${i+1}`} />
                          ))}
                          {getFlattenedPhotos(selectedVisit.photos).length === 0 && (
                            <div className="h-64 rounded-[2.5rem] bg-white/5 flex items-center justify-center text-white/20 border-2 border-dashed border-white/5">
                               <svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                            </div>
                          )}
                       </div>
                    </div>
                    {/* Floating Info Overlay */}
                    <div className="absolute bottom-10 left-10 right-10 p-8 bg-black/40 backdrop-blur-md rounded-[2.5rem] border border-white/10">
                       <div className="flex items-center gap-5">
                          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white shrink-0">
                             <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                          </div>
                          <div className="min-w-0">
                             <p className="text-[9px] font-black text-white/40 uppercase tracking-widest leading-none mb-1">PJ Kunjungan</p>
                             <h3 className="text-xl font-black text-white truncate">{selectedVisit.user?.name}</h3>
                          </div>
                       </div>
                    </div>
                 </div>

                 {/* Right side: Detailed Report Content */}
                 <div className="flex-1 bg-white flex flex-col relative">
                    <button 
                      onClick={() => setSelectedVisit(null)}
                      className="absolute top-10 right-10 w-12 h-12 bg-slate-100 hover:bg-rose-50 rounded-2xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all shadow-sm active:scale-95 group z-50"
                    >
                       <svg className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>

                    <div className="flex-1 overflow-y-auto p-12 md:p-16 no-scrollbar">
                       <div className="mb-12">
                          <p className="text-[11px] font-black text-blue-600 uppercase tracking-[0.5em] mb-4">Laporan Kunjungan Rinci</p>
                          <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-tight mb-4">{selectedVisit.instansi}</h2>
                          <div className="flex items-center gap-4">
                             <div className="px-4 py-2 bg-slate-100 rounded-xl text-[10px] font-black text-slate-500 uppercase tracking-widest shadow-sm">
                                {format(new Date(selectedVisit.createdAt), 'dd MMMM yyyy (HH:mm)', { locale: localeId })}
                             </div>
                             <div className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-emerald-100 shadow-sm shadow-emerald-500/5">Status: Selesai</div>
                          </div>
                       </div>

                       <div className="grid grid-cols-2 gap-8 mb-12">
                          {/* PIC info */}
                          <div className="p-8 bg-slate-50/80 rounded-[2.5rem] border border-slate-100/50">
                             <p className="text-[8px] font-black text-slate-400 underline decoration-blue-500 underline-offset-4 uppercase tracking-[0.2em] mb-6">Informasi PIC</p>
                             <div className="flex items-center gap-4 mb-3">
                                <span className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center text-blue-600 border border-slate-50">
                                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                </span>
                                <p className="text-xl font-black text-slate-800 tracking-tight">{selectedVisit.pic}</p>
                             </div>
                             <p className="text-[11px] font-bold text-slate-400 ml-1">Nama penanggung jawab di lokasi</p>
                          </div>

                          {/* Team info */}
                          <div className="p-8 bg-indigo-50/50 rounded-[2.5rem] border border-indigo-100/50">
                             <p className="text-[8px] font-black text-indigo-400 underline decoration-indigo-500 underline-offset-4 uppercase tracking-[0.2em] mb-6">Tim Pelaksana</p>
                             <div className="flex items-center gap-4 mb-3 text-indigo-600">
                                <span className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center border border-indigo-50">
                                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                                </span>
                                <p className="text-xl font-black text-slate-800 tracking-tight">
                                   {selectedVisit.additionalStaff ? `${selectedVisit.additionalStaff.split(',').length + 1} Personil` : 'Mandiri'}
                                </p>
                             </div>
                             <div className="flex flex-wrap gap-2">
                                <span className="px-3 py-1 bg-white/60 rounded-lg text-[9px] font-black text-indigo-600 uppercase border border-indigo-100/50">{selectedVisit.user?.name} (PJ)</span>
                                {selectedVisit.additionalStaff?.split(',').map((name, i) => (
                                   <span key={i} className="px-3 py-1 bg-white/60 rounded-lg text-[9px] font-black text-slate-500 uppercase border border-slate-100">{name.trim()}</span>
                                ))}
                             </div>
                          </div>
                       </div>

                       {/* Location Section */}
                       {selectedVisit.latitude && selectedVisit.longitude && (
                          <div className="mb-12 p-10 bg-amber-50/50 rounded-[3rem] border border-amber-100/50 relative overflow-hidden group">
                             <div className="absolute top-0 right-0 p-8 text-amber-100 group-hover:text-amber-200 transition-colors">
                                <svg className="w-32 h-32" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
                             </div>
                             <div className="relative z-10">
                                <p className="text-[8px] font-black text-amber-500 underline decoration-amber-500 underline-offset-4 uppercase tracking-[0.2em] mb-6">Verifikasi Titik Lokasi</p>
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                                   <div>
                                      <div className="flex items-center gap-4 mb-2">
                                         <span className="text-3xl font-black text-slate-800 tracking-tighter">KOORDINAT GPS</span>
                                      </div>
                                      <p className="text-sm font-bold text-slate-500">
                                         Latitude: <span className="text-slate-800">{selectedVisit.latitude.toFixed(7)}</span> • 
                                         Longitude: <span className="text-slate-800">{selectedVisit.longitude.toFixed(7)}</span>
                                      </p>
                                   </div>
                                   <a 
                                     href={`https://www.google.com/maps?q=${selectedVisit.latitude},${selectedVisit.longitude}`}
                                     target="_blank"
                                     className="bg-amber-500 hover:bg-amber-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-amber-500/20 active:scale-95 transition-all inline-flex items-center gap-3"
                                   >
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                      Lihat Lokasi di Maps
                                   </a>
                                </div>
                             </div>
                          </div>
                       )}

                       <div className="space-y-12">
                          <div>
                             <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] mb-4 ml-1">Deskripsi Kegiatan Lapangan</p>
                             <div className="p-10 bg-slate-50/50 rounded-[3rem] border border-slate-100 shadow-inner">
                                <p className="text-xl font-bold text-slate-700 leading-relaxed italic">"{selectedVisit.kegiatan}"</p>
                             </div>
                          </div>

                          <div className="grid grid-cols-2 gap-10">
                             <div>
                                <p className="text-[10px] font-black text-rose-300 uppercase tracking-[0.3em] mb-4 ml-1">Analisis Kendala</p>
                                <div className="p-8 bg-rose-50/30 rounded-[2.5rem] border border-rose-100 min-h-[140px]">
                                   <p className="text-[15px] font-bold text-slate-600 leading-relaxed">{selectedVisit.kendala || 'Tidak ada kendala yang dilaporkan.'}</p>
                                </div>
                             </div>
                             <div>
                                <p className="text-[10px] font-black text-emerald-300 uppercase tracking-[0.3em] mb-4 ml-1">Hasil & Penyelesaian</p>
                                <div className="p-8 bg-emerald-50/30 rounded-[2.5rem] border border-emerald-100 min-h-[140px]">
                                   <p className="text-[15px] font-bold text-slate-600 leading-relaxed">{selectedVisit.penyelesaian || 'Kunjungan berjalan sesuai rencana.'}</p>
                                </div>
                             </div>
                          </div>
                       </div>

                       <div className="mt-20 pt-10 border-t border-slate-100 flex items-center justify-between">
                          <button 
                            onClick={() => handlePrint(selectedVisit)}
                            className="bg-slate-900 text-white px-10 py-5 rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-900/20 active:scale-95 transition-all flex items-center gap-3"
                          >
                             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 012-2H7a2 2 0 012 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                             Cetak Laporan Lengkap
                          </button>
                          <div className="text-right">
                             <p className="text-[10px] font-black text-slate-300 uppercase italic">Digital Report ID: {selectedVisit.id.slice(-8)}</p>
                             <p className="text-[9px] font-bold text-blue-400 mt-0.5">TERVERIFIKASI SISTEM NUSTECH</p>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}

