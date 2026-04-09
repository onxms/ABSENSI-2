'use client';

import { useEffect, useState } from 'react';
import { InboxModal } from './InboxModal';
import { NotificationModal } from './NotificationModal';

export function Header() {
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const TEST_USER_ID = '10f2998f-ab62-4bee-8694-324d682dd242';

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await fetch(`/api/notifications?userId=${TEST_USER_ID}`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setUnreadCount(data.filter((n: any) => !n.isRead).length);
        }
      } catch (e) {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000); // 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <header className="mb-10 flex justify-between items-center bg-white/40 backdrop-blur-md px-8 py-5 rounded-[2rem] border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.03)] sticky top-0 z-10">
        
        {/* Admin Profile - Moved to Left */}
        <div className="flex items-center gap-3.5 group cursor-pointer border-r border-slate-200/50 pr-8">
          <div className="relative group/avatar">
            <div className="w-11 h-11 rounded-full bg-white border-2 border-slate-100 shadow-sm overflow-hidden flex items-center justify-center transition-all group-hover:scale-110 group-hover:border-blue-100 group-active:scale-95 duration-500">
               <svg viewBox="0 0 100 100" fill="none" className="w-8 h-8 drop-shadow-sm group-hover:rotate-[360deg] transition-transform duration-700">
                  {/* Main "N" Structure - Left Part */}
                  <path d="M20 10L65 45V90L20 55V10Z" fill="url(#avatar_grad_1)" />
                  {/* Main "N" Structure - Right Part */}
                  <path d="M80 90L35 55V10L80 45V90Z" fill="url(#avatar_grad_2)" />
                  
                  {/* Circuit Connection */}
                  <path d="M35 55L65 45" stroke="white" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
                  <circle cx="35" cy="55" r="4" fill="white" />
                  <circle cx="65" cy="45" r="4" fill="white" />

                  <defs>
                     <linearGradient id="avatar_grad_1" x1="20" y1="10" x2="65" y2="90" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#22d3ee" />
                        <stop offset="1" stopColor="#3b82f6" />
                     </linearGradient>
                     <linearGradient id="avatar_grad_2" x1="80" y1="90" x2="35" y2="10" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#3b82f6" />
                        <stop offset="1" stopColor="#1e3a8a" />
                     </linearGradient>
                  </defs>
               </svg>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-white rounded-lg shadow-sm flex items-center justify-center border border-slate-100">
               <svg className="w-2.5 h-2.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" /></svg>
            </div>
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-sm font-bold text-slate-800 group-hover:text-blue-700 transition-colors leading-none">Administrator</p>
            <p className="text-[10px] text-green-500 font-bold uppercase mt-1.5 flex items-center justify-start gap-1.5 tracking-wider">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
              Online
            </p>
          </div>
        </div>


        {/* Action Buttons - Right */}
        <div className="flex items-center gap-2">
           <button 
             onClick={() => setIsNotificationOpen(true)}
             className="relative w-11 h-11 flex items-center justify-center text-slate-500 hover:bg-white/60 hover:text-blue-600 rounded-xl transition-all border border-transparent hover:border-white active:scale-95 group/noti"
           >
              <svg className="w-6 h-6 outline-none group-hover/noti:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 border-2 border-white shadow-sm ring-2 ring-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
           </button>
           <button 
             onClick={() => setIsInboxOpen(true)}
             className="relative w-11 h-11 flex items-center justify-center text-slate-500 hover:bg-white/60 hover:text-indigo-600 rounded-xl transition-all border border-transparent hover:border-white active:scale-95 group/btn"
           >
              <svg className="w-6 h-6 group-hover/btn:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-indigo-500 border-2 border-white rounded-full animate-bounce"></span>
           </button>
        </div>
      </header>

      <InboxModal isOpen={isInboxOpen} onClose={() => setIsInboxOpen(false)} />
      <NotificationModal isOpen={isNotificationOpen} onClose={() => setIsNotificationOpen(false)} />
    </>
  );
}

