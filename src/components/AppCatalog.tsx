import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Flame,
  MessageSquare,
  Plus,
  Search,
  Star,
  Users,
} from 'lucide-react';
import {
  APP_CATEGORIES,
  formatAccessTypeLabel,
  getDefaultAvatarForName,
  getProfileAvatar,
  PASTEL_THEMES,
} from '../constants';
import type { AppCard, PortalSettings, UserProfile } from '../types';
import { getIndonesianGreeting } from '../utils/dateTime';
import { AppIcon } from './AppIcon';

interface AppCatalogProps {
  apps: AppCard[];
  profile: UserProfile;
  settings: PortalSettings;
  isAdmin: boolean;
  popularOnly?: boolean;
  loading: boolean;
  onSelectApp: (app: AppCard) => void;
  onGoToPopular: () => void;
  onGoToAdminAdd: () => void;
}

export function AppCatalog({
  apps,
  profile,
  settings,
  isAdmin,
  popularOnly = false,
  loading,
  onSelectApp,
  onGoToPopular,
  onGoToAdminAdd,
}: AppCatalogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [priceFilter, setPriceFilter] = useState<string>('semua');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'rating'>('popular');

  const activeApps = useMemo(() => apps.filter((a) => a.active), [apps]);

  const availableCategories = useMemo(() => {
    const base =
      Array.isArray(settings.customCategories) ? settings.customCategories : APP_CATEGORIES;
    const seen = new Set<string>(base);
    for (const app of activeApps) {
      if (app.category?.trim()) seen.add(app.category.trim());
    }
    return ['Semua', ...Array.from(seen)];
  }, [activeApps, settings.customCategories]);

  const availableAccessTypes = useMemo(() => {
    const map = new Map<string, string>();
    map.set('semua', 'Semua Akses');
    const base = Array.isArray(settings.customAccessTypes)
      ? settings.customAccessTypes
      : ['gratis', 'berbayar'];
    for (const raw of base) {
      const clean = (raw || '').trim();
      if (!clean) continue;
      const lower = clean.toLowerCase();
      map.set(clean, lower === 'gratis' ? 'Gratis' : lower === 'berbayar' ? 'Berbayar' : clean);
    }
    for (const app of activeApps) {
      const raw = (app.accessType || '').trim();
      if (!raw) continue;
      const lower = raw.toLowerCase();
      const exists = Array.from(map.keys()).some((k) => k.toLowerCase() === lower);
      if (!exists) {
        map.set(raw, lower === 'gratis' ? 'Gratis' : lower === 'berbayar' ? 'Berbayar' : raw);
      }
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [activeApps, settings.customAccessTypes]);

  const totalOpens = useMemo(
    () => activeApps.reduce((sum, app) => sum + (app.openCount || 0), 0),
    [activeApps]
  );

  const filteredApps = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = activeApps.filter((app) => {
      if (selectedCategory !== 'Semua' && app.category !== selectedCategory) return false;
      if (
        priceFilter !== 'semua' &&
        app.accessType.trim().toLowerCase() !== priceFilter.trim().toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.shortDescription.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.developer.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (popularOnly || sortBy === 'popular') {
      sorted.sort((a, b) => b.openCount - a.openCount || b.uniqueUsersCount - a.uniqueUsersCount);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount);
    } else {
      sorted.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
    }
    return sorted;
  }, [activeApps, searchTerm, selectedCategory, priceFilter, sortBy, popularOnly]);

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting Banner in luminous soft pastel palette */}
      <section className="rounded-[26px] bg-gradient-to-r from-[#DFF0FE] via-[#E5F6F1] to-[#FDECE4] border border-[#CFE3F0] text-[#1A354B] p-5 sm:p-6 shadow-[0_10px_28px_rgba(43,66,87,0.06)] overflow-hidden relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="flex items-center gap-4 min-w-0">
            <img
              src={getProfileAvatar(profile.displayName, profile.photoUrl)}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = getDefaultAvatarForName(profile.displayName);
              }}
              className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl object-cover border-2 border-white shadow-sm shrink-0 bg-white"
            />
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight leading-snug text-[#16364E]">
                {popularOnly
                  ? 'Aplikasi Terpopuler Real-Time'
                  : `${getIndonesianGreeting()}, ${profile.displayName}!`}
              </h1>
              <p className="text-xs sm:text-sm text-[#416075] mt-1 leading-relaxed max-w-2xl">
                {popularOnly
                  ? 'Daftar aplikasi tumbuh kembang anak dan cuan digital IRT yang paling banyak dibuka oleh member MomDadPintar.'
                  : 'Semua kelas dan aplikasi digital MomDadPintar dapat langsung diakses sepuasnya oleh seluruh member.'}
              </p>
              <div className="mt-2 text-xs text-[#2F647A] font-mono font-semibold tabular-nums">
                {activeApps.length} aplikasi aktif · {totalOpens} total dibuka real-time
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!popularOnly && (
              <button
                type="button"
                onClick={onGoToPopular}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Flame className="w-4 h-4 text-[#F8D07A]" />
                <span>Lihat Terpopuler</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={onGoToAdminAdd}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/85 hover:bg-white border border-[#C9DFEE] text-[#1E445D] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#3C7A89]" />
                <span>Tambah Aplikasi</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Search + Category Filter Tabs + Price & Sort Bar */}
      <section className="space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6B8497] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari aplikasi tumbuh kembang, cuan IRT, parenting..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#D8E6F0] text-sm text-[#1E3548] placeholder:text-[#869FB2] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35 focus:border-[#3C7A89]"
            />
          </div>

          {/* Price Segmented Control + Sort Dropdown */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center flex-wrap gap-1 p-1 rounded-xl bg-[#E4EFF6] border border-[#D4E4EF]"
              role="group"
              aria-label="Filter tipe akses"
            >
              {availableAccessTypes.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPriceFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    priceFilter === opt.id
                      ? 'bg-[#2B4358] text-white shadow-xs'
                      : 'text-[#4B667B] hover:text-[#1D3548]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {!popularOnly && (
              <div className="flex items-center gap-2">
                <label htmlFor="catalog-sort" className="text-xs font-medium text-[#5A7387] whitespace-nowrap">
                  Urutkan:
                </label>
                <select
                  id="catalog-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'popular' | 'newest' | 'rating')}
                  className="h-9 px-3 rounded-xl bg-white border border-[#D8E6F0] text-xs font-semibold text-[#1F374A] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                >
                  <option value="popular">Paling Banyak Dibuka</option>
                  <option value="newest">Terbaru</option>
                  <option value="rating">Rating Tertinggi</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#2B4358] text-white shadow-xs'
                  : 'bg-white text-[#48647A] border border-[#DCEAF3] hover:bg-[#F4F9FC] hover:text-[#1D3548]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Play Store-Style Soft Pastel Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-56 rounded-[24px] bg-white/75 border border-[#E1EDF5] animate-pulse p-5"
            />
          ))}
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="rounded-[26px] bg-white border border-[#DCEAF3] p-10 text-center">
          <p className="font-display text-base font-bold text-[#1F384C]">
            Belum ada aplikasi yang cocok dengan pencarian Anda
          </p>
          <p className="text-sm text-[#607A8E] mt-1.5 max-w-md mx-auto">
            {activeApps.length === 0
              ? 'Admin belum menambahkan kartu aplikasi ke katalog. Masuk ke Dashboard Admin untuk menambahkan aplikasi pertama.'
              : 'Coba ubah kata kunci pencarian atau pilih kategori lain.'}
          </p>
          {isAdmin && activeApps.length === 0 && (
            <button
              type="button"
              onClick={onGoToAdminAdd}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kartu Aplikasi</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredApps.map((app) => {
            const theme = PASTEL_THEMES[app.pastelTheme] || PASTEL_THEMES.sky;
            return (
              <article
                key={app.id}
                onClick={() => onSelectApp(app)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectApp(app);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Buka detail aplikasi ${app.title}`}
                className={`group rounded-[24px] ${theme.cardBg} border ${theme.cardBorder} p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(36,54,71,0.10)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3C7A89]`}
              >
                <div>
                  {/* Clean unboxed top metadata row (zero static pill clutter) */}
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold mb-4">
                    <span className={`${theme.accentText} truncate`}>
                      {formatAccessTypeLabel(app.accessType)}
                    </span>
                    <span className="text-[#4B667A] font-medium truncate">{app.accessNote}</span>
                  </div>

                  {/* App Icon + Title + Meta */}
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-13 h-13 rounded-2xl ${theme.iconBg} ${theme.iconText} flex items-center justify-center shrink-0 shadow-sm overflow-hidden`}
                    >
                      <AppIcon name={app.iconName} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-base font-extrabold text-[#1A3144] leading-snug truncate group-hover:text-[#122636]">
                        {app.title}
                      </h2>
                      <p className="text-xs text-[#4C677B] mt-0.5 truncate">
                        {app.category} · {app.developer}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-xs text-[#476277] tabular-nums">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#233E52]">
                          <Star className="w-3.5 h-3.5 fill-[#E5A32E] text-[#E5A32E]" />
                          {app.ratingAvg.toFixed(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {app.reviewCount} ulasan
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px]">{app.version}</span>
                      </div>
                    </div>
                  </div>

                  {/* Short Description */}
                  <p className="mt-4 text-sm text-[#314A5E] leading-relaxed line-clamp-2 min-h-[42px]">
                    {app.shortDescription}
                  </p>
                </div>

                {/* Bottom Real-time Stats + Detail Link */}
                <div
                  className={`mt-5 pt-3.5 border-t ${theme.divider} flex items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white/65 text-[#35556D] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="leading-tight tabular-nums">
                      <div className="text-xs font-bold text-[#1D364A]">
                        {app.openCount}× dibuka
                      </div>
                      <div className="text-[11px] text-[#506B80]">
                        {app.uniqueUsersCount} pengguna
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1E4A66] group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                    <span>Detail</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
