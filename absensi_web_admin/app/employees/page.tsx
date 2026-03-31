'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from '@/components/Header';
import Link from 'next/link';

// Simple debounce function
function debounce<T extends (...args: any[]) => any>(func: T, wait: number) {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  joinDate: string;
  avatar?: string;
}

export default function EmployeesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  
  const [newEmployee, setNewEmployee] = useState<Omit<Employee, 'id' | 'joinDate' | 'status'>>({
    name: '',
    role: '',
    department: 'OFFICE',
    email: '',
    phone: '',
    avatar: '',
  });

  // Fetch Employees
  useEffect(() => {
    fetch('/api/employees')
      .then(res => res.json())
      .then(data => {
        if (!Array.isArray(data)) return;
        const formattedData = data.map((user: any) => ({
          id: user.id,
          name: user.name,
          role: user.jobRole || 'Staff',
          department: user.department || 'OFFICE',
          email: user.email,
          phone: user.phone || '',
          status: 'Active' as const,
          joinDate: user.joinDate || user.createdAt?.split('T')[0],
          avatar: user.avatar
        }));
        setEmployees(formattedData);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, []);

  // Use ref for debounced save to persist across re-renders
  const debouncedSaveRef = useRef<any>(null);
  if (!debouncedSaveRef.current) {
    debouncedSaveRef.current = debounce(async (emp: Employee) => {
      setSaveStatus('saving');
      try {
        const res = await fetch('/api/employees', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(emp),
        });
        if (res.ok) {
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus('idle'), 2000);
        } else {
          setSaveStatus('error');
        }
      } catch (error) {
        setSaveStatus('error');
      }
    }, 1000);
  }

  const updateEditingField = (updates: Partial<Employee>) => {
    if (!editingEmployee) return;
    const updated = { ...editingEmployee, ...updates };
    setEditingEmployee(updated);
    
    // Immediate state update for UI
    setEmployees(prev => prev.map(e => e.id === updated.id ? updated : e));
    
    // Trigger debounced backend save
    debouncedSaveRef.current(updated);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEmployee),
    });
    
    if (res.ok) {
      const savedUser = await res.json();
      const formatted: Employee = {
        id: savedUser.id,
        name: savedUser.name,
        role: savedUser.jobRole || 'Staff',
        department: savedUser.department || 'OFFICE',
        email: savedUser.email,
        phone: savedUser.phone || '',
        status: 'Active',
        joinDate: savedUser.joinDate || savedUser.createdAt?.split('T')[0],
        avatar: savedUser.avatar
      };
      setEmployees(prev => [formatted, ...prev]);
      setIsAddModalOpen(false);
      setNewEmployee({ name: '', role: '', department: 'OFFICE', email: '', phone: '', avatar: '' });
    }
  };

  const handleDeleteEmployee = async () => {
    if (!editingEmployee) return;
    const id = editingEmployee.id;
    
    console.log('Frontend: Sending DELETE request for ID:', id);
    try {
      const res = await fetch('/api/employees', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        console.log('Frontend: Delete successful');
        setEmployees(prev => prev.filter(emp => emp.id !== id));
        setIsDeleteConfirmOpen(false);
        setIsEditModalOpen(false);
      } else {
        console.error('Frontend: Delete failed:', data.error);
        alert('Gagal menghapus: ' + (data.error || 'Server error'));
      }
    } catch (error) {
      console.error('Frontend: Network error during delete:', error);
      alert('Kesalahan jaringan. Pastikan koneksi internet stabil.');
    }
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee({ ...emp });
    setSaveStatus('idle');
    setIsEditModalOpen(true);
    setIsDeleteConfirmOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'add' | 'edit') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        if (type === 'add') {
          setNewEmployee(prev => ({ ...prev, avatar: base64String }));
        } else if (editingEmployee) {
          updateEditingField({ avatar: base64String });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDownloadExcel = () => {
    const headers = ['ID Karyawan', 'Nama', 'Peran', 'Departemen', 'Email', 'Telepon', 'Status', 'Tanggal Bergabung'];
    const rows = filteredEmployees.map(emp => [
      emp.id,
      emp.name,
      emp.role,
      emp.department,
      emp.email,
      emp.phone,
      emp.status,
      emp.joinDate
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Rekap_Karyawan_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Memuat data...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20 relative font-outfit">
      <Header />

      {/* Delete Confirmation Modal (Custom Popup) */}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsDeleteConfirmOpen(false)} />
           <div className="relative bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl border border-red-100 animate-in zoom-in-95 duration-200 text-center">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <h3 className="text-xl font-black text-slate-800 mb-2 uppercase">Hapus Data?</h3>
              <p className="text-slate-500 text-sm font-medium mb-8 leading-relaxed">
                PERINGATAN: Seluruh data dan riwayat karyawan ini akan dihapus secara permanen dari sistem.
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleDeleteEmployee}
                  className="w-full py-4 bg-red-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-red-600/20 hover:bg-red-700 transition-all active:scale-95"
                >
                  Ya, Hapus Permanen
                </button>
                <button 
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="w-full py-4 bg-slate-50 text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all font-outfit"
                >
                  Batalkan
                </button>
              </div>
           </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setIsAddModalOpen(false)} />
           <div className="relative bg-white w-full max-w-2xl rounded-[3rem] p-10 shadow-2xl border border-slate-100 animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 overflow-y-auto max-h-[90vh] no-scrollbar">
              <div className="flex justify-between items-start mb-10">
                <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight font-outfit">Tambah Karyawan Baru</h2>
                <button onClick={() => setIsAddModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-all text-slate-300 hover:text-slate-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>

              <form onSubmit={handleAddEmployee} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nama Lengkap</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Nama Lengkap"
                      value={newEmployee.name}
                      onChange={(e) => setNewEmployee({...newEmployee, name: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Peran</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Peran"
                      value={newEmployee.role}
                      onChange={(e) => setNewEmployee({...newEmployee, role: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Departemen</label>
                    <select 
                      value={newEmployee.department}
                      onChange={(e) => setNewEmployee({...newEmployee, department: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    >
                      <option value="OFFICE">OFFICE</option>
                      <option value="ENGINEER">ENGINEER</option>
                      <option value="NOC">NOC</option>
                      <option value="ADMIN & MEDIA KREATIF">ADMIN & MEDIA KREATIF</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                    <input 
                      required
                      type="email" 
                      placeholder="nama@nustech.com"
                      value={newEmployee.email}
                      onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nomor Telepon</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Nomor Telepon"
                      value={newEmployee.phone}
                      onChange={(e) => setNewEmployee({...newEmployee, phone: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-6 mt-6 border-t border-slate-50 flex-col sm:flex-row">
                  <button 
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all order-2 sm:order-1"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all order-1 sm:order-2"
                  >
                    Daftarkan Karyawan
                  </button>
                </div>
              </form>
           </div>
        </div>
      )}

      {/* Edit Employee Modal */}
      {isEditModalOpen && editingEmployee && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setIsEditModalOpen(false)} />
           <div className="relative bg-white w-full max-w-2xl rounded-[3rem] p-10 shadow-2xl border border-slate-100 animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 overflow-y-auto max-h-[90vh] no-scrollbar">
              <div className="flex justify-between items-start mb-10">
                <div className="flex gap-4 items-center">
                   <div 
                     className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400 font-black text-xl overflow-hidden shadow-inner border-2 border-transparent hover:border-blue-300 cursor-pointer transition-all group relative"
                     onClick={() => document.getElementById('edit-avatar-input')?.click()}
                     title="Klik untuk ubah foto"
                   >
                      {editingEmployee.avatar ? (
                        <img src={editingEmployee.avatar} alt={editingEmployee.name} className="w-full h-full object-cover" />
                      ) : (
                        editingEmployee.name.split(' ').map(n => n[0]).join('')
                      )}
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </div>
                   </div>
                   <input 
                     id="edit-avatar-input"
                     type="file" 
                     accept="image/*" 
                     className="hidden" 
                     onChange={(e) => handleImageUpload(e, 'edit')}
                   />
                   <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{editingEmployee.name}</h2>
                </div>
                <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-all text-slate-300 hover:text-slate-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>

              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nama Lengkap</label>
                    <input 
                      type="text" 
                      value={editingEmployee.name}
                      onChange={(e) => updateEditingField({ name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Peran</label>
                    <input 
                      type="text" 
                      value={editingEmployee.role}
                      onChange={(e) => updateEditingField({ role: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Departemen</label>
                    <select 
                      value={editingEmployee.department}
                      onChange={(e) => updateEditingField({ department: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    >
                      <option value="OFFICE">OFFICE</option>
                      <option value="ENGINEER">ENGINEER</option>
                      <option value="NOC">NOC</option>
                      <option value="ADMIN & MEDIA KREATIF">ADMIN & MEDIA KREATIF</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                    <input 
                      type="email" 
                      value={editingEmployee.email}
                      onChange={(e) => updateEditingField({ email: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nomor Telepon</label>
                    <input 
                      type="text" 
                      value={editingEmployee.phone}
                      onChange={(e) => updateEditingField({ phone: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-6 mt-6 border-t border-slate-50 flex-col sm:flex-row items-center">
                  <button 
                    type="button"
                    onClick={() => setIsDeleteConfirmOpen(true)}
                    className="p-4 px-6 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    Hapus
                  </button>
                  <div className="flex-[2] flex gap-4 w-full">
                    <div className="flex-1 flex items-center justify-center">
                      {saveStatus === 'saving' && (
                        <div className="flex items-center gap-2 text-blue-500 font-bold text-[10px] uppercase tracking-widest">
                          <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                          Menyimpan...
                        </div>
                      )}
                      {saveStatus === 'saved' && (
                        <div className="flex items-center gap-2 text-emerald-500 font-bold text-[10px] uppercase tracking-widest">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          Tersimpan
                        </div>
                      )}
                    </div>
                    <button 
                      type="button"
                      onClick={() => setIsEditModalOpen(false)}
                      className="flex-[2] py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-900/20 hover:bg-slate-800 active:scale-95 transition-all"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              </div>
           </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Manajemen Karyawan</h1>
          <p className="text-slate-500 font-medium font-outfit">Kelola data, absensi, dan jadwal seluruh staf NUSTECH.</p>
        </div>

        <div className="flex gap-4">
            <button 
              onClick={handleDownloadExcel}
              className="px-6 py-3 bg-white border border-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Export CSV
            </button>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-slate-900/20 hover:bg-slate-800 active:scale-95 transition-all flex items-center gap-2"
            >
              <span className="text-xl">+</span> Tambah Karyawan
            </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Total Karyawan', value: employees.length },
          { label: 'Aktif Hari Ini', value: employees.filter(e => e.status === 'Active').length },
          { label: 'Sedang Cuti', value: employees.filter(e => e.status === 'On Leave').length },
          { label: 'Departemen', value: new Set(employees.map(e => e.department)).size },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col gap-1 ring-1 ring-slate-100/50">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</span>
            <span className="text-3xl font-black text-slate-800">{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Search & Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.01)] overflow-hidden">
        <div className="p-8 border-b border-slate-50">
          <div className="relative max-w-md">
            <input 
              type="text"
              placeholder="Cari nama, ID, atau departemen..."
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3 px-12 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:bg-white transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50/50 text-left">
                <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">Karyawan</th>
                <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">ID & Peran</th>
                <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">Kontak</th>
                <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">Status</th>
                <th className="p-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp) => (
                <tr key={emp.id} className="group hover:bg-slate-50/50 transition-colors">
                  <td className="p-6 border-b border-slate-50">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm overflow-hidden border border-slate-100/50">
                        {emp.avatar ? (
                          <img src={emp.avatar} alt={emp.name} className="w-full h-full object-cover" />
                        ) : (
                          emp.name.split(' ').map(n => n[0]).join('')
                        )}
                      </div>
                      <span className="text-sm font-bold text-slate-700 uppercase">{emp.name}</span>
                    </div>
                  </td>
                  <td className="p-6 border-b border-slate-50">
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-slate-500">{emp.id}</span>
                      <span className="text-xs font-bold text-slate-700">{emp.role}</span>
                      <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-1">{emp.department}</span>
                    </div>
                  </td>
                  <td className="p-6 border-b border-slate-50">
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-slate-500 font-medium">{emp.email}</div>
                      <div className="text-xs text-slate-500 font-medium">{emp.phone}</div>
                    </div>
                  </td>
                  <td className="p-6 border-b border-slate-50">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                      emp.status === 'Active' ? 'bg-emerald-50 text-emerald-600' :
                      emp.status === 'On Leave' ? 'bg-amber-50 text-amber-600' :
                      'bg-slate-50 text-slate-500'
                    }`}>
                      {emp.status}
                    </span>
                  </td>
                  <td className="p-6 border-b border-slate-50 text-right">
                    <button 
                      onClick={() => openEditModal(emp)}
                      className="p-2.5 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-100 hover:text-slate-800 transition-all"
                    >
                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
