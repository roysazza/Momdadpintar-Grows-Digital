import { useState } from 'react';
import {
  Baby,
  BookMarked,
  BookOpen,
  Calculator,
  CalendarHeart,
  Camera,
  FileText,
  Gift,
  GraduationCap,
  Handshake,
  Headphones,
  Heart,
  HeartHandshake,
  Image as ImageIcon,
  Info,
  Music,
  Palette,
  Rocket,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import type { IconKey } from '../types';

export const ICON_MAP: Record<IconKey, React.ComponentType<{ className?: string }>> = {
  Baby,
  TrendingUp,
  BookOpen,
  Wallet,
  Sparkles,
  HeartHandshake,
  GraduationCap,
  Video,
  ShoppingBag,
  CalendarHeart,
  Palette,
  Rocket,
  Heart,
  Star,
  Gift,
  Camera,
  Music,
  Calculator,
  BookMarked,
  Store,
  Info,
  Users,
  Headphones,
  Handshake,
  FileText,
  ImageIcon,
};

export function AppIcon({
  name,
  className = 'w-6 h-6',
}: {
  name: IconKey | string;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const raw = (name || '').trim();

  if (!raw) {
    return <Sparkles className={className} />;
  }

  // 1. Built-in Lucide preset icon
  const PresetIcon = ICON_MAP[raw as IconKey];
  if (PresetIcon) {
    return <PresetIcon className={className} />;
  }

  // 2. Custom Image URL (https://... or http://...)
  if (/^https?:\/\//i.test(raw) && !imgFailed) {
    return (
      <img
        src={raw}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover rounded-[inherit]"
      />
    );
  }

  // 3. Custom Emoji or Short Text typed by Admin
  const chars = Array.from(raw);
  const isLargeBadge = className.includes('w-8') || className.includes('w-10');
  if (chars.length <= 2) {
    return (
      <span
        aria-hidden="true"
        className={`leading-none font-display font-extrabold select-none ${
          isLargeBadge ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'
        }`}
      >
        {raw}
      </span>
    );
  }

  if (chars.length <= 5) {
    return (
      <span
        aria-hidden="true"
        className={`leading-none font-display font-extrabold tracking-tight uppercase select-none px-1 text-center ${
          isLargeBadge ? 'text-base sm:text-lg' : 'text-xs'
        }`}
      >
        {raw}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`leading-tight font-display font-bold select-none px-1 text-center line-clamp-2 break-words ${
        isLargeBadge ? 'text-xs' : 'text-[10px]'
      }`}
    >
      {raw.slice(0, 12)}
    </span>
  );
}
