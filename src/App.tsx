import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  History,
  LayoutGrid,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import { AdminCodeModal } from './components/AdminCodeModal';
import { AdminDashboard } from './components/AdminDashboard';
import { AppCatalog } from './components/AppCatalog';
import { AppDetailModal } from './components/AppDetailModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveClockBadge } from './components/LiveClockBadge';
import { MyHistoryView } from './components/MyHistoryView';
import { NavigationHub } from './components/NavigationHub';
import { UserProfileView } from './components/UserProfileView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { DEFAULT_PORTAL_SETTINGS, getDefaultAvatarForName, getProfileAvatar } from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  fetchPortalSettings,
  recordAppOpen,
  seedInitialPortalData,
  seedStarterNavMenus,
  verifyAdminCodeDirect,
  verifyPortalCodeDirect,
} from './services/firestoreService';
import type {
  AccessLog,
  AppCard,
  NavMenuItem,
  PortalSettings,
  UserProfile,
  VerificationCode,
  ViewMode,
} from './types';

const SESSION_STORAGE_KEY = 'mdp_portal_session_uid';

function readStoredSessionId(): string | null {
  try {
    const val = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return val && /^(mem|adm)_[a-zA-Z0-9_-]{8,}$/.test(val) ? val : null;
  } catch {
    return null;
  }
}

