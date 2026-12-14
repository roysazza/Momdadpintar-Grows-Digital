import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  LayoutGrid,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { PASTEL_THEMES, STARTER_NAV_MENUS } from '../constants';
import type { NavMenuItem, PortalSettings, UserProfile } from '../types';
import { getIndonesianGreeting } from '../utils/dateTime';
import { AppIcon } from './AppIcon';
import { LiveClockBadge } from './LiveClockBadge';

interface NavigationHubProps {
  profile: UserProfile;
  isAdmin: boolean;
  settings: PortalSettings;
  navMenus: NavMenuItem[];
  activeAppsCount: number;
  totalOpensCount: number;
  onGoToCatalog: () => void;
  onGoToAdmin: () => void;
  onGoToAdminMenus: () => void;
  onSeedInitial?: () => Promise<void>;
}

export function NavigationHub({
  profile,
  isAdmin,
  settings,
  navMenus,
  activeAppsCount,
  totalOpensCount,
  onGoToCatalog,
  onGoToAdmin,
  onGoToAdminMenus,
  onSeedInitial,
}: NavigationHubProps) {
  const [activeModal, setActiveModal] = useState<NavMenuItem | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Use live Admin-managed navMenus from Firestore; gracefully show colorful starter menus if not yet seeded
  const displayMenus = useMemo<NavMenuItem[]>(() => {
    const activeLive = navMenus.filter((m) => m.active);
    if (navMenus.length > 0) {
      return activeLive;
    }

    const urlMap: Record<string, string> = {
      nav_elearning: settings.elearningUrl,
      nav_cover: settings.coverAssetsUrl,
      nav_komunitas: settings.communityUrl,
      nav_konsultasi: settings.whatsappUrl,
      nav_live: settings.liveGuideUrl,
      nav_affiliate: settings.affiliateUrl,
      nav_toko: settings.storeTemplateUrl,
    };

    return STARTER_NAV_MENUS.map((item) => ({
      ...item,
      url: urlMap[item.id] ?? item.url,
      modalBody:
        item.id === 'nav_tentang' && settings.adminBio
          ? `${settings.adminBio}\n\n${item.modalBody}`
          : item.modalBody,
      active: true,
      createdBy: 'starter',
    }));
  }, [navMenus, settings]);

  const handleSeedClick = async () => {
    if (!onSeedInitial) return;
    setSeeding(true);
    try {
      await onSeedInitial();
    } finally {
      setSeeding(false);
    }
  };

  const renderCardInner = (item: NavMenuItem) => {
    const theme = PASTEL_THEMES[item.pastelTheme] || PASTEL_THEMES.pastelBabyBlue;
    const isDirectLink = item.actionType === 'url' && Boolean(item.url) && !item.modalBody.trim();
    const actionCue =
      item.actionType === 'catalog'
        ? 'Masuk Katalog'
        : isDirectLink
          ? item.actionLabel || 'Buka Tautan'
          : 'Lihat Info';

    return (
      <>
        <div
          aria-hidden="true"
          className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-white/45 pointer-events-none transition-transform duration-300 group-hover:scale-125"
        />

        <div className="relative z-10 flex flex-col items-center text-center flex-1 w-full">
          <div
            className={`w-15 h-15 rounded-[20px] ${theme.iconBg} ${theme.iconText} flex items-center justify-center mb-4 shadow-[0_10px_22px_rgba(36,54,71,0.14)] ring-4 ring-white/75 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-2 overflow-hidden`}
          >
            <AppIcon name={item.iconName} className="w-7 h-7 stroke-[2]" />
          </div>

          <h2 className="font-display text-[15px] font-extrabold text-[#16344B] leading-snug mb-1.5 line-clamp-2">
            {item.title}
          </h2>

          {item.subtitle && (
            <p className="text-xs text-[#436076] leading-relaxed line-clamp-2 flex-1">
              {item.subtitle}
            </p>
          )}

          <div
            className={`mt-4 pt-2.5 w-full border-t ${theme.divider} flex items-center justify-center gap-1 text-[11px] font-bold ${theme.accentText}`}
          >
            <span className="truncate">{actionCue}</span>
            {isDirectLink ? (
              <ExternalLink className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
            ) : (
              <ArrowRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
            )}
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="space-y-7 pb-6">
      {/* Luminous Soft Pastel Hero Entry Banner */}
      <section className="rounded-[28px] bg-gradient-to-r from-[#DCEFFA] via-[#EAF7F4] to-[#FDEAE2] border border-[#CFE3F1] text-[#1A354B] p-6 sm:p-8 shadow-[0_12px_32px_rgba(43,66,87,0.06)] relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/40 blur-2xl pointer-events-none"
        />
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[#366B82]">
              {getIndonesianGreeting()}, {profile.displayName} · Kode Akses:{' '}
              <span className="font-mono font-bold text-[#1A3D56]">
                {profile.verifiedCode || (isAdmin ? 'ADMIN' : '-')}
              </span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-balance text-[#15354C]">
              Menu Navigasi Portal {settings.brandName}
            </h1>
            <p className="text-sm text-[#426075] leading-relaxed">
              Pilih panduan, aset digital, komunitas, atau langsung masuk ke Katalog Aplikasi untuk
              membuka seluruh produk tumbuh kembang anak dan cuan digital IRT.
            </p>
            <div className="pt-1 text-xs text-[#3C6880] font-mono font-medium tabular-nums">
              {displayMenus.length} menu aktif · {activeAppsCount} aplikasi · {totalOpensCount}{' '}
              total akses real-time
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGoToCatalog}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#3C7A89] hover:bg-[#316673] text-white font-display font-bold text-sm shadow-[0_8px_20px_rgba(60,122,137,0.22)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Buka Katalog Aplikasi</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={onGoToAdminMenus}
                  className="inline-flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-white/90 hover:bg-white border border-[#CBE0EE] text-[#1E445D] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#3C7A89]" />
                  <span>Kelola Menu</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToAdmin}
                  className="inline-flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-white/80 hover:bg-white border border-[#CBE0EE] text-[#1E445D] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#3C7A89]" />
                  <span>Dashboard Admin</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* One-click seed banner for Admin if portal not yet initialized */}
      {isAdmin && !settings.seeded && activeAppsCount === 0 && onSeedInitial && (
        <div className="rounded-2xl bg-[#FEF3D1] border border-[#F5DC93] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#6E5010]">
              Inisialisasi Katalog, Menu Navigasi & Kode Awal MomDadPintar
            </h2>
            <p className="text-xs text-[#7E5E18] mt-0.5">
              Isi otomatis 6 aplikasi starter, 10 kartu menu navigasi, dan kode verifikasi awal{' '}
              <span className="font-mono font-bold">MEMBER123</span> dalam satu klik.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedClick}
            className="px-4 py-2.5 rounded-xl bg-[#2B4358] hover:bg-[#223547] text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {seeding ? 'Menyiapkan...' : 'Muat Data Awal Sekarang'}
          </button>
        </div>
      )}

      {/* Vibrant & Soft Pastel Dynamic Menu Navigation Grid */}
      <section aria-label="Menu Navigasi Utama" className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#3C7A89]" />
            <h2 className="font-display text-base font-extrabold text-[#16354C]">
              Jelajahi Menu Portal
            </h2>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={onGoToAdminMenus}
              className="text-xs font-bold text-[#2F6A7E] hover:text-[#1D4B5E] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah / Edit Menu Navigasi</span>
            </button>
          )}
        </div>

        {displayMenus.length === 0 ? (
          <div className="rounded-[26px] bg-white border border-[#DCEAF3] p-10 text-center space-y-2">
            <p className="font-display text-base font-bold text-[#1A3347]">
              Belum ada Menu Navigasi yang aktif
            </p>
            <p className="text-xs text-[#607A8E]">
              Admin dapat menambahkan kartu menu baru melalui Dashboard Admin → tab Menu Navigasi.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {displayMenus.map((item) => {
              const theme = PASTEL_THEMES[item.pastelTheme] || PASTEL_THEMES.pastelBabyBlue;
              const isDirectLink =
                item.actionType === 'url' && Boolean(item.url) && !item.modalBody.trim();
              const baseCardClass = `group relative overflow-hidden ${theme.cardBg} rounded-[26px] border ${theme.cardBorder} p-5 text-center shadow-[0_8px_22px_rgba(36,54,71,0.06)] hover:shadow-[0_16px_32px_rgba(36,54,71,0.11)] hover:-translate-y-1 transition-all duration-200 flex flex-col items-center justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3C7A89]`;

              if (isDirectLink) {
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={baseCardClass}
                  >
                    {renderCardInner(item)}
                  </a>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.actionType === 'catalog') {
                      onGoToCatalog();
                    } else {
                      setActiveModal(item);
                    }
                  }}
                  className={baseCardClass}
                >
                  {renderCardInner(item)}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Centered Real-time Clock & Date Widget */}
      <div className="pt-2 flex justify-center">
        <LiveClockBadge variant="pill" />
      </div>

      {/* Color-Matched Info Modal for Navigation Menu Items */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1B2F40]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          {(() => {
            const modalTheme =
              PASTEL_THEMES[activeModal.pastelTheme] || PASTEL_THEMES.pastelBabyBlue;
            const paragraphs = (activeModal.modalBody || '')
              .split(/\n+/)
              .map((p) => p.trim())
              .filter(Boolean);

            return (
              <div
                className="w-full max-w-lg bg-white rounded-[30px] border border-[#DCEAF3] shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className={`${modalTheme.cardBg} px-6 py-5 border-b ${modalTheme.divider} flex items-start justify-between gap-4`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl ${modalTheme.iconBg} ${modalTheme.iconText} flex items-center justify-center shrink-0 shadow-sm overflow-hidden`}
                    >
                      <AppIcon name={activeModal.iconName} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-extrabold text-[#143D59] leading-snug">
                        {activeModal.modalTitle || activeModal.title}
                      </h3>
                      {activeModal.subtitle && (
                        <p className="text-xs text-[#4C6A80] mt-0.5">{activeModal.subtitle}</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="w-9 h-9 rounded-xl bg-white/85 hover:bg-white text-[#456075] flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Tutup dialog"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 space-y-5">
                  <div className="space-y-3 text-sm text-[#3E586D] leading-relaxed">
                    {paragraphs.length > 0 ? (
                      paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)
                    ) : (
                      <p>{activeModal.subtitle || 'Informasi menu portal MomDadPintar.'}</p>
                    )}
                  </div>

                  <div className="pt-3 flex flex-wrap items-center justify-end gap-3 border-t border-[#EAF2F7]">
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#546E82] hover:bg-[#F2F7FA] transition-colors cursor-pointer"
                    >
                      Tutup
                    </button>

                    {activeModal.url ? (
                      <a
                        href={activeModal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                      >
                        <span>{activeModal.actionLabel || 'Buka Tautan'}</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveModal(null);
                          onGoToCatalog();
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>{activeModal.actionLabel || 'Lihat Katalog Aplikasi'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
