'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function ResetButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleReset = async () => {
    if (!confirm('Apakah Anda yakin ingin MENGHAPUS SEMUA data absensi? Tindakan ini tidak dapat dibatalkan.')) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/attendance/reset', { method: 'POST' });
      if (res.ok) {
        alert('Seluruh data absensi telah di-reset.');
        router.refresh();
      } else {
        alert('Gagal me-reset data.');
      }
    } catch (e) {
      alert('Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={handleReset}
      disabled={loading}
      className="px-6 py-2.5 bg-rose-50 text-rose-500 rounded-2xl border border-rose-100 hover:bg-rose-500 hover:text-white transition-all text-xs font-black uppercase tracking-widest shadow-sm hover:shadow-rose-100/50 disabled:opacity-50"
    >
      {loading ? 'RESETTING...' : 'RESET DATA'}
    </button>
  );
}