function saveStoredSessionId(id: string | null) {
  try {
    if (id) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, id);
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

function MainPortal() {
  const [sessionId, setSessionId] = useState<string | null>(() => readStoredSessionId());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState<boolean>(() => !readStoredSessionId());

  const [settings, setSettings] = useState<PortalSettings>(DEFAULT_PORTAL_SETTINGS);
  const [apps, setApps] = useState<AppCard[]>([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [navMenus, setNavMenus] = useState<NavMenuItem[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [codes, setCodes] = useState<VerificationCode[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>('hub');
  const [adminInitialTab, setAdminInitialTab] = useState<
    'overview' | 'apps' | 'menus' | 'codes' | 'users' | 'settings'
  >('overview');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(id);
  }, [toast]);

  // 1. Live portalSettings listener (always active so Welcome Screen shows live branding)
  useEffect(() => {
    const path = 'portalSettings/main';
    const unsubscribe = onSnapshot(
      doc(db, 'portalSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_PORTAL_SETTINGS, ...(snap.data() as PortalSettings) });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsubscribe;
  }, []);

  // 2. Real-time listener on active session profile (mem_* or adm_*)
  useEffect(() => {
    if (!sessionId) {
      setProfile(null);
      setProfileLoaded(true);
      return;
    }

    setProfileLoaded(false);
    const path = `users/${sessionId}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', sessionId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          if (data.status === 'suspended' || !data.isVerified) {
            setProfile(null);
            setSessionId(null);
            saveStoredSessionId(null);
            notify('Sesi Anda dinonaktifkan oleh Admin. Silakan masukkan kode verifikasi aktif.');
          } else {
            setProfile(data);
          }
        } else {
          setProfile(null);
          setSessionId(null);
          saveStoredSessionId(null);
        }
        setProfileLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsubscribe;
  }, [sessionId, notify]);

  const isAdmin = Boolean(profile && profile.role === 'admin' && sessionId?.startsWith('adm_'));
  const canAccessPortal = Boolean(
    sessionId && profile && profile.isVerified && profile.status === 'active'
  );

  // 3. Real-time Apps Catalog subscription
  useEffect(() => {
    if (!canAccessPortal) {
      setApps([]);
      setAppsLoading(false);
      return;
    }
    setAppsLoading(true);
    const path = 'apps';
    const q = isAdmin
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('active', '==', true), limit(100));

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppCard, 'id'>),
        }));
        setApps(list);
        setAppsLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [canAccessPortal, isAdmin]);

  // 3b. Real-time Navigation Hub Menus subscription
  useEffect(() => {
    if (!canAccessPortal) {
      setNavMenus([]);
      return;
    }
    const path = 'navMenus';
    const q = isAdmin
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('active', '==', true), limit(100));

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<NavMenuItem, 'id'>),
        }));
        list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setNavMenus(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [canAccessPortal, isAdmin]);

  // 4. Real-time Access Logs subscription
  useEffect(() => {
    if (!canAccessPortal || !sessionId) {
      setLogs([]);
      return;
    }
    const path = 'accessLogs';
    const q = isAdmin
      ? query(collection(db, path), orderBy('openedAt', 'desc'), limit(200))
      : query(collection(db, path), where('userId', '==', sessionId), limit(60));

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AccessLog, 'id'>),
        }));
        list.sort((a, b) => (b.openedAt?.toMillis?.() ?? 0) - (a.openedAt?.toMillis?.() ?? 0));
        setLogs(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [canAccessPortal, sessionId, isAdmin]);

  // 5. Admin-only real-time subscriptions (Users & Verification Codes)
  useEffect(() => {
    if (!canAccessPortal || !isAdmin) {
      setAllUsers([]);
      setCodes([]);
      return;
    }

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as UserProfile);
        list.sort((a, b) => (b.totalOpens || 0) - (a.totalOpens || 0));
        setAllUsers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    );

    const unsubCodes = onSnapshot(
      query(collection(db, 'verificationCodes'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<VerificationCode, 'id'>),
        }));
        setCodes(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'verificationCodes');
      }
    );

    return () => {
      unsubUsers();
      unsubCodes();
    };
  }, [canAccessPortal, isAdmin]);

  // Direct Verification Code Entry on Welcome Screen (supports BOTH Member codes & Admin code!)
  const handleSubmitVerificationCode = async (code: string, displayName: string) => {
    const res = await verifyPortalCodeDirect(code, displayName, sessionId);
    if (res.ok && res.sessionId) {
      saveStoredSessionId(res.sessionId);
      setSessionId(res.sessionId);
      setViewMode('hub');
      notify(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  // Direct Admin Code Entry via AdminCodeModal (No email / Google popup!)
  const handleVerifyAdminCode = async (code: string) => {
    const res = await verifyAdminCodeDirect(code, profile?.displayName);
    if (res.ok && res.sessionId) {
      saveStoredSessionId(res.sessionId);
      setSessionId(res.sessionId);
      setShowAdminModal(false);
      setAdminInitialTab('overview');
      setViewMode('admin');
      notify(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  const handleSignOut = () => {
    setSelectedAppId(null);
    setViewMode('hub');
    saveStoredSessionId(null);
    setSessionId(null);
    setProfile(null);
  };

  const handleManualSeed = async () => {
    if (!sessionId || !isAdmin) return;
    const didSeed = await seedInitialPortalData(sessionId);
    const refreshed = await fetchPortalSettings();
    setSettings(refreshed);
    notify(
      didSeed
        ? 'Berhasil memuat 6 aplikasi awal, 10 menu navigasi & kode verifikasi MEMBER123.'
        : 'Data awal sudah pernah dimuat sebelumnya.'
    );
  };

  const handleSeedNavMenus = async () => {
    if (!sessionId || !isAdmin) return;
    await seedStarterNavMenus(sessionId);
    notify('Berhasil memuat 10 kartu Menu Navigasi bawaan yang siap diedit.');
  };

  const handleOpenApp = async (app: AppCard) => {
    if (!profile) return;
    await recordAppOpen(app, profile);
    notify(`Membuka ${app.title} — statistik diperbarui secara real-time.`);
  };

  const selectedApp = useMemo(
    () => (selectedAppId ? apps.find((a) => a.id === selectedAppId) ?? null : null),
    [apps, selectedAppId]
  );

  const activeAppsCount = useMemo(() => apps.filter((a) => a.active).length, [apps]);
  const totalOpensCount = useMemo(
    () => apps.reduce((sum, a) => sum + (a.openCount || 0), 0),
    [apps]
  );
  const myLogs = useMemo(
    () => (sessionId ? logs.filter((l) => l.userId === sessionId) : []),
    [logs, sessionId]
  );

  // Welcome / Direct Verification Code Screen
  if (!profileLoaded) {
    return (
      <div className="min-h-screen bg-[#EAF2F8] flex items-center justify-center text-sm font-medium text-[#466277]">
        Memuat portal MomDadPintar Grows Digital...
      </div>
    );
  }

  if (!canAccessPortal || !profile) {
    return (
      <>
        <WelcomeScreen
          settings={settings}
          onSubmitVerificationCode={handleSubmitVerificationCode}
          onOpenAdminModal={() => setShowAdminModal(true)}
        />
        {showAdminModal && (
          <AdminCodeModal
            onClose={() => setShowAdminModal(false)}
            onVerifyAdminCode={handleVerifyAdminCode}
          />
        )}
      </>
    );
  }

  const navItems: {
    id: ViewMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
  }[] = [
    { id: 'hub', label: 'Menu Navigasi', icon: Compass },
    { id: 'catalog', label: 'Katalog Aplikasi', icon: LayoutGrid },
    { id: 'popular', label: 'Terpopuler', icon: Flame },
    { id: 'history', label: 'Riwayat Saya', icon: History },
    { id: 'profile', label: 'Profil Saya', icon: UserCircle2 },
    { id: 'admin', label: 'Dashboard Admin', icon: ShieldCheck, adminOnly: true },
  ];

  const pageTitleMap: Record<ViewMode, string> = {
    hub: 'Menu Navigasi',
    catalog: 'Katalog Aplikasi',
    popular: 'Aplikasi Terpopuler',
    history: 'Riwayat Saya',
    profile: 'Profil Saya',
    admin: 'Dashboard Admin',
  };

  const navigateTo = (mode: ViewMode) => {
    setViewMode(mode);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-5 text-[#1B374D] select-none">
      <div>
        {/* User Identity Header in soft pastel palette */}
        <div className="text-center pt-2 pb-6 border-b border-[#CDE0EE]">
          <img
            src={getProfileAvatar(profile.displayName, profile.photoUrl)}
            alt={profile.displayName}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = getDefaultAvatarForName(profile.displayName);
            }}
            className="w-20 h-20 mx-auto rounded-full object-cover border-[3px] border-white shadow-sm bg-white"
          />
          <h2 className="font-display text-base font-extrabold mt-3 truncate px-2 text-[#16354C]">
            Halo, {profile.displayName}!
          </h2>
          <p className="text-xs text-[#4C6D84] mt-0.5 font-mono font-medium tabular-nums">
            {activeAppsCount} aplikasi tersedia
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="mt-5 space-y-1.5" aria-label="Navigasi Portal">
          {navItems
            .filter((item) => !item.adminOnly || isAdmin)
            .map((item) => {
              const Icon = item.icon;
              const isActive = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-[#19455E] shadow-[0_6px_18px_rgba(36,54,71,0.08)] border border-[#D4E5F2]'
                      : 'text-[#3C5C73] hover:bg-white/60 hover:text-[#16354C]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#3C7A89]' : 'text-[#5A7B92]'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>
      </div>

      {/* Bottom Admin Access Card in soft pastel */}
      <div className="mt-6 pt-4">
        <div className="rounded-2xl bg-white/85 border border-[#D0E2F0] p-4 text-center space-y-2.5 shadow-xs">
          <div className="w-10 h-10 mx-auto rounded-xl bg-[#DFF0FE] text-[#265B7A] flex items-center justify-center">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#17364E]">
              {isAdmin ? 'Mode Admin Aktif' : 'Akses Admin'}
            </div>
            <p className="text-[11px] text-[#557389] leading-snug mt-0.5">
              {isAdmin
                ? 'Kelola kartu aplikasi, kode verifikasi & pantau akses real-time.'
                : 'Kelola kartu aplikasi & pantau siapa yang akses secara real-time.'}
            </p>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                setAdminInitialTab('overview');
                navigateTo('admin');
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Buka Dashboard Admin
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setShowAdminModal(true);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Masuk Admin
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#E9F2F8] p-2.5 sm:p-4 lg:p-5">
      <div className="max-w-[1440px] mx-auto min-h-[calc(100vh-2.5rem)] rounded-[32px] bg-[#F7FBFE] border border-white shadow-[0_18px_50px_rgba(36,54,71,0.07)] flex overflow-hidden">
        {/* Desktop Soft Pastel Sidebar */}
        <aside className="hidden lg:block w-[264px] shrink-0 bg-gradient-to-b from-[#E3F0F8] via-[#E8F3FA] to-[#EDF5F9] border-r border-[#D5E5F1] rounded-l-[32px]">
          <div className="sticky top-0 h-[calc(100vh-2.5rem)] overflow-y-auto">
            {sidebarContent}
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-[#182B3A]/40 backdrop-blur-xs flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              className="w-72 max-w-[82vw] bg-gradient-to-b from-[#E3F0F8] to-[#EDF5F9] h-full overflow-y-auto relative shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white/80 text-[#284054] flex items-center justify-center cursor-pointer"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Workspace Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Clean Top Header Bar */}
          <header className="px-4 sm:px-7 py-4 border-b border-[#E1EDF5] bg-[#F7FBFE]/95 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden w-10 h-10 rounded-xl bg-white border border-[#D8E6F0] text-[#284054] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Buka navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1A3347] truncate">
                  {pageTitleMap[viewMode]}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <LiveClockBadge variant="compact" />
              <button
                type="button"
                onClick={handleSignOut}
                className="h-10 px-4 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </header>

          {/* Main Content Viewport */}
          <main className="flex-1 px-4 sm:px-7 py-6 overflow-y-auto">
            {viewMode === 'hub' && (
              <NavigationHub
                profile={profile}
                isAdmin={isAdmin}
                settings={settings}
                navMenus={navMenus}
                activeAppsCount={activeAppsCount}
                totalOpensCount={totalOpensCount}
                onGoToCatalog={() => navigateTo('catalog')}
                onGoToAdmin={() => {
                  setAdminInitialTab('overview');
                  navigateTo('admin');
                }}
                onGoToAdminMenus={() => {
                  setAdminInitialTab('menus');
                  navigateTo('admin');
                }}
                onSeedInitial={isAdmin ? handleManualSeed : undefined}
              />
            )}

            {viewMode === 'catalog' && (
              <AppCatalog
                apps={apps}
                profile={profile}
                settings={settings}
                isAdmin={isAdmin}
                loading={appsLoading}
                onSelectApp={(app) => setSelectedAppId(app.id)}
                onGoToPopular={() => navigateTo('popular')}
                onGoToAdminAdd={() => {
                  setAdminInitialTab('apps');
                  navigateTo('admin');
                }}
              />
            )}

            {viewMode === 'popular' && (
              <AppCatalog
                apps={apps}
                profile={profile}
                settings={settings}
                isAdmin={isAdmin}
                popularOnly
                loading={appsLoading}
                onSelectApp={(app) => setSelectedAppId(app.id)}
                onGoToPopular={() => navigateTo('popular')}
                onGoToAdminAdd={() => {
                  setAdminInitialTab('apps');
                  navigateTo('admin');
                }}
              />
            )}

            {viewMode === 'history' && (
              <MyHistoryView
                logs={myLogs}
                apps={apps}
                onSelectApp={(app) => setSelectedAppId(app.id)}
              />
            )}

            {viewMode === 'profile' && (
              <UserProfileView profile={profile} onNotify={notify} />
            )}

            {viewMode === 'admin' && isAdmin && (
              <AdminDashboard
                adminUid={profile.uid}
                apps={apps}
                navMenus={navMenus}
                logs={logs}
                users={allUsers}
                codes={codes}
                settings={settings}
                initialTab={adminInitialTab}
                onSettingsUpdated={setSettings}
                onSeedInitial={handleManualSeed}
                onSeedNavMenus={handleSeedNavMenus}
                onNotify={notify}
              />
            )}
          </main>
        </div>
      </div>

      {/* Play Store App Detail Modal */}
      {selectedApp && (
        <AppDetailModal
          app={selectedApp}
          profile={profile}
          onClose={() => setSelectedAppId(null)}
          onOpenApp={handleOpenApp}
        />
      )}

      {/* Direct Admin Code Modal (No Email Required) */}
      {showAdminModal && (
        <AdminCodeModal
          onClose={() => setShowAdminModal(false)}
          onVerifyAdminCode={handleVerifyAdminCode}
        />
      )}

      {/* Clean Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#243B4F] text-white px-4 py-3 rounded-2xl shadow-xl border border-white/10 flex items-center gap-2.5 text-xs sm:text-sm font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-[#6CD4A7] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainPortal />
    </ErrorBoundary>
  );
}
