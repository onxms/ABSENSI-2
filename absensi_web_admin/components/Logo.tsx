'use client';

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative w-10 h-10 flex items-center justify-center">
        <svg viewBox="0 0 100 100" fill="none" className="w-full h-full drop-shadow-sm">
          {/* Main "N" Structure - Left Part */}
          <path d="M20 10L65 45V90L20 55V10Z" fill="url(#nustech_grad_1)" />
          {/* Main "N" Structure - Right Part */}
          <path d="M80 90L35 55V10L80 45V90Z" fill="url(#nustech_grad_2)" />
          
          {/* Circuit Connection */}
          <path d="M35 55L65 45" stroke="white" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
          <circle cx="35" cy="55" r="4" fill="white" />
          <circle cx="65" cy="45" r="4" fill="white" />

          <defs>
            <linearGradient id="nustech_grad_1" x1="20" y1="10" x2="65" y2="90" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#3b82f6" />
            </linearGradient>
            <linearGradient id="nustech_grad_2" x1="80" y1="90" x2="35" y2="10" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3b82f6" />
              <stop offset="1" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="text-xl font-black text-[#0f172a] tracking-tight leading-none uppercase italic">Nustech</span>
        <span className="text-[9px] font-bold text-slate-400 tracking-[0.2em] uppercase mt-0.5">Admin Portal</span>
      </div>
    </div>
  );
}
