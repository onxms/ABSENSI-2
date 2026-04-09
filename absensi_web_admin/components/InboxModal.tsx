'use client';

import { useEffect, useState } from 'react';

interface InboxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InboxModal({ isOpen, onClose }: InboxModalProps) {
  const [message, setMessage] = useState('');
  const [recipientType, setRecipientType] = useState<'ALL' | 'INDIVIDUAL'>('INDIVIDUAL');
  const [employees, setEmployees] = useState<{id: string, name: string}[]>([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchEmployees();
    }
  }, [isOpen]);

  const fetchEmployees = async () => {
    setIsLoadingEmployees(true);
    try {
      const res = await fetch('/api/employees');
      const data = await res.json();
      if (Array.isArray(data)) {
        setEmployees(data);
        if (data.length > 0) setSelectedStaff(data[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    } finally {
      setIsLoadingEmployees(false);
    }
  };

  if (!isOpen) return null;

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    
    setIsSending(true);
    try {
      // Logic to send notification to database
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientType,
          recipientId: recipientType === 'INDIVIDUAL' ? selectedStaff : 'ALL',
          title: 'PESAN ADMIN',
          message: message,
          type: 'ADMIN_MESSAGE'
        })
      });

      if (res.ok) {
        setIsSuccess(true);
        setTimeout(() => {
          setIsSuccess(false);
          setMessage('');
          onClose();
        }, 2000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-700"
        onClick={onClose}
      />
      
      {/* Modal Content - Clean White Square Style */}
      <div className="bg-white w-full max-w-lg aspect-square rounded-[3rem] shadow-[0_20px_60px_rgba(0,0,0,0.15)] relative z-10 flex flex-col p-10 animate-in fade-in zoom-in duration-500 border border-slate-100">
        
        {/* Recipient Type Toggle */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl mb-10">
           <button 
             onClick={() => setRecipientType('ALL')}
             className={`py-3 text-[10px] font-black rounded-xl transition-all uppercase tracking-widest ${recipientType === 'ALL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
           >
              Seluruh Tim
           </button>
           <button 
             onClick={() => setRecipientType('INDIVIDUAL')}
             className={`py-3 text-[10px] font-black rounded-xl transition-all uppercase tracking-widest ${recipientType === 'INDIVIDUAL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
           >
              Karyawan
           </button>
        </div>

        <div className="flex-1 flex flex-col justify-between">
           {isSuccess ? (
             <div className="h-full flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-500">
                <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mb-6 border border-emerald-100">
                   <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                </div>
                <h3 className="text-xl font-bold text-slate-800">Pesan Terkirim</h3>
                <p className="text-sm text-slate-400 mt-2">Pemberitahuan telah masuk ke perangkat tim.</p>
             </div>
           ) : (
             <>
               <div className="space-y-8">
                  {/* Recipient Selector */}
                  <div className="space-y-3">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Penerima</label>
                     <div className="relative group">
                        <select 
                          value={selectedStaff}
                          onChange={(e) => setSelectedStaff(e.target.value)}
                          disabled={recipientType === 'ALL' || isLoadingEmployees}
                          className={`w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 transition-all appearance-none cursor-pointer ${recipientType === 'ALL' ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''}`}
                        >
                           {recipientType === 'ALL' ? (
                             <option>Semua Karyawan ({employees.length} Orang)</option>
                           ) : isLoadingEmployees ? (
                             <option>Sedang memuat data...</option>
                           ) : (
                             employees.map(user => <option key={user.id} value={user.id}>{user.name}</option>)
                           )}
                        </select>
                        {recipientType === 'INDIVIDUAL' && !isLoadingEmployees && (
                          <div className="absolute inset-y-0 right-0 pr-6 flex items-center pointer-events-none text-slate-400">
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                          </div>
                        )}
                     </div>
                  </div>

                  {/* Message Input */}
                  <div className="space-y-3">
                     <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Isi Pesan</label>
                     <textarea 
                       value={message}
                       onChange={(e) => setMessage(e.target.value)}
                       className="w-full h-44 bg-white border border-slate-200 rounded-3xl p-6 text-sm font-medium focus:border-indigo-500 outline-none transition-all resize-none placeholder-slate-300 leading-relaxed"
                       placeholder="Bagikan berita penting atau arahan kepada tim Anda..."
                     />
                  </div>
               </div>

               <button 
                 onClick={handleSendMessage}
                 disabled={!message.trim() || isSending || (recipientType === 'INDIVIDUAL' && !selectedStaff)}
                 className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white font-black rounded-2xl shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
               >
                  {isSending ? (
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  ) : (
                    "Kirim Pesan"
                  )}
               </button>
             </>
           )}
        </div>
      </div>
    </div>
  );
}
