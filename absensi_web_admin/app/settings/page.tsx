'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';

interface UserDevice {
  id: string;
  name: string;
  email: string;
  deviceId: string | null;
  jobRole: string | null;
  department: string;
  avatar: string | null;
}

export default function SettingsPage() {
  const [users, setUsers] = useState<UserDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isResetting, setIsResetting] = useState<string | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [selectedUserForReg, setSelectedUserForReg] = useState<UserDevice | null>(null);
  const [manualDeviceId, setManualDeviceId] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/settings/devices');
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetDevice = async (userId: string) => {
    if (!confirm('Apakah Anda yakin ingin meriset tautan perangkat untuk karyawan ini? Karyawan harus mendaftar ulang perangkat dan verifikasi wajah.')) {
      return;
    }

    setIsResetting(userId);
    try {
      const res = await fetch('/api/settings/devices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, deviceId: null }),
      });

      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, deviceId: null } : u));
      } else {
        alert('Gagal meriset perangkat.');
      }
    } catch (error) {
      alert('Terjadi kesalahan jaringan.');
    } finally {
      setIsResetting(null);
    }
  };

  const handleManualRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForReg || !manualDeviceId) return;

    setIsResetting(selectedUserForReg.id);
    try {
      const res = await fetch('/api/settings/devices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: selectedUserForReg.id, deviceId: manualDeviceId }),
      });

      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === selectedUserForReg.id ? { ...u, deviceId: manualDeviceId } : u));
        setIsRegisterModalOpen(false);
        setManualDeviceId('');
      } else {
        alert('Gagal mendaftarkan perangkat.');
      }
    } catch (error) {
      alert('Terjadi kesalahan jaringan.');
    } finally {
      setIsResetting(null);
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.deviceId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen font-outfit">Memuat data keamanan...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20 relative font-outfit">
      <Header />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Pengaturan Keamanan</h1>
          <p className="text-slate-500 font-medium font-outfit">Manajemen otorisasi perangkat dan binding karyawan.</p>
        </div>

        <div className="flex gap-4">
            <button 
              onClick={() => {
                setSelectedUserForReg(null);
                setIsRegisterModalOpen(true);
              }}
              className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-slate-900/20 hover:bg-slate-800 active:scale-95 transition-all flex items-center gap-2"
            >
               <span className="text-xl">+</span> Daftarkan Device
            </button>
            <div className="px-6 py-3 bg-blue-50 text-blue-600 rounded-2xl font-black text-xs uppercase tracking-widest border border-blue-100 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Device Binding Active
            </div>
        </div>
      </div>

      {/* Manual Registration Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setIsRegisterModalOpen(false)} />
           <div className="relative bg-white w-full max-w-lg rounded-[3rem] p-10 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-500">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Daftarkan Perangkat Baru</h2>
                  <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest leading-relaxed">Hubungkan Device ID ke Karyawan Secara Manual.</p>
                </div>
                <button onClick={() => setIsRegisterModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-all text-slate-300 hover:text-slate-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>

              <form onSubmit={handleManualRegister} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Pilih Karyawan</label>
                  <select 
                    required
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    value={selectedUserForReg?.id || ''}
                    onChange={(e) => {
                      const u = users.find(u => u.id === e.target.value);
                      setSelectedUserForReg(u || null);
                    }}
                  >
                    <option value="">-- Cari Nama Karyawan --</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.department}) {u.deviceId ? '✓ LINKED' : ''}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unique Device ID (UUID/IMEI)</label>
                  <input 
                    required
                    type="text" 
                    placeholder="Contoh: 8329-3921-4921-XXXX"
                    value={manualDeviceId}
                    onChange={(e) => setManualDeviceId(e.target.value.toUpperCase())}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-mono font-bold text-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                  />
                  <div className="flex gap-2 items-center px-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <p className="text-[9px] font-black text-amber-500 uppercase">Input manual akan menimpa ID lama jika sudah ada.</p>
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsRegisterModalOpen(false)}
                    className="flex-1 py-4 bg-slate-50 text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all font-outfit"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    disabled={isResetting !== null}
                    className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {isResetting !== null ? 'MEMPROSES...' : 'AKTIFKAN BINDING'}
                  </button>
                </div>
              </form>
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-6">
             <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm transition-all hover:shadow-md">
                <h3 className="text-lg font-black text-slate-800 uppercase mb-4 tracking-tight">Tentang Device Binding</h3>
                <p className="text-sm text-slate-500 leading-relaxed font-medium mb-6">
                  Setiap karyawan memiliki batasan **1 perangkat** terdaftar untuk melakukan absensi. Ini mencegah kecurangan absensi menggunakan banyak ponsel.
                </p>
                <div className="space-y-4">
                   <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl">
                      <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm font-bold">1</div>
                      <p className="text-[11px] text-slate-600 font-bold leading-relaxed">System melacak Unique Device ID (IMEI/AndroidID) saat pendaftaran.</p>
                   </div>
                   <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl">
                      <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm font-bold">2</div>
                      <p className="text-[11px] text-slate-600 font-bold leading-relaxed">Hanya ID perangkat yang tersimpan yang dapat mengakses fitur Presensi.</p>
                   </div>
                   <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl">
                      <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm font-bold">3</div>
                      <p className="text-[11px] text-slate-600 font-bold leading-relaxed">Setiap pendaftaran baru wajib menggunakan **Verifikasi Sidik Jari**.</p>
                   </div>
                </div>
                <div className="mt-8 pt-6 border-t border-slate-50">
                    <div className="flex flex-col gap-3">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1 text-center font-outfit">Security Protocol</div>
                        <div className="bg-emerald-50 border border-emerald-100 py-3 rounded-2xl flex flex-col items-center gap-1 shadow-sm shadow-emerald-500/5">
                            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">MULTI-FACTOR ACTIVE</span>
                            <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-tighter">Fingerprint + Face AI + GPS</span>
                        </div>
                    </div>
                </div>
             </div>
          </div>

          <div className="md:col-span-2">
             <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-slate-50 bg-white/50 backdrop-blur-xl flex flex-col sm:flex-row justify-between items-center gap-6">
                   <div className="relative w-full sm:max-w-xs">
                      <input 
                        type="text"
                        placeholder="Cari karyawan..."
                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3 px-12 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all text-slate-600"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                      <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                   </div>
                   <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">
                      Total {filteredUsers.length} Karyawan
                   </div>
                </div>

                <div className="overflow-x-auto">
                   <table className="w-full">
                      <thead>
                         <tr className="bg-slate-50/30 text-left border-b border-slate-50">
                            <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Employee</th>
                            <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Identity & Security</th>
                            <th className="p-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Authority Control</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                         {filteredUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                               <td className="p-6">
                                  <div className="flex items-center gap-4">
                                     <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 font-black text-sm overflow-hidden shadow-sm">
                                        {user.avatar ? (
                                           <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                                        ) : (
                                           user.name.split(' ').map(n => n[0]).join('')
                                        )}
                                     </div>
                                     <div className="flex flex-col">
                                        <span className="text-sm font-black text-slate-800 uppercase tracking-tight leading-none mb-1">{user.name}</span>
                                        <span className="text-[10px] font-bold text-slate-400 truncate max-w-[150px]">{user.email}</span>
                                     </div>
                                  </div>
                               </td>
                               <td className="p-6">
                                   {user.deviceId ? (
                                      <div className="flex flex-col gap-3">
                                         <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center gap-2">
                                               <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                                               <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">ACTIVE LINK</span>
                                            </div>
                                            <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100 max-w-[200px] truncate" title={user.deviceId}>
                                               {user.deviceId}
                                            </span>
                                         </div>
                                         <div className="flex items-center gap-4">
                                            <div className="flex items-center gap-1.5 bg-emerald-50/50 px-2 py-1 rounded-lg border border-emerald-100/50">
                                               <svg className="w-3 h-3 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A10.003 10.003 0 015 11m12 0c0 3.517 1.009 6.799 2.753 9.571m-3.44-2.04l.054-.09A10.003 10.003 0 0119 11m-8.879-8.879a3 3 0 004.243 4.243m-4.243-4.243a3 3 0 014.243 4.243m-4.243-4.243l1.172 1.172m0 0L1 11m15.172-3.828l1.172-1.172m0 0L23 11m-11 0c0 1.506-.479 2.899-1.289 4.041m0 0l-3.4 3.4m3.4-3.4A9.99 9.99 0 0013 11.5c0-.166-.02-.328-.057-.484M13 11c0-1.506.479-2.899 1.289-4.041m0 0l3.4-3.4m-3.4 3.4A9.99 9.99 0 0111 10.5c0 .166.02.328.057.484" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                               <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">SIDIK JARI AKTIF</span>
                                            </div>
                                            <div className="flex items-center gap-1.5 bg-indigo-50/50 px-2 py-1 rounded-lg border border-indigo-100/50">
                                               <svg className="w-3 h-3 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                               <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest">WAJAH AKTIF</span>
                                            </div>
                                         </div>
                                      </div>
                                   ) : (
                                      <div className="flex flex-col gap-2">
                                         <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">NOT REGISTERED</span>
                                         </div>
                                         <div className="text-[9px] font-bold text-amber-500 px-3 py-1.5 bg-amber-50 rounded-xl border border-amber-100/50 max-w-fit flex items-center gap-2">
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                            MENUNGGU BINDING SIDIK JARI
                                         </div>
                                      </div>
                                   )}
                               </td>
                               <td className="p-6 text-right">
                                  {user.deviceId ? (
                                     <button 
                                       onClick={() => handleResetDevice(user.id)}
                                       disabled={isResetting === user.id}
                                       className="px-4 py-2 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest border border-red-100 hover:bg-red-600 hover:text-white transition-all shadow-sm active:scale-95 disabled:opacity-50"
                                     >
                                        {isResetting === user.id ? 'RESETTING...' : 'RESET DEVICE'}
                                     </button>
                                  ) : (
                                     <button 
                                       onClick={() => {
                                         setSelectedUserForReg(user);
                                         setManualDeviceId('');
                                         setIsRegisterModalOpen(true);
                                       }}
                                       className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest border border-indigo-100 hover:bg-indigo-600 hover:text-white transition-all shadow-sm active:scale-95"
                                     >
                                        REGISTER DEVICE
                                     </button>
                                  )}
                               </td>
                            </tr>
                         ))}
                      </tbody>
                   </table>
                </div>
             </div>
          </div>
      </div>
    </div>
  );
}
