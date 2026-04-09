'use client';

import { useEffect, useState } from 'react';
import { formatDistanceToNow, isToday, isYesterday, parseISO } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type NotificationCategory = 'SCHEDULE_REMINDER' | 'SCHEDULE_EXCHANGE' | 'ADMIN_MESSAGE' | 'LEAVE_STATUS' | 'ATTENDANCE_ALERT';

interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationCategory;
  isRead: boolean;
  createdAt: string;
}

export function NotificationModal({ isOpen, onClose }: NotificationModalProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const TEST_USER_ID = '10f2998f-ab62-4bee-8694-324d682dd242';

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/notifications?userId=${TEST_USER_ID}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setNotifications(data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearReadNotifications = async () => {
    try {
      await fetch(`/api/notifications?userId=${TEST_USER_ID}&mode=ALL_READ`, { method: 'DELETE' });
      // Filter out notifications that were already read
      setNotifications(prev => prev.filter(n => !n.isRead));
    } catch (e) {
      console.error(e);
    }
  };

  const markAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
       await fetch(`/api/notifications`, {
          method: 'PATCH',
          body: JSON.stringify({ id, action: 'MARK_READ' })
       });
       setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (e) {
       console.error(e);
    }
 };

  const handleApproveSwap = async (id: string, e: React.MouseEvent) => {
     e.stopPropagation();
     try {
        const res = await fetch(`/api/notifications`, {
           method: 'PATCH',
           body: JSON.stringify({ id, action: 'APPROVE_SWAP' })
        });
        const data = await res.json();
        if (data.success) {
           alert('Jadwal berhasil ditukar!');
           fetchNotifications(); // Refresh list
        } else {
           alert(data.error || 'Gagal menyetujui pertukaran');
        }
     } catch (e) {
        console.error(e);
     }
  };

  const getStyleForType = (type: string, title: string) => {
    const isUrgent = title.toLowerCase().includes('terlambat') || title.toLowerCase().includes('urgent');
    
    if (isUrgent) return {
      bg: 'bg-rose-50',
      iconBg: 'bg-rose-500',
      text: 'text-rose-600',
      border: 'border-rose-100',
      icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
    };

    switch (type) {
      case 'LEAVE_STATUS': return {
        bg: 'bg-emerald-50',
        iconBg: 'bg-emerald-500',
        text: 'text-emerald-600',
        border: 'border-emerald-100',
        icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      };
      case 'SCHEDULE_REMINDER': return {
        bg: 'bg-amber-50',
        iconBg: 'bg-amber-500',
        text: 'text-amber-600',
        border: 'border-amber-100',
        icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      };
      case 'SCHEDULE_EXCHANGE': return {
        bg: 'bg-indigo-50',
        iconBg: 'bg-indigo-600',
        text: 'text-indigo-600',
        border: 'border-indigo-100',
        icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
      };
      default: return {
        bg: 'bg-slate-50',
        iconBg: 'bg-slate-700',
        text: 'text-slate-600',
        border: 'border-slate-100',
        icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
      };
    }
  };

  const groupNotifications = (items: NotificationItem[]) => {
    const today: NotificationItem[] = [];
    const earlier: NotificationItem[] = [];

    items.forEach(item => {
      if (isToday(parseISO(item.createdAt))) today.push(item);
      else earlier.push(item);
    });

    return { today, earlier };
  };

  if (!isOpen) return null;

  const { today, earlier } = groupNotifications(notifications);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-all duration-500"
        onClick={onClose}
      />
      
      <div className="bg-[#f8fafc] w-full max-w-lg h-[700px] rounded-[2.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.3)] relative z-10 flex flex-col overflow-hidden animate-in fade-in zoom-in duration-500 border border-white/20">
        
        {/* Modern Header */}
        <div className="p-8 pb-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Notifikasi</h2>
                {notifications.filter(n => !n.isRead).length > 0 && (
                  <span className="bg-rose-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg shadow-rose-500/30 animate-pulse">
                    {notifications.filter(n => !n.isRead).length} BARU
                  </span>
                )}
              </div>
              <p className="text-slate-500 text-sm font-medium mt-1.5 flex items-center gap-2">
                 <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]"></span>
                 Aktivitas terbaru sistem Anda
              </p>
            </div>
            <button 
              onClick={onClose}
              className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-slate-100 flex items-center justify-center text-slate-400 hover:text-rose-500 hover:border-rose-100 transition-all active:scale-95"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* List Section */}
        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-8 no-scrollbar">
          {loading ? (
             <div className="flex flex-col items-center justify-center h-full gap-4">
                <div className="w-12 h-12 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-slate-400 font-bold text-xs tracking-widest uppercase">Memuat Data...</p>
             </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-10">
               <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                  <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
               </div>
               <h3 className="text-slate-800 font-black text-lg">Semua Bersih!</h3>
               <p className="text-slate-500 text-sm mt-1 max-w-xs">Belum ada notifikasi baru untuk saat ini.</p>
            </div>
          ) : (
            <>
              {/* Today Section */}
              {today.length > 0 && (
                <section>
                   <h3 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] mb-4 ml-4">Hari Ini</h3>
                   <div className="space-y-3">
                      {today.map(noti => renderNotificationItem(noti))}
                   </div>
                </section>
              )}

              {/* Earlier Section */}
              {earlier.length > 0 && (
                <section>
                   <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 ml-4">Sebelumnya</h3>
                   <div className="space-y-3">
                      {earlier.map(noti => renderNotificationItem(noti))}
                   </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Modern Footer */}
        <div className="p-8 pt-4">
           <button 
             onClick={clearReadNotifications}
             disabled={notifications.filter(n => n.isRead).length === 0}
             className="w-full py-4 bg-white border border-slate-200 rounded-3xl text-[11px] font-black text-slate-500 uppercase tracking-[0.15em] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
           >
              Bersihkan Terbaca
           </button>
        </div>
      </div>
    </div>
  );

  function renderNotificationItem(noti: NotificationItem) {
    const style = getStyleForType(noti.type, noti.title);
    
    return (
      <div 
        key={noti.id}
        onClick={(e) => !noti.isRead && markAsRead(noti.id, e)}
        className={`group p-4 rounded-[2rem] bg-white border ${noti.isRead ? 'border-transparent opacity-60' : 'border-slate-100 shadow-xl shadow-slate-200/50 hover:border-indigo-100'} transition-all cursor-pointer relative overflow-hidden active:scale-[0.98]`}
      >
        <div className="flex gap-4">
          {/* Status & Icon */}
          <div className="relative shrink-0">
             <div className={`w-14 h-14 rounded-2xl ${style.iconBg} flex items-center justify-center text-white shadow-lg shadow-${style.iconBg.replace('bg-', '')}/30 group-hover:scale-110 transition-transform duration-500`}>
                {style.icon}
             </div>
             {!noti.isRead && (
               <div className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 border-4 border-white rounded-full"></div>
             )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-0.5 mt-1">
              <h4 className={`text-[13px] font-black tracking-tight ${noti.isRead ? 'text-slate-500' : 'text-slate-900'} group-hover:text-indigo-600 transition-colors uppercase`}>
                {noti.title}
              </h4>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter tabular-nums pt-1">
                {formatDistanceToNow(new Date(noti.createdAt), { addSuffix: true, locale: localeId })}
              </span>
            </div>
            
            <p className={`text-xs font-medium leading-relaxed ${noti.isRead ? 'text-slate-400' : 'text-slate-600'} line-clamp-2 pr-4`}>
              {noti.message}
            </p>

            {/* Quick Badges or Actions */}
            <div className="flex items-center gap-2 mt-3">
               <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-wider ${style.bg} ${style.text}`}>
                  {noti.type.replace('_', ' ')}
               </span>
               
               {!noti.isRead && noti.type === 'SCHEDULE_EXCHANGE' && (
                 <div className="flex gap-1">
                    <button 
                      onClick={(e) => handleApproveSwap(noti.id, e)}
                      className="h-6 px-3 bg-indigo-600 text-[8px] font-black text-white rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                       KONFIRMASI
                    </button>
                 </div>
               )}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
