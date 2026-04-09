'use client';

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <img 
        src="https://mns.nustech.co.id/assets/img/logonustech.png" 
        alt="NUSTECH Logo" 
        className="h-10 w-auto object-contain"
      />
      <span className="text-2xl font-black text-blue-600 tracking-tighter">NUSTECH</span>
    </div>
  );
}
