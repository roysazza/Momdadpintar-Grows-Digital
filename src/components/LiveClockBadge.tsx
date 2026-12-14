import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { formatIndonesianClock, formatIndonesianDate } from '../utils/dateTime';

interface LiveClockBadgeProps {
  variant?: 'pill' | 'compact';
}

export function LiveClockBadge({ variant = 'pill' }: LiveClockBadgeProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (variant === 'compact') {
    return (
      <div className="hidden sm:flex items-center gap-2.5 text-right select-none shrink-0">
        <div className="leading-tight">
          <div className="font-mono text-xs font-semibold text-[#1F384C] tabular-nums whitespace-nowrap">
            {formatIndonesianClock(now)}
          </div>
          <div className="text-[11px] text-[#5B7285] whitespace-nowrap">
            {formatIndonesianDate(now)}
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-[#F5B041] text-[#1D3549] flex items-center justify-center shrink-0">
          <Clock className="w-4 h-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-4 px-5 py-3 rounded-2xl bg-white border border-[#DCEAF2] shadow-[0_8px_28px_rgba(43,66,87,0.06)]">
      <div className="w-11 h-11 rounded-full bg-[#F5B041] text-[#1E3548] flex items-center justify-center shrink-0 shadow-sm">
        <Clock className="w-5 h-5" />
      </div>
      <div className="text-left leading-snug">
        <div className="font-mono text-base sm:text-lg font-bold text-[#153953] tabular-nums tracking-tight whitespace-nowrap">
          {formatIndonesianClock(now)}
        </div>
        <div className="text-xs sm:text-sm font-medium text-[#3C6682] whitespace-nowrap">
          {formatIndonesianDate(now)}
        </div>
      </div>
    </div>
  );
}
