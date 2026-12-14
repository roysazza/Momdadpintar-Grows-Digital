import React, { useMemo, useState } from 'react';
import {
  Activity,
  AppWindow,
  Check,
  Compass,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  KeyRound,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Shield,
  ShieldOff,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import {
  ACCESS_TYPE_PRESETS,
  APP_CATEGORIES,
  formatAccessTypeLabel,
  ICON_OPTIONS,
  PASTEL_THEMES,
  QUICK_EMOJI_ICONS,
} from '../constants';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import {
  adminDeleteUser,
  adminToggleUserAdminRole,
  adminUpdateUser,
  createAppCard,
  createNavMenu,
  createVerificationCode,
  deleteAppCard,
  deleteNavMenu,
  deleteVerificationCode,
  fetchAdminAccessCode,
  savePortalCustomOptions,
  savePortalSettings,
  toggleVerificationCodeStatus,
  updateAdminAccessCode,
  updateAppCard,
  updateNavMenu,
  type AppFormPayload,
  type NavMenuFormPayload,
} from '../services/firestoreService';
import type {
  AccessLog,
  AppCard,
  NavMenuActionType,
  NavMenuItem,
  PastelTheme,
  PortalSettings,
  UserProfile,
  VerificationCode,
} from '../types';
import { formatShortDateTime } from '../utils/dateTime';
import { exportAccessLogsCsv, exportFullReportXlsx } from '../utils/exportSpreadsheet';
import { AppIcon } from './AppIcon';

type AdminTab = 'overview' | 'apps' | 'menus' | 'codes' | 'users' | 'settings';

interface AdminDashboardProps {
  adminUid: string;
  apps: AppCard[];
  navMenus: NavMenuItem[];
  logs: AccessLog[];
  users: UserProfile[];
  codes: VerificationCode[];
  settings: PortalSettings;
  initialTab?: AdminTab;
  onSettingsUpdated: (next: PortalSettings) => void;
  onSeedInitial: () => Promise<void>;
  onSeedNavMenus: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const EMPTY_APP_FORM: AppFormPayload = {
  title: '',
  developer: 'MomDadPintar Studio',
  category: 'Tumbuh Kembang',
  shortDescription: '',
  fullDescription: '',
  features: [],
  url: '',
  iconName: 'Baby',
  pastelTheme: 'sky',
  accessType: 'gratis',
  accessNote: 'Akses Sepuasnya',
  version: 'v1.0.0',
  active: true,
};

const EMPTY_MENU_FORM: NavMenuFormPayload = {
  title: '',
  subtitle: '',
  iconName: 'Sparkles',
  pastelTheme: 'pastelBabyBlue',
  actionType: 'modal',
  url: '',
  modalTitle: '',
  modalBody: '',
  actionLabel: 'Buka Tautan',
  order: 11,
  active: true,
};

const BRIGHT_THEME_KEYS = (Object.keys(PASTEL_THEMES) as PastelTheme[]).filter(
  (k) => PASTEL_THEMES[k].group === 'bright'
);
const SOFT_PASTEL_THEME_KEYS = (Object.keys(PASTEL_THEMES) as PastelTheme[]).filter(
  (k) => PASTEL_THEMES[k].group === 'pastel'
);

export function AdminDashboard({
  adminUid,
  apps,
  navMenus,
  logs,
  users,
  codes,
  settings,
  initialTab = 'overview',
  onSettingsUpdated,
  onSeedInitial,
  onSeedNavMenus,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  // Overview filters & per-app visitor inspection
  const [logSearch, setLogSearch] = useState('');
  const [logAppFilter, setLogAppFilter] = useState<string>('all');
  const [inspectedApp, setInspectedApp] = useState<AppCard | null>(null);

  // App CRUD modal state
  const [showAppModal, setShowAppModal] = useState(false);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [appForm, setAppForm] = useState<AppFormPayload>(EMPTY_APP_FORM);
  const [featuresText, setFeaturesText] = useState('');
  const [savingApp, setSavingApp] = useState(false);
  const [savingOptionList, setSavingOptionList] = useState(false);

  // Navigation Menu CRUD modal state
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [menuForm, setMenuForm] = useState<NavMenuFormPayload>(EMPTY_MENU_FORM);
  const [savingMenu, setSavingMenu] = useState(false);
  const [seedingMenus, setSeedingMenus] = useState(false);

  // Verification code creation state & Admin code editor
  const [newCode, setNewCode] = useState('');
  const [newCodeLabel, setNewCodeLabel] = useState('');
  const [newCodeMaxUses, setNewCodeMaxUses] = useState<number>(0);
  const [creatingCode, setCreatingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [adminAccessCode, setAdminAccessCode] = useState('');
  const [savingAdminCode, setSavingAdminCode] = useState(false);

  React.useEffect(() => {
    void fetchAdminAccessCode().then((c) => setAdminAccessCode(c));
  }, []);

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Users search & edit modal
  const [userSearch, setUserSearch] = useState('');
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserStatus, setEditUserStatus] = useState<'active' | 'suspended'>('active');
  const [editUserVerified, setEditUserVerified] = useState(true);
  const [savingUser, setSavingUser] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<PortalSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  React.useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  // Confirm delete state (no window.confirm)
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'app' | 'menu' | 'code' | 'user';
    id: string;
    label: string;
  } | null>(null);

  const totalOpens = useMemo(
    () => apps.reduce((sum, a) => sum + (a.openCount || 0), 0),
    [apps]
  );

  const activeCodesCount = useMemo(
    () => codes.filter((c) => c.active).length,
    [codes]
  );

  // Managed Kategori & Tipe Akses lists (can add & delete anytime!)
  const managedCategories = useMemo(
    () => (Array.isArray(settings.customCategories) ? settings.customCategories : APP_CATEGORIES),
    [settings.customCategories]
  );

  const managedAccessTypes = useMemo(
    () =>
      Array.isArray(settings.customAccessTypes)
        ? settings.customAccessTypes
        : ACCESS_TYPE_PRESETS.map((p) => p.value),
    [settings.customAccessTypes]
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((log) => {
      if (logAppFilter !== 'all' && log.appId !== logAppFilter) return false;
      if (!q) return true;
      return (
        log.userName.toLowerCase().includes(q) ||
        log.userEmail.toLowerCase().includes(q) ||
        log.appTitle.toLowerCase().includes(q) ||
        log.verifiedCode.toLowerCase().includes(q)
      );
    });
  }, [logs, logSearch, logAppFilter]);

  // Aggregated "Who opened which app & how many times"
  const userAppBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        userName: string;
        userEmail: string;
        verifiedCode: string;
        appTitle: string;
        count: number;
        lastOpenedAt: AccessLog['openedAt'];
      }
    >();
    for (const log of filteredLogs) {
      const key = `${log.userId}__${log.appId}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          userName: log.userName,
          userEmail: log.userEmail,
          verifiedCode: log.verifiedCode,
          appTitle: log.appTitle,
          count: 1,
          lastOpenedAt: log.openedAt,
        });
      } else {
        existing.count += 1;
        const currMs = log.openedAt?.toMillis?.() ?? 0;
        const prevMs = existing.lastOpenedAt?.toMillis?.() ?? 0;
        if (currMs > prevMs) existing.lastOpenedAt = log.openedAt;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [filteredLogs]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.verifiedCode.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  // Handlers
  const openAddAppModal = () => {
    setEditingAppId(null);
    setAppForm(EMPTY_APP_FORM);
    setFeaturesText('');
    setShowAppModal(true);
  };

  const openEditAppModal = (app: AppCard) => {
    setEditingAppId(app.id);
    setAppForm({
      title: app.title,
      developer: app.developer,
      category: app.category,
      shortDescription: app.shortDescription,
      fullDescription: app.fullDescription,
      features: app.features,
      url: app.url,
      iconName: app.iconName,
      pastelTheme: app.pastelTheme,
      accessType: app.accessType,
      accessNote: app.accessNote,
      version: app.version,
      active: app.active,
    });
    setFeaturesText((app.features || []).join('\n'));
    setShowAppModal(true);
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appForm.title.trim() || !appForm.url.trim()) {
      onNotify('Nama aplikasi dan tautan URL wajib diisi.');
      return;
    }
    setSavingApp(true);
    try {
      const payload: AppFormPayload = {
        ...appForm,
        features: featuresText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 10),
      };
      if (editingAppId) {
        await updateAppCard(editingAppId, payload);
        onNotify(`Aplikasi "${payload.title}" berhasil diperbarui.`);
      } else {
        await createAppCard(payload, adminUid);
        onNotify(`Aplikasi "${payload.title}" berhasil ditambahkan ke katalog.`);
      }
      setShowAppModal(false);
    } finally {
      setSavingApp(false);
    }
  };

  // Custom Kategori & Tipe Akses add / delete / reset handlers
  const handleAddSavedCategory = async (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (managedCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      onNotify(`Kategori "${clean}" sudah ada di daftar pilihan.`);
      return;
    }
    setSavingOptionList(true);
    try {
      const nextList = [...managedCategories, clean].slice(0, 30);
      const updated = await savePortalCustomOptions(settings, { customCategories: nextList });
      onSettingsUpdated(updated);
      onNotify(`Kategori "${clean}" ditambahkan ke daftar pilihan.`);
    } finally {
      setSavingOptionList(false);
    }
  };

  const handleDeleteSavedCategory = async (target: string) => {
    setSavingOptionList(true);
    try {
      const nextList = managedCategories.filter((c) => c !== target);
      const updated = await savePortalCustomOptions(settings, { customCategories: nextList });
      onSettingsUpdated(updated);
      onNotify(`Kategori "${target}" dihapus dari daftar pilihan.`);
    } finally {
      setSavingOptionList(false);
    }
  };

  const handleResetCategories = async () => {
    setSavingOptionList(true);
    try {
      const updated = await savePortalCustomOptions(settings, { customCategories: APP_CATEGORIES });
      onSettingsUpdated(updated);
      onNotify('Daftar kategori dikembalikan ke bawaan.');
    } finally {
      setSavingOptionList(false);
    }
  };

  const handleAddSavedAccessType = async (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (managedAccessTypes.some((a) => a.toLowerCase() === clean.toLowerCase())) {
      onNotify(`Tipe akses "${clean}" sudah ada di daftar pilihan.`);
      return;
    }
    setSavingOptionList(true);
    try {
      const nextList = [...managedAccessTypes, clean].slice(0, 20);
      const updated = await savePortalCustomOptions(settings, { customAccessTypes: nextList });
      onSettingsUpdated(updated);
      onNotify(`Tipe akses "${clean}" ditambahkan ke daftar pilihan.`);
    } finally {
      setSavingOptionList(false);
    }
  };

  const handleDeleteSavedAccessType = async (target: string) => {
    setSavingOptionList(true);
    try {
      const nextList = managedAccessTypes.filter((a) => a !== target);
      const updated = await savePortalCustomOptions(settings, { customAccessTypes: nextList });
      onSettingsUpdated(updated);
      onNotify(`Tipe akses "${formatAccessTypeLabel(target)}" dihapus dari daftar pilihan.`);
    } finally {
      setSavingOptionList(false);
    }
  };

  const handleResetAccessTypes = async () => {
    setSavingOptionList(true);
    try {
      const defaults = ACCESS_TYPE_PRESETS.map((p) => p.value);
      const updated = await savePortalCustomOptions(settings, { customAccessTypes: defaults });
      onSettingsUpdated(updated);
      onNotify('Daftar tipe akses dikembalikan ke bawaan.');
    } finally {
      setSavingOptionList(false);
    }
  };

  // Navigation Menu CRUD handlers
  const openAddMenuModal = () => {
    setEditingMenuId(null);
    const nextOrder =
      navMenus.length > 0 ? Math.max(...navMenus.map((m) => m.order || 0)) + 1 : 1;
    setMenuForm({
      ...EMPTY_MENU_FORM,
      order: nextOrder,
    });
    setShowMenuModal(true);
  };

  const openEditMenuModal = (menu: NavMenuItem) => {
    setEditingMenuId(menu.id);
    setMenuForm({
      title: menu.title,
      subtitle: menu.subtitle,
      iconName: menu.iconName,
      pastelTheme: menu.pastelTheme,
      actionType: menu.actionType,
      url: menu.url,
      modalTitle: menu.modalTitle,
      modalBody: menu.modalBody,
      actionLabel: menu.actionLabel,
      order: menu.order,
      active: menu.active,
    });
    setShowMenuModal(true);
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuForm.title.trim()) {
      onNotify('Nama menu navigasi wajib diisi.');
      return;
    }
    if (menuForm.actionType === 'url' && !menuForm.url.trim()) {
      onNotify('Masukkan link URL untuk menu bertipe Link Langsung.');
      return;
    }
    setSavingMenu(true);
    try {
      if (editingMenuId) {
        await updateNavMenu(editingMenuId, menuForm);
        onNotify(`Menu navigasi "${menuForm.title}" berhasil diperbarui.`);
      } else {
        await createNavMenu(menuForm, adminUid);
        onNotify(`Menu navigasi "${menuForm.title}" berhasil ditambahkan.`);
      }
      setShowMenuModal(false);
    } finally {
      setSavingMenu(false);
    }
  };

  const handleGenerateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCode(`MDP-${suffix}`);
  };

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) {
      onNotify('Masukkan kode verifikasi terlebih dahulu.');
      return;
    }
    setCreatingCode(true);
    try {
      const res = await createVerificationCode({
        rawCode: newCode,
        label: newCodeLabel || 'Kode Akses Member',
        maxUses: newCodeMaxUses,
        createdBy: adminUid,
      });
      onNotify(res.message);
      if (res.ok) {
        setNewCode('');
        setNewCodeLabel('');
        setNewCodeMaxUses(0);
      }
    } finally {
      setCreatingCode(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1500);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const openEditUserModal = (u: UserProfile) => {
    setEditingUser(u);
    setEditUserName(u.displayName);
    setEditUserPhone(u.phone);
    setEditUserStatus(u.status);
    setEditUserVerified(u.isVerified);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      await adminUpdateUser(editingUser, {
        displayName: editUserName,
        phone: editUserPhone,
        status: editUserStatus,
        isVerified: editUserVerified,
      });
      onNotify(`Data pengguna "${editUserName}" berhasil diperbarui.`);
      setEditingUser(null);
    } finally {
      setSavingUser(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    if (target.type === 'app') {
      await deleteAppCard(target.id);
      onNotify(`Aplikasi "${target.label}" telah dihapus.`);
    } else if (target.type === 'menu') {
      await deleteNavMenu(target.id);
      onNotify(`Menu navigasi "${target.label}" telah dihapus.`);
    } else if (target.type === 'code') {
      await deleteVerificationCode(target.id);
      onNotify(`Kode "${target.label}" telah dihapus.`);
    } else if (target.type === 'user') {
      await adminDeleteUser(target.id);
      onNotify(`Data pengguna "${target.label}" telah dihapus.`);
    }
  };

  const handleExportXlsx = () => {
    const filename = exportFullReportXlsx({ apps, logs, users, codes });
    onNotify(`Laporan Excel berhasil diunduh (${filename}).`);
  };

  const handleExportCsv = () => {
    const filename = exportAccessLogsCsv(filteredLogs);
    onNotify(`File CSV log akses berhasil diunduh (${filename}).`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const merged: PortalSettings = {
        ...settingsForm,
        customCategories: settings.customCategories,
        customAccessTypes: settings.customAccessTypes,
      };
      await savePortalSettings(merged);
      onSettingsUpdated(merged);
      onNotify('Profil & pengaturan portal berhasil disimpan.');
    } finally {
      setSavingSettings(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Statistik & Log', icon: Activity },
    { id: 'apps', label: `Aplikasi (${apps.length})`, icon: AppWindow },
    { id: 'menus', label: `Menu Navigasi (${navMenus.length})`, icon: Compass },
    { id: 'codes', label: `Kode Verifikasi (${codes.length})`, icon: KeyRound },
    { id: 'users', label: `Pengguna (${users.length})`, icon: Users },
    { id: 'settings', label: 'Profil & Portal', icon: Settings },
  ];

  // Shared 30-Color Picker (20 Bright + 10 Soft Pastel)
  const renderThemeColorPicker = (
    selectedTheme: PastelTheme,
    onSelect: (theme: PastelTheme) => void
  ) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="text-xs font-bold text-[#365268]">
          Warna Kartu (20 Cerah + 10 Pastel Lembut)
        </label>
        <span className="text-xs font-semibold text-[#2A5E78]">
          Terpilih: {(PASTEL_THEMES[selectedTheme] || PASTEL_THEMES.sky).label}
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[#5B768B]">Warna Cerah (20):</div>
        <div className="grid grid-cols-10 gap-2">
          {BRIGHT_THEME_KEYS.map((themeKey) => {
            const t = PASTEL_THEMES[themeKey];
            const isSelected = selectedTheme === themeKey;
            return (
              <button
                key={themeKey}
                type="button"
                onClick={() => onSelect(themeKey)}
                className={`w-full aspect-square max-w-9 mx-auto rounded-full ${t.swatchBg} border-2 flex items-center justify-center transition-transform cursor-pointer ${
                  isSelected
                    ? 'border-[#1B374D] scale-110 shadow-sm ring-2 ring-[#1B374D]/20'
                    : 'border-white shadow-xs hover:scale-105'
                }`}
                title={t.label}
                aria-label={t.label}
              >
                {isSelected && <Check className="w-4 h-4 text-[#163247] stroke-[3]" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[#5B768B]">Warna Pastel Lembut (10):</div>
        <div className="grid grid-cols-10 gap-2">
          {SOFT_PASTEL_THEME_KEYS.map((themeKey) => {
            const t = PASTEL_THEMES[themeKey];
            const isSelected = selectedTheme === themeKey;
            return (
              <button
                key={themeKey}
                type="button"
                onClick={() => onSelect(themeKey)}
                className={`w-full aspect-square max-w-9 mx-auto rounded-full ${t.swatchBg} border-2 flex items-center justify-center transition-transform cursor-pointer ${
                  isSelected
                    ? 'border-[#1B374D] scale-110 shadow-sm ring-2 ring-[#1B374D]/20'
                    : 'border-white shadow-xs hover:scale-105'
                }`}
                title={t.label}
                aria-label={t.label}
              >
                {isSelected && <Check className="w-4 h-4 text-[#163247] stroke-[3]" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Admin Header + Export Actions */}
      <section className="rounded-[26px] bg-white border border-[#DCEAF3] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1A3347]">
            Dashboard Admin MomDadPintar
          </h1>
          <p className="text-sm text-[#5A7387] mt-0.5">
            Kelola kartu aplikasi, kode verifikasi, data pengguna, profil portal, dan pantau statistik akses real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-10 px-4 rounded-xl bg-[#EDF5FA] hover:bg-[#DFEEF7] text-[#21516C] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportXlsx}
            className="h-10 px-4 rounded-xl bg-[#2E855F] hover:bg-[#256E4E] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor Spreadsheet (.xlsx)</span>
          </button>
        </div>
      </section>

      {/* Admin Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#2B4358] text-white shadow-xs'
                  : 'bg-white text-[#4B667B] border border-[#DCEAF3] hover:bg-[#F5FAFD] hover:text-[#1A3347]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: OVERVIEW & REAL-TIME LOGS ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 4-column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#DFF0FE] border border-[#C1E0FB] p-5">
              <p className="text-xs font-semibold text-[#2A5A82]">Total Aplikasi Aktif</p>
              <p className="font-mono text-3xl font-bold text-[#183854] tabular-nums mt-2">
                {apps.filter((a) => a.active).length}
              </p>
              <p className="text-xs text-[#426F94] mt-1">dari {apps.length} kartu terdaftar</p>
            </div>

            <div className="rounded-2xl bg-[#D9F4E8] border border-[#B5E7D2] p-5">
              <p className="text-xs font-semibold text-[#1E6349]">Total Dibuka Real-Time</p>
              <p className="font-mono text-3xl font-bold text-[#144734] tabular-nums mt-2">
                {totalOpens}
              </p>
              <p className="text-xs text-[#317259] mt-1">akumulasi seluruh klik Buka</p>
            </div>

            <div className="rounded-2xl bg-[#EAE5FF] border border-[#D3C8FC] p-5">
              <p className="text-xs font-semibold text-[#4B398C]">Pengguna Terdaftar</p>
              <p className="font-mono text-3xl font-bold text-[#2F2261] tabular-nums mt-2">
                {users.length}
              </p>
              <p className="text-xs text-[#594799] mt-1">
                {users.filter((u) => u.isVerified).length} terverifikasi kode
              </p>
            </div>

            <div className="rounded-2xl bg-[#FEF3D1] border border-[#F8E09B] p-5">
              <p className="text-xs font-semibold text-[#7A5912]">Kode Verifikasi Aktif</p>
              <p className="font-mono text-3xl font-bold text-[#5A400A] tabular-nums mt-2">
                {activeCodesCount}
              </p>
              <p className="text-xs text-[#87651A] mt-1">dari {codes.length} total kode</p>
            </div>
          </div>

          {/* Per-App Real-Time Performance */}
          <div className="bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8F1F7] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#1A3347]">
                  Statistik Pembukaan per Aplikasi (Real-Time)
                </h2>
                <p className="text-xs text-[#5E788C]">
                  Urutan aplikasi berdasarkan jumlah pembukaan terbanyak dan pengguna unik.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddAppModal}
                className="px-3.5 py-2 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Aplikasi</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6FAFD] border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                    <th className="py-3 px-5">Aplikasi</th>
                    <th className="py-3 px-5">Kategori</th>
                    <th className="py-3 px-5 text-right">Total Dibuka</th>
                    <th className="py-3 px-5 text-right">Pengguna Unik</th>
                    <th className="py-3 px-5 text-right">Rating</th>
                    <th className="py-3 px-5 text-right">Pengakses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF5FA] text-sm">
                  {[...apps]
                    .sort((a, b) => b.openCount - a.openCount)
                    .map((app) => (
                      <tr key={app.id} className="hover:bg-[#FAFDFE]">
                        <td className="py-3 px-5 font-semibold text-[#1A3347]">{app.title}</td>
                        <td className="py-3 px-5 text-xs text-[#577287]">{app.category}</td>
                        <td className="py-3 px-5 text-right font-mono font-bold text-[#1D4B66] tabular-nums">
                          {app.openCount}×
                        </td>
                        <td className="py-3 px-5 text-right font-mono text-[#3E5D74] tabular-nums">
                          {app.uniqueUsersCount}
                        </td>
                        <td className="py-3 px-5 text-right font-mono text-[#4B667B] tabular-nums">
                          {app.ratingAvg.toFixed(1)} ({app.reviewCount})
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => setInspectedApp(app)}
                            className="px-3 py-1.5 rounded-lg bg-[#E9F4FA] hover:bg-[#D7EAF6] text-[#1E506B] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Lihat Pengakses
                          </button>
                        </td>
                      </tr>
                    ))}
                  {apps.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-[#6C8598]">
                        Belum ada aplikasi. Tambahkan aplikasi di tab Aplikasi atau klik Muat Data Awal.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Aggregated Who Opened What + How Many Times */}
          <div className="bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8F1F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#1A3347]">
                  Rekap Siapa Akses & Jumlah Buka per Aplikasi
                </h2>
                <p className="text-xs text-[#5E788C]">
                  Menampilkan siapa saja yang mengakses aplikasi tertentu beserta total berapa kali dibuka.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#758FA3] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Cari nama, email, kode..."
                    className="h-9 pl-8 pr-3 rounded-xl bg-[#F6FAFD] border border-[#D8E6F0] text-xs text-[#1C3548] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                  />
                </div>
                <select
                  value={logAppFilter}
                  onChange={(e) => setLogAppFilter(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-[#F6FAFD] border border-[#D8E6F0] text-xs font-medium text-[#1C3548] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                >
                  <option value="all">Semua Aplikasi</option>
                  {apps.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6FAFD] border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                    <th className="py-3 px-5">Pengguna</th>
                    <th className="py-3 px-5">Kode Akses</th>
                    <th className="py-3 px-5">Aplikasi Dibuka</th>
                    <th className="py-3 px-5 text-right">Jumlah Buka</th>
                    <th className="py-3 px-5 text-right">Terakhir Akses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF5FA] text-sm">
                  {userAppBreakdown.slice(0, 30).map((row) => (
                    <tr key={row.key} className="hover:bg-[#FAFDFE]">
                      <td className="py-3 px-5">
                        <div className="font-semibold text-[#1A3347]">{row.userName}</div>
                        <div className="text-xs text-[#647F94]">{row.userEmail}</div>
                      </td>
                      <td className="py-3 px-5 font-mono text-xs text-[#375A72]">
                        {row.verifiedCode || '-'}
                      </td>
                      <td className="py-3 px-5 font-medium text-[#244157]">{row.appTitle}</td>
                      <td className="py-3 px-5 text-right font-mono font-bold text-[#21664D] tabular-nums">
                        {row.count}×
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-xs text-[#547085] tabular-nums whitespace-nowrap">
                        {formatShortDateTime(row.lastOpenedAt)}
                      </td>
                    </tr>
                  ))}
                  {userAppBreakdown.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-[#6C8598]">
                        Belum ada aktivitas akses aplikasi yang tercatat.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Chronological Real-Time Access Log */}
          <div className="bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8F1F7]">
              <h2 className="font-display text-base font-bold text-[#1A3347]">
                Log Aktivitas Akses Terbaru ({filteredLogs.length})
              </h2>
              <p className="text-xs text-[#5E788C]">
                Riwayat kronologis setiap klik tombol Buka Aplikasi secara real-time.
              </p>
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#F6FAFD] z-10">
                  <tr className="border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                    <th className="py-3 px-5">Tanggal & Waktu</th>
                    <th className="py-3 px-5">Pengguna</th>
                    <th className="py-3 px-5">Aplikasi</th>
                    <th className="py-3 px-5">Kategori</th>
                    <th className="py-3 px-5">Kode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF5FA] text-xs sm:text-sm">
                  {filteredLogs.slice(0, 60).map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAFDFE]">
                      <td className="py-2.5 px-5 font-mono text-xs text-[#4C687D] tabular-nums whitespace-nowrap">
                        {formatShortDateTime(log.openedAt)}
                      </td>
                      <td className="py-2.5 px-5">
                        <span className="font-semibold text-[#1A3347]">{log.userName}</span>
                        <span className="text-xs text-[#6B8498] ml-1.5">({log.userEmail})</span>
                      </td>
                      <td className="py-2.5 px-5 font-medium text-[#22455E]">{log.appTitle}</td>
                      <td className="py-2.5 px-5 text-xs text-[#587287]">{log.appCategory}</td>
                      <td className="py-2.5 px-5 font-mono text-xs text-[#476479]">
                        {log.verifiedCode || '-'}
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-[#6C8598]">
                        Belum ada log akses yang sesuai filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: KELOLA APLIKASI ==================== */}
      {activeTab === 'apps' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1A3347]">
                Daftar Kartu Aplikasi & Tautan
              </h2>
              <p className="text-xs text-[#5D768B]">
                Tambah link aplikasi baru, ubah tema warna pastel, atau nonaktifkan sementara dari katalog.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {apps.length === 0 && (
                <button
                  type="button"
                  onClick={onSeedInitial}
                  className="h-10 px-4 rounded-xl bg-[#FEF3D1] hover:bg-[#F9E7B2] text-[#6E5010] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Muat 6 Aplikasi Awal</span>
                </button>
              )}
              <button
                type="button"
                onClick={openAddAppModal}
                className="h-10 px-4 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Link Aplikasi</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6FAFD] border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                    <th className="py-3.5 px-5">Aplikasi</th>
                    <th className="py-3.5 px-5">Kategori & Akses</th>
                    <th className="py-3.5 px-5">Tautan</th>
                    <th className="py-3.5 px-5 text-right">Statistik</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF5FA] text-sm">
                  {apps.map((app) => {
                    const theme = PASTEL_THEMES[app.pastelTheme] || PASTEL_THEMES.sky;
                    return (
                      <tr key={app.id} className="hover:bg-[#FAFDFE]">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-xl ${theme.iconBg} ${theme.iconText} flex items-center justify-center shrink-0 overflow-hidden`}
                            >
                              <AppIcon name={app.iconName} className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-[#1A3347] truncate max-w-[200px]">
                                {app.title}
                              </div>
                              <div className="text-xs text-[#647F94] font-mono">{app.version}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#4C677B]">
                          <div className="font-semibold text-[#233E52]">{app.category}</div>
                          <div>{formatAccessTypeLabel(app.accessType)}</div>
                        </td>
                        <td className="py-3.5 px-5">
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-xs text-[#2E6A85] hover:underline block truncate max-w-[210px]"
                          >
                            {app.url}
                          </a>
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono text-xs tabular-nums">
                          <div className="font-bold text-[#1A3347]">{app.openCount}× dibuka</div>
                          <div className="text-[#627C91]">{app.uniqueUsersCount} user</div>
                        </td>
                        <td className="py-3.5 px-5 text-xs font-semibold">
                          <span className={app.active ? 'text-[#217052]' : 'text-[#A04536]'}>
                            {app.active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditAppModal(app)}
                            className="p-2 rounded-lg text-[#35637C] hover:bg-[#EAF4FA] transition-colors cursor-pointer"
                            title="Edit aplikasi"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({ type: 'app', id: app.id, label: app.title })
                            }
                            className="p-2 rounded-lg text-[#B54B3A] hover:bg-[#FDECE8] transition-colors ml-1 cursor-pointer"
                            title="Hapus aplikasi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {apps.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-[#6B8498]">
                        Belum ada kartu aplikasi di katalog.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2B: KELOLA MENU NAVIGASI ==================== */}
      {activeTab === 'menus' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1A3347]">
                Kelola Kartu Menu Navigasi
              </h2>
              <p className="text-xs text-[#5D768B]">
                Tambah, ubah warna cerah/pastel, atur ikon, atau hapus menu navigasi yang tampil sebelum katalog aplikasi.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              {navMenus.length === 0 && (
                <button
                  type="button"
                  disabled={seedingMenus}
                  onClick={async () => {
                    setSeedingMenus(true);
                    try {
                      await onSeedNavMenus();
                    } finally {
                      setSeedingMenus(false);
                    }
                  }}
                  className="h-10 px-4 rounded-xl bg-[#FEF3D1] hover:bg-[#F9E7B2] text-[#6E5010] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{seedingMenus ? 'Memuat...' : 'Muat 10 Menu Awal'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={openAddMenuModal}
                className="h-10 px-4 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Menu Navigasi</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6FAFD] border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                    <th className="py-3.5 px-5">Urutan</th>
                    <th className="py-3.5 px-5">Menu & Ikon</th>
                    <th className="py-3.5 px-5">Tipe Aksi & Tautan</th>
                    <th className="py-3.5 px-5">Warna</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF5FA] text-sm">
                  {navMenus.map((menu) => {
                    const theme = PASTEL_THEMES[menu.pastelTheme] || PASTEL_THEMES.pastelBabyBlue;
                    const actionText =
                      menu.actionType === 'catalog'
                        ? 'Buka Katalog Aplikasi'
                        : menu.actionType === 'url'
                          ? 'Link Langsung'
                          : 'Popup Panduan / Info';
                    return (
                      <tr key={menu.id} className="hover:bg-[#FAFDFE]">
                        <td className="py-3.5 px-5 font-mono text-xs font-bold text-[#4B667B] tabular-nums">
                          #{menu.order}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-xl ${theme.iconBg} ${theme.iconText} flex items-center justify-center shrink-0 overflow-hidden`}
                            >
                              <AppIcon name={menu.iconName} className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-[#1A3347] truncate max-w-[220px]">
                                {menu.title}
                              </div>
                              <div className="text-xs text-[#647F94] truncate max-w-[240px]">
                                {menu.subtitle || '-'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#4C677B]">
                          <div className="font-semibold text-[#233E52]">{actionText}</div>
                          {menu.url && (
                            <a
                              href={menu.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[11px] text-[#2E6A85] hover:underline block truncate max-w-[200px]"
                            >
                              {menu.url}
                            </a>
                          )}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#425F74]">
                            <span
                              className={`w-4 h-4 rounded-full ${theme.swatchBg} border border-[#C5D8E6] shrink-0`}
                            />
                            <span className="truncate max-w-[120px]">{theme.label}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-xs font-semibold">
                          <span className={menu.active ? 'text-[#217052]' : 'text-[#A04536]'}>
                            {menu.active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditMenuModal(menu)}
                            className="p-2 rounded-lg text-[#35637C] hover:bg-[#EAF4FA] transition-colors cursor-pointer"
                            title="Edit menu"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({ type: 'menu', id: menu.id, label: menu.title })
                            }
                            className="p-2 rounded-lg text-[#B54B3A] hover:bg-[#FDECE8] transition-colors ml-1 cursor-pointer"
                            title="Hapus menu"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {navMenus.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-[#6B8498]">
                        Belum ada menu navigasi tersimpan di database. Klik{' '}
                        <strong>Muat 10 Menu Awal</strong> untuk mulai mengedit menu bawaan, atau klik{' '}
                        <strong>Tambah Menu Navigasi</strong> untuk membuat menu baru.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: KODE VERIFIKASI ==================== */}
      {activeTab === 'codes' && (
        <div className="space-y-6">
          {/* Admin Access Code Card */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingAdminCode(true);
              try {
                const res = await updateAdminAccessCode(adminAccessCode, adminUid);
                onNotify(res.message);
                if (res.ok && res.code) setAdminAccessCode(res.code);
              } finally {
                setSavingAdminCode(false);
              }
            }}
            className="bg-gradient-to-r from-[#E3F1FA] to-[#F3F8FC] rounded-[24px] border border-[#CFE3F1] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
          >
            <div className="space-y-1 max-w-xl">
              <h2 className="font-display text-base font-bold text-[#1A3347]">
                Kode Masuk Dashboard Admin
              </h2>
              <p className="text-xs text-[#4C687D]">
                Gunakan kode rahasia ini untuk membuka Dashboard Admin langsung dari layar verifikasi atau tombol Masuk Admin tanpa login email.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <input
                type="text"
                required
                maxLength={32}
                value={adminAccessCode}
                onChange={(e) => setAdminAccessCode(e.target.value.toUpperCase())}
                placeholder="AZZA123"
                className="w-44 h-10 px-3.5 rounded-xl bg-white border border-[#C6DCEB] font-mono text-sm font-bold text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/40"
              />
              <button
                type="submit"
                disabled={savingAdminCode}
                className="h-10 px-4 rounded-xl bg-[#2B4358] hover:bg-[#1E3345] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingAdminCode ? 'Menyimpan...' : 'Ubah Kode Admin'}</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Add Code Form */}
          <form
            onSubmit={handleCreateCode}
            className="bg-white rounded-[24px] border border-[#DCEAF3] p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-base font-bold text-[#1A3347]">
                Buat Kode Verifikasi Baru
              </h2>
              <p className="text-xs text-[#5E788C] mt-0.5">
                Pengguna wajib memasukkan salah satu kode aktif di layar selamat datang sebelum masuk ke portal.
              </p>
            </div>

            <div>
              <label htmlFor="admin-new-code" className="block text-xs font-bold text-[#365268] mb-1.5">
                Kode Akses (Huruf Kapital & Angka)
              </label>
              <div className="flex gap-2">
                <input
                  id="admin-new-code"
                  type="text"
                  required
                  maxLength={32}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: MOMDAD2026"
                  className="flex-1 h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] font-mono text-sm font-bold text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                />
                <button
                  type="button"
                  onClick={handleGenerateRandomCode}
                  className="h-10 px-3 rounded-xl bg-[#EAF4FA] hover:bg-[#D9ECF7] text-[#22516C] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  title="Buat kode acak"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Acak</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="admin-code-label" className="block text-xs font-bold text-[#365268] mb-1.5">
                Keterangan / Batch Member
              </label>
              <input
                id="admin-code-label"
                type="text"
                maxLength={100}
                value={newCodeLabel}
                onChange={(e) => setNewCodeLabel(e.target.value)}
                placeholder="Contoh: Member Paket Parenting Desember"
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
              />
            </div>

            <div>
              <label htmlFor="admin-code-max" className="block text-xs font-bold text-[#365268] mb-1.5">
                Batas Kuota Penggunaan (0 = Tak Terbatas)
              </label>
              <input
                id="admin-code-max"
                type="number"
                min={0}
                max={100000}
                value={newCodeMaxUses}
                onChange={(e) => setNewCodeMaxUses(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] font-mono text-sm text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
              />
            </div>

            <button
              type="submit"
              disabled={creatingCode}
              className="w-full h-11 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{creatingCode ? 'Menyimpan...' : 'Tambahkan Kode'}</span>
            </button>
          </form>

          {/* Codes List */}
          <div className="lg:col-span-2 bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8F1F7]">
              <h2 className="font-display text-base font-bold text-[#1A3347]">
                Daftar Kode Verifikasi ({codes.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F6FAFD] border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                    <th className="py-3 px-5">Kode</th>
                    <th className="py-3 px-5">Keterangan</th>
                    <th className="py-3 px-5 text-right">Terpakai</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF5FA] text-sm">
                  {codes.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAFDFE]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#1A3B54]">{c.code}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(c.code)}
                            className="p-1 rounded-md text-[#5B778C] hover:bg-[#EAF3F9] cursor-pointer"
                            title="Salin kode"
                          >
                            {copiedCode === c.code ? (
                              <Check className="w-3.5 h-3.5 text-[#267A59]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#4C677B]">{c.label}</td>
                      <td className="py-3.5 px-5 text-right font-mono text-xs tabular-nums text-[#26465E]">
                        {c.usedCount} / {c.maxUses === 0 ? '∞' : c.maxUses}
                      </td>
                      <td className="py-3.5 px-5">
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleVerificationCodeStatus(c.id, !c.active);
                            onNotify(
                              `Kode "${c.code}" ${!c.active ? 'diaktifkan' : 'dinonaktifkan'}.`
                            );
                          }}
                          className={`text-xs font-bold underline-offset-2 hover:underline cursor-pointer ${
                            c.active ? 'text-[#217052]' : 'text-[#A04536]'
                          }`}
                        >
                          {c.active ? 'Aktif (Klik Nonaktifkan)' : 'Nonaktif (Klik Aktifkan)'}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({ type: 'code', id: c.id, label: c.code })
                          }
                          className="p-2 rounded-lg text-[#B54B3A] hover:bg-[#FDECE8] cursor-pointer"
                          title="Hapus kode"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {codes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-[#6B8498]">
                        Belum ada kode verifikasi. Buat kode pertama di panel sebelah kiri.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: KELOLA PENGGUNA ==================== */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8F1F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#1A3347]">
                Kelola Data Pengguna ({filteredUsers.length})
              </h2>
              <p className="text-xs text-[#5E788C]">
                Pantau member terverifikasi, kode yang dipakai, jumlah buka aplikasi, serta kelola status atau peran admin.
              </p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[#758FA3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Cari nama, email, kode, WA..."
                className="h-9 pl-9 pr-3.5 rounded-xl bg-[#F6FAFD] border border-[#D8E6F0] text-xs text-[#1C3548] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F6FAFD] border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                  <th className="py-3.5 px-5">Pengguna</th>
                  <th className="py-3.5 px-5">Kode & Peran</th>
                  <th className="py-3.5 px-5 text-right">Total Buka</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5">Aktif Terakhir</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF5FA] text-sm">
                {filteredUsers.map((u) => {
                  const isPrimaryAdmin = u.email === BOOTSTRAPPED_ADMIN_EMAIL;
                  return (
                    <tr key={u.uid} className="hover:bg-[#FAFDFE]">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-[#1A3347]">{u.displayName}</div>
                        <div className="text-xs text-[#607A8E]">{u.email}</div>
                        {u.phone && <div className="text-xs font-mono text-[#4E6B80]">{u.phone}</div>}
                      </td>
                      <td className="py-3.5 px-5 text-xs">
                        <div className="font-mono font-semibold text-[#234B66]">
                          {u.verifiedCode || '-'}
                        </div>
                        <div className="text-[#5C768B]">
                          {u.role === 'admin' ? 'Admin' : 'Member'} ·{' '}
                          {u.isVerified ? 'Terverifikasi' : 'Belum Verifikasi'}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold text-[#1E4F6B] tabular-nums">
                        {u.totalOpens}×
                      </td>
                      <td className="py-3.5 px-5 text-xs font-semibold">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            u.status === 'active' ? 'text-[#217052]' : 'text-[#A04536]'
                          }`}
                        >
                          {u.status === 'active' ? (
                            <UserCheck className="w-3.5 h-3.5" />
                          ) : (
                            <UserX className="w-3.5 h-3.5" />
                          )}
                          {u.status === 'active' ? 'Aktif' : 'Ditangguhkan'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-[#547085] tabular-nums whitespace-nowrap">
                        {formatShortDateTime(u.lastActiveAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditUserModal(u)}
                          className="p-2 rounded-lg text-[#35637C] hover:bg-[#EAF4FA] cursor-pointer"
                          title="Edit pengguna"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {!isPrimaryAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const makeAdmin = u.role !== 'admin';
                                await adminToggleUserAdminRole(u, adminUid, makeAdmin);
                                onNotify(
                                  makeAdmin
                                    ? `${u.displayName} dijadikan Admin.`
                                    : `Akses Admin untuk ${u.displayName} dicabut.`
                                );
                              }}
                              className="p-2 rounded-lg text-[#5E4A9E] hover:bg-[#F0ECFE] ml-1 cursor-pointer"
                              title={u.role === 'admin' ? 'Cabut akses admin' : 'Jadikan admin'}
                            >
                              {u.role === 'admin' ? (
                                <ShieldOff className="w-4 h-4" />
                              ) : (
                                <Shield className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'user',
                                  id: u.uid,
                                  label: u.displayName,
                                })
                              }
                              className="p-2 rounded-lg text-[#B54B3A] hover:bg-[#FDECE8] ml-1 cursor-pointer"
                              title="Hapus pengguna"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-[#6B8498]">
                      Belum ada pengguna yang ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: PROFIL & PENGATURAN PORTAL ==================== */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-[24px] border border-[#DCEAF3] p-6 sm:p-7 space-y-6 max-w-3xl"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-[#1A3347]">
              Profil Brand & Pengaturan Menu Navigasi
            </h2>
            <p className="text-xs text-[#5E788C] mt-0.5">
              Perubahan nama portal, sapaan Welcome Screen, profil admin, dan tautan menu navigasi akan langsung tampil untuk semua pengguna.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#365268] mb-1.5">Nama Portal</label>
              <input
                type="text"
                required
                maxLength={100}
                value={settingsForm.brandName}
                onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#365268] mb-1.5">Kredit Pembuat</label>
              <input
                type="text"
                required
                maxLength={100}
                value={settingsForm.creatorCredit}
                onChange={(e) => setSettingsForm({ ...settingsForm, creatorCredit: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#365268] mb-1.5">Tagline Portal</label>
              <input
                type="text"
                required
                maxLength={200}
                value={settingsForm.tagline}
                onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#365268] mb-1.5">
                Teks Balon Sapaan Welcome Screen
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={settingsForm.welcomeGreeting}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, welcomeGreeting: e.target.value })
                }
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#365268] mb-1.5">Nama Profil Admin</label>
              <input
                type="text"
                required
                maxLength={80}
                value={settingsForm.adminName}
                onChange={(e) => setSettingsForm({ ...settingsForm, adminName: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#365268] mb-1.5">Link WhatsApp Konsultasi</label>
              <input
                type="url"
                maxLength={300}
                value={settingsForm.whatsappUrl}
                onChange={(e) => setSettingsForm({ ...settingsForm, whatsappUrl: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#365268] mb-1.5">
                Deskripsi Tentang Portal / Bio Admin
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={settingsForm.adminBio}
                onChange={(e) => setSettingsForm({ ...settingsForm, adminBio: e.target.value })}
                className="w-full p-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8F1F7] space-y-4">
            <h3 className="font-display text-sm font-bold text-[#1A3347]">
              Tautan Menu Navigasi (Halaman Depan Produk)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Materi E-Learning</label>
                <input
                  type="url"
                  maxLength={300}
                  value={settingsForm.elearningUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, elearningUrl: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Cover Produk & Aset</label>
                <input
                  type="url"
                  maxLength={300}
                  value={settingsForm.coverAssetsUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, coverAssetsUrl: e.target.value })
                  }
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Grup Komunitas</label>
                <input
                  type="url"
                  maxLength={300}
                  value={settingsForm.communityUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, communityUrl: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Program Affiliate</label>
                <input
                  type="url"
                  maxLength={300}
                  value={settingsForm.affiliateUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, affiliateUrl: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Panduan Live Streaming</label>
                <input
                  type="url"
                  maxLength={300}
                  value={settingsForm.liveGuideUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, liveGuideUrl: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Tampilan Toko Lynk.id</label>
                <input
                  type="url"
                  maxLength={300}
                  value={settingsForm.storeTemplateUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, storeTemplateUrl: e.target.value })
                  }
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Portal'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== MODAL: ADD / EDIT APP CARD ==================== */}
      {showAppModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1B2F40]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowAppModal(false)}
        >
          <form
            onSubmit={handleSaveApp}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-[28px] border border-[#DCEAF3] shadow-2xl p-6 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1A3347]">
                  {editingAppId ? 'Edit Kartu Aplikasi' : 'Tambah Link Aplikasi Baru'}
                </h3>
                <p className="text-xs text-[#5E788C]">
                  Kartu akan tampil di Katalog Aplikasi bergaya Play Store dan melacak klik secara real-time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAppModal(false)}
                className="w-9 h-9 rounded-xl bg-[#F1F6FA] hover:bg-[#E2EDF5] text-[#456075] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Nama Aplikasi *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={appForm.title}
                  onChange={(e) => setAppForm({ ...appForm, title: e.target.value })}
                  placeholder="Contoh: KembangAnak Tracker"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">Developer / Pembuat</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={appForm.developer}
                  onChange={(e) => setAppForm({ ...appForm, developer: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Tautan / Link Aplikasi (URL) *
                </label>
                <input
                  type="url"
                  required
                  maxLength={500}
                  value={appForm.url}
                  onChange={(e) => setAppForm({ ...appForm, url: e.target.value })}
                  placeholder="https://contoh-aplikasi-anda.com"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] font-mono text-xs text-[#1A3347]"
                />
              </div>

              {/* Kategori: Pilih, Tulis Sendiri, Simpan ke Daftar, atau Hapus (×) */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-bold text-[#365268]">
                    Kategori (Pilih, Tulis Sendiri, atau Hapus ×) *
                  </label>
                  <button
                    type="button"
                    disabled={savingOptionList}
                    onClick={handleResetCategories}
                    className="text-[11px] font-semibold text-[#3C7A89] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Reset Bawaan
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={appForm.category}
                    onChange={(e) => setAppForm({ ...appForm, category: e.target.value })}
                    placeholder="Pilih di bawah atau ketik kategori baru..."
                    className="flex-1 h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                  />
                  <button
                    type="button"
                    disabled={savingOptionList || !appForm.category.trim()}
                    onClick={() => void handleAddSavedCategory(appForm.category)}
                    className="h-10 px-3 rounded-xl bg-[#EAF4FA] hover:bg-[#D8ECF7] text-[#22516C] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    title="Simpan kategori ke daftar pilihan cepat"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {managedCategories.map((cat) => {
                    const selected = appForm.category.trim().toLowerCase() === cat.toLowerCase();
                    return (
                      <div
                        key={cat}
                        className={`inline-flex items-center rounded-lg overflow-hidden text-[11px] font-semibold transition-colors ${
                          selected
                            ? 'bg-[#2B4358] text-white'
                            : 'bg-[#EEF5FA] text-[#39576E]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setAppForm({ ...appForm, category: cat })}
                          className="pl-2.5 pr-1.5 py-1 hover:opacity-90 cursor-pointer"
                        >
                          {cat}
                        </button>
                        <button
                          type="button"
                          disabled={savingOptionList}
                          onClick={() => void handleDeleteSavedCategory(cat)}
                          className={`px-1.5 py-1 cursor-pointer transition-colors ${
                            selected
                              ? 'hover:bg-white/20 text-white/80 hover:text-white'
                              : 'hover:bg-[#FBDCD6] text-[#6B859A] hover:text-[#B53D2A]'
                          }`}
                          title={`Hapus kategori ${cat}`}
                          aria-label={`Hapus kategori ${cat}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                  {managedCategories.length === 0 && (
                    <span className="text-[11px] text-[#7A94A8]">
                      Daftar pilihan kosong. Ketik kategori di atas lalu klik Simpan.
                    </span>
                  )}
                </div>
              </div>

              {/* Tipe Akses: Pilih, Tulis Sendiri, Simpan ke Daftar, atau Hapus (×) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-bold text-[#365268]">
                    Tipe Akses (Pilih, Tulis, atau Hapus ×) *
                  </label>
                  <button
                    type="button"
                    disabled={savingOptionList}
                    onClick={handleResetAccessTypes}
                    className="text-[11px] font-semibold text-[#3C7A89] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Reset
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={appForm.accessType}
                    onChange={(e) => setAppForm({ ...appForm, accessType: e.target.value })}
                    placeholder="Contoh: Gratis, Bonus Member, VIP..."
                    className="flex-1 h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                  />
                  <button
                    type="button"
                    disabled={savingOptionList || !appForm.accessType.trim()}
                    onClick={() => void handleAddSavedAccessType(appForm.accessType)}
                    className="h-10 px-2.5 rounded-xl bg-[#EAF4FA] hover:bg-[#D8ECF7] text-[#22516C] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    title="Simpan tipe akses ke daftar pilihan cepat"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {managedAccessTypes.map((val) => {
                    const preset = ACCESS_TYPE_PRESETS.find(
                      (p) => p.value.toLowerCase() === val.toLowerCase()
                    );
                    const label = preset ? preset.label : formatAccessTypeLabel(val);
                    const selected =
                      appForm.accessType.trim().toLowerCase() === val.toLowerCase();
                    return (
                      <div
                        key={val}
                        className={`inline-flex items-center rounded-lg overflow-hidden text-[11px] font-semibold transition-colors ${
                          selected
                            ? 'bg-[#3C7A89] text-white'
                            : 'bg-[#EEF5FA] text-[#39576E]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setAppForm({
                              ...appForm,
                              accessType: val,
                              accessNote: preset ? preset.defaultNote : appForm.accessNote,
                            })
                          }
                          className="pl-2.5 pr-1.5 py-1 hover:opacity-90 cursor-pointer"
                        >
                          {label}
                        </button>
                        <button
                          type="button"
                          disabled={savingOptionList}
                          onClick={() => void handleDeleteSavedAccessType(val)}
                          className={`px-1.5 py-1 cursor-pointer transition-colors ${
                            selected
                              ? 'hover:bg-white/20 text-white/80 hover:text-white'
                              : 'hover:bg-[#FBDCD6] text-[#6B859A] hover:text-[#B53D2A]'
                          }`}
                          title={`Hapus tipe akses ${label}`}
                          aria-label={`Hapus tipe akses ${label}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                  {managedAccessTypes.length === 0 && (
                    <span className="text-[11px] text-[#7A94A8]">
                      Daftar kosong. Ketik tipe akses di atas lalu klik Simpan.
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#365268] mb-1.5">
                    Keterangan Akses *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={appForm.accessNote}
                    onChange={(e) => setAppForm({ ...appForm, accessNote: e.target.value })}
                    placeholder="Contoh: Akses Sepuasnya"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#365268] mb-1.5">Versi *</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={appForm.version}
                    onChange={(e) => setAppForm({ ...appForm, version: e.target.value })}
                    placeholder="v1.0.0"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] font-mono text-sm text-[#1A3347]"
                  />
                </div>
              </div>

              {/* Icon Picker + Custom Icon Input (Emoji / Short Text / Image URL) */}
              <div className="sm:col-span-2 rounded-2xl bg-[#F6FAFD] border border-[#DCEAF3] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs font-bold text-[#365268]">
                    Ikon Aplikasi (Pilih Ikon/Emoji atau Tulis Sendiri) *
                  </label>
                  <span className="text-[11px] text-[#5B768B]">
                    Bisa ketik emoji (🍼), inisial (MP), atau URL gambar
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {(() => {
                    const previewTheme = PASTEL_THEMES[appForm.pastelTheme] || PASTEL_THEMES.sky;
                    return (
                      <div
                        className={`w-12 h-12 rounded-2xl ${previewTheme.iconBg} ${previewTheme.iconText} flex items-center justify-center shrink-0 shadow-sm overflow-hidden`}
                      >
                        <AppIcon name={appForm.iconName} className="w-6 h-6" />
                      </div>
                    );
                  })()}
                  <input
                    type="text"
                    required
                    maxLength={300}
                    value={appForm.iconName}
                    onChange={(e) => setAppForm({ ...appForm, iconName: e.target.value })}
                    placeholder="Ketik emoji (🍼, 🚀), teks singkat (MP), atau link gambar https://..."
                    className="flex-1 h-10 px-3.5 rounded-xl bg-white border border-[#D4E4EF] text-sm text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                  />
                </div>

                {/* Quick Emoji Row */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#5B768B]">Emoji Cepat:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_EMOJI_ICONS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setAppForm({ ...appForm, iconName: em })}
                        className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all cursor-pointer ${
                          appForm.iconName === em
                            ? 'bg-[#2B4358] shadow-xs scale-105'
                            : 'bg-white border border-[#DCEAF3] hover:bg-[#EAF4FA]'
                        }`}
                        title={`Gunakan emoji ${em}`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Lucide Icon Presets */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#5B768B]">Ikon Bawaan:</div>
                  <div className="grid grid-cols-6 sm:grid-cols-13 gap-1.5">
                    {ICON_OPTIONS.map((ic) => {
                      const active = appForm.iconName === ic.key;
                      return (
                        <button
                          key={ic.key}
                          type="button"
                          onClick={() => setAppForm({ ...appForm, iconName: ic.key })}
                          title={ic.label}
                          aria-label={ic.label}
                          className={`h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                            active
                              ? 'bg-[#3C7A89] text-white shadow-xs scale-105'
                              : 'bg-white border border-[#DCEAF3] text-[#35546B] hover:bg-[#EAF4FA]'
                          }`}
                        >
                          <AppIcon name={ic.key} className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 30 Bright & Soft Pastel Card Color Themes + Live Mini Card Preview */}
              <div className="sm:col-span-2 rounded-2xl bg-[#F6FAFD] border border-[#DCEAF3] p-4 space-y-3">
                {renderThemeColorPicker(appForm.pastelTheme, (themeKey) =>
                  setAppForm({ ...appForm, pastelTheme: themeKey })
                )}

                {/* Live Mini Card Preview */}
                {(() => {
                  const previewTheme = PASTEL_THEMES[appForm.pastelTheme] || PASTEL_THEMES.sky;
                  return (
                    <div
                      className={`mt-2 rounded-2xl ${previewTheme.cardBg} border ${previewTheme.cardBorder} p-3.5 flex items-center justify-between gap-3`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl ${previewTheme.iconBg} ${previewTheme.iconText} flex items-center justify-center shrink-0 shadow-xs overflow-hidden`}
                        >
                          <AppIcon name={appForm.iconName} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className={`text-[11px] font-bold ${previewTheme.accentText} truncate`}>
                            {formatAccessTypeLabel(appForm.accessType)} · {appForm.accessNote || 'Akses'}
                          </div>
                          <div className="font-display text-sm font-extrabold text-[#1A3144] truncate">
                            {appForm.title || 'Pratinjau Kartu Aplikasi'}
                          </div>
                          <div className="text-[11px] text-[#4C677B] truncate">
                            {appForm.category || 'Kategori'} · {appForm.version || 'v1.0.0'}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#1E4A66] whitespace-nowrap shrink-0">
                        Pratinjau →
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Deskripsi Singkat (tampil di kartu katalog) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={220}
                  value={appForm.shortDescription}
                  onChange={(e) => setAppForm({ ...appForm, shortDescription: e.target.value })}
                  placeholder="Ringkasan singkat manfaat aplikasi..."
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Penjelasan Lengkap (tampil saat kartu diklik) *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={2000}
                  value={appForm.fullDescription}
                  onChange={(e) => setAppForm({ ...appForm, fullDescription: e.target.value })}
                  placeholder="Jelaskan cara pakai dan keunggulan produk digital ini..."
                  className="w-full p-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Poin Fitur Utama (1 baris per fitur, maks. 10)
                </label>
                <textarea
                  rows={3}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  placeholder={'Grafik tumbuh kembang WHO\nPengingat imunisasi otomatis\nTemplate catatan harian'}
                  className="w-full p-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-2.5">
                <input
                  id="app-active-toggle"
                  type="checkbox"
                  checked={appForm.active}
                  onChange={(e) => setAppForm({ ...appForm, active: e.target.checked })}
                  className="w-4 h-4 rounded accent-[#3C7A89]"
                />
                <label htmlFor="app-active-toggle" className="text-sm font-medium text-[#2A465C]">
                  Tampilkan aplikasi ini di katalog publik member
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E8F1F7] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAppModal(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#546E82] hover:bg-[#F2F7FA] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingApp}
                className="px-5 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingApp ? 'Menyimpan...' : 'Simpan Aplikasi'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT NAVIGATION MENU ==================== */}
      {showMenuModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1B2F40]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowMenuModal(false)}
        >
          <form
            onSubmit={handleSaveMenu}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-[28px] border border-[#DCEAF3] shadow-2xl p-6 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1A3347]">
                  {editingMenuId ? 'Edit Menu Navigasi' : 'Tambah Menu Navigasi Baru'}
                </h3>
                <p className="text-xs text-[#5E788C]">
                  Menu akan tampil menarik di halaman Menu Navigasi sebelum Katalog Aplikasi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMenuModal(false)}
                className="w-9 h-9 rounded-xl bg-[#F1F6FA] hover:bg-[#E2EDF5] text-[#456075] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Nama Menu *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={menuForm.title}
                  onChange={(e) => setMenuForm({ ...menuForm, title: e.target.value })}
                  placeholder="Contoh: Kelas Resep MPASI"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Urutan Tampil (Angka)
                </label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={menuForm.order}
                  onChange={(e) => setMenuForm({ ...menuForm, order: Number(e.target.value) })}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] font-mono text-sm text-[#1A3347]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Deskripsi Singkat (tampil di kartu menu)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={menuForm.subtitle}
                  onChange={(e) => setMenuForm({ ...menuForm, subtitle: e.target.value })}
                  placeholder="Contoh: Kumpulan resep & jadwal makan si kecil"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Saat Kartu Diklik
                </label>
                <select
                  value={menuForm.actionType}
                  onChange={(e) =>
                    setMenuForm({
                      ...menuForm,
                      actionType: e.target.value as NavMenuActionType,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                >
                  <option value="modal">Tampilkan Popup Info + Tombol</option>
                  <option value="url">Buka Link URL Langsung</option>
                  <option value="catalog">Arahkan ke Katalog Aplikasi</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#365268] mb-1.5">
                  Label Tombol Aksi
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={menuForm.actionLabel}
                  onChange={(e) => setMenuForm({ ...menuForm, actionLabel: e.target.value })}
                  placeholder="Contoh: Buka Panduan / Gabung Grup"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                />
              </div>

              {menuForm.actionType !== 'catalog' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#365268] mb-1.5">
                    Link URL {menuForm.actionType === 'url' ? '*' : '(Opsional untuk tombol di popup)'}
                  </label>
                  <input
                    type="url"
                    required={menuForm.actionType === 'url'}
                    maxLength={500}
                    value={menuForm.url}
                    onChange={(e) => setMenuForm({ ...menuForm, url: e.target.value })}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] font-mono text-xs text-[#1A3347]"
                  />
                </div>
              )}

              {menuForm.actionType === 'modal' && (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#365268] mb-1.5">
                      Judul Popup Info
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={menuForm.modalTitle}
                      onChange={(e) => setMenuForm({ ...menuForm, modalTitle: e.target.value })}
                      placeholder="Kosongkan untuk menyamakan dengan Nama Menu"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#365268] mb-1.5">
                      Isi Penjelasan Popup
                    </label>
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={menuForm.modalBody}
                      onChange={(e) => setMenuForm({ ...menuForm, modalBody: e.target.value })}
                      placeholder="Tulis informasi, panduan, atau pengumuman untuk member..."
                      className="w-full p-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
                    />
                  </div>
                </>
              )}

              {/* Menu Icon Picker + Custom Text/Emoji/URL */}
              <div className="sm:col-span-2 rounded-2xl bg-[#F6FAFD] border border-[#DCEAF3] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs font-bold text-[#365268]">
                    Ikon Menu (Pilih Ikon/Emoji atau Tulis Sendiri) *
                  </label>
                  <span className="text-[11px] text-[#5B768B]">
                    Emoji, inisial, atau link gambar https://...
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {(() => {
                    const previewTheme =
                      PASTEL_THEMES[menuForm.pastelTheme] || PASTEL_THEMES.pastelBabyBlue;
                    return (
                      <div
                        className={`w-12 h-12 rounded-2xl ${previewTheme.iconBg} ${previewTheme.iconText} flex items-center justify-center shrink-0 shadow-sm overflow-hidden`}
                      >
                        <AppIcon name={menuForm.iconName} className="w-6 h-6" />
                      </div>
                    );
                  })()}
                  <input
                    type="text"
                    required
                    maxLength={300}
                    value={menuForm.iconName}
                    onChange={(e) => setMenuForm({ ...menuForm, iconName: e.target.value })}
                    placeholder="Ketik emoji (🎀, 📚), inisial, atau URL gambar..."
                    className="flex-1 h-10 px-3.5 rounded-xl bg-white border border-[#D4E4EF] text-sm text-[#1A3347]"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_EMOJI_ICONS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setMenuForm({ ...menuForm, iconName: em })}
                      className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all cursor-pointer ${
                        menuForm.iconName === em
                          ? 'bg-[#2B4358] shadow-xs scale-105'
                          : 'bg-white border border-[#DCEAF3] hover:bg-[#EAF4FA]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-13 gap-1.5">
                  {ICON_OPTIONS.map((ic) => {
                    const active = menuForm.iconName === ic.key;
                    return (
                      <button
                        key={ic.key}
                        type="button"
                        onClick={() => setMenuForm({ ...menuForm, iconName: ic.key })}
                        title={ic.label}
                        aria-label={ic.label}
                        className={`h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                          active
                            ? 'bg-[#3C7A89] text-white shadow-xs scale-105'
                            : 'bg-white border border-[#DCEAF3] text-[#35546B] hover:bg-[#EAF4FA]'
                        }`}
                      >
                        <AppIcon name={ic.key} className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 30 Bright & Soft Pastel Colors + Live Navigation Card Preview */}
              <div className="sm:col-span-2 rounded-2xl bg-[#F6FAFD] border border-[#DCEAF3] p-4 space-y-3">
                {renderThemeColorPicker(menuForm.pastelTheme, (themeKey) =>
                  setMenuForm({ ...menuForm, pastelTheme: themeKey })
                )}

                {(() => {
                  const t = PASTEL_THEMES[menuForm.pastelTheme] || PASTEL_THEMES.pastelBabyBlue;
                  return (
                    <div className="pt-1 flex justify-center">
                      <div
                        className={`w-52 rounded-[24px] ${t.cardBg} border ${t.cardBorder} p-4 text-center flex flex-col items-center shadow-xs`}
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl ${t.iconBg} ${t.iconText} flex items-center justify-center mb-2.5 ring-4 ring-white/75 overflow-hidden`}
                        >
                          <AppIcon name={menuForm.iconName} className="w-6 h-6" />
                        </div>
                        <div className="font-display text-sm font-extrabold text-[#16344B] leading-snug line-clamp-1">
                          {menuForm.title || 'Pratinjau Menu'}
                        </div>
                        <div className="text-[11px] text-[#436076] mt-0.5 line-clamp-1">
                          {menuForm.subtitle || 'Deskripsi singkat menu'}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="sm:col-span-2 flex items-center gap-2.5">
                <input
                  id="menu-active-toggle"
                  type="checkbox"
                  checked={menuForm.active}
                  onChange={(e) => setMenuForm({ ...menuForm, active: e.target.checked })}
                  className="w-4 h-4 rounded accent-[#3C7A89]"
                />
                <label htmlFor="menu-active-toggle" className="text-sm font-medium text-[#2A465C]">
                  Tampilkan menu ini di halaman Menu Navigasi member
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E8F1F7] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowMenuModal(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#546E82] hover:bg-[#F2F7FA] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingMenu}
                className="px-5 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingMenu ? 'Menyimpan...' : 'Simpan Menu Navigasi'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDIT USER ==================== */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-[#1B2F40]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingUser(null)}
        >
          <form
            onSubmit={handleSaveUser}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-[26px] border border-[#DCEAF3] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#1A3347]">Edit Data Pengguna</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="w-9 h-9 rounded-xl bg-[#F1F6FA] text-[#456075] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#5E788C]">{editingUser.email}</div>

            <div>
              <label className="block text-xs font-bold text-[#365268] mb-1">Nama Pengguna</label>
              <input
                type="text"
                required
                maxLength={100}
                value={editUserName}
                onChange={(e) => setEditUserName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#365268] mb-1">No. WhatsApp</label>
              <input
                type="text"
                maxLength={30}
                value={editUserPhone}
                onChange={(e) => setEditUserPhone(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#365268] mb-1">Status Akun</label>
              <select
                value={editUserStatus}
                onChange={(e) => setEditUserStatus(e.target.value as 'active' | 'suspended')}
                className="w-full h-10 px-3 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1A3347]"
              >
                <option value="active">Aktif</option>
                <option value="suspended">Ditangguhkan (Blokir Akses)</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#2A465C]">
              <input
                type="checkbox"
                checked={editUserVerified}
                onChange={(e) => setEditUserVerified(e.target.checked)}
                className="w-4 h-4 accent-[#3C7A89]"
              />
              <span>Status Kode Terverifikasi</span>
            </label>

            <div className="pt-2 flex justify-end gap-2.5 border-t border-[#E8F1F7]">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-[#546E82] hover:bg-[#F2F7FA] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="px-5 py-2 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingUser ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: PER-APP VISITOR BREAKDOWN ==================== */}
      {inspectedApp && (
        <div
          className="fixed inset-0 z-50 bg-[#1B2F40]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectedApp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-[28px] border border-[#DCEAF3] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
          >
            <div className="px-6 py-5 bg-[#F2F8FC] border-b border-[#E1EDF5] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#3C7A89]">
                  Detail Pengakses Real-Time · {inspectedApp.category}
                </p>
                <h3 className="font-display text-lg font-extrabold text-[#1A3347] mt-0.5">
                  {inspectedApp.title}
                </h3>
                <p className="text-xs font-mono text-[#526E84] mt-1 tabular-nums">
                  {inspectedApp.openCount}× total dibuka · {inspectedApp.uniqueUsersCount} pengguna unik
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedApp(null)}
                className="w-9 h-9 rounded-xl bg-white border border-[#DCEAF3] text-[#456075] flex items-center justify-center cursor-pointer"
                aria-label="Tutup detail pengakses"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              {(() => {
                const perUser = new Map<
                  string,
                  {
                    userName: string;
                    userEmail: string;
                    verifiedCode: string;
                    count: number;
                    lastOpenedAt: AccessLog['openedAt'];
                  }
                >();
                for (const l of logs) {
                  if (l.appId !== inspectedApp.id) continue;
                  const prev = perUser.get(l.userId);
                  if (!prev) {
                    perUser.set(l.userId, {
                      userName: l.userName,
                      userEmail: l.userEmail,
                      verifiedCode: l.verifiedCode,
                      count: 1,
                      lastOpenedAt: l.openedAt,
                    });
                  } else {
                    prev.count += 1;
                    if ((l.openedAt?.toMillis?.() ?? 0) > (prev.lastOpenedAt?.toMillis?.() ?? 0)) {
                      prev.lastOpenedAt = l.openedAt;
                    }
                  }
                }
                const rows = Array.from(perUser.values()).sort((a, b) => b.count - a.count);
                if (rows.length === 0) {
                  return (
                    <p className="py-8 text-center text-sm text-[#647E92]">
                      Belum ada pengguna yang membuka aplikasi ini.
                    </p>
                  );
                }
                return (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E8F1F7] text-xs font-bold text-[#4B667B]">
                        <th className="py-2.5 px-3">Pengguna</th>
                        <th className="py-2.5 px-3">Kode</th>
                        <th className="py-2.5 px-3 text-right">Dibuka</th>
                        <th className="py-2.5 px-3 text-right">Terakhir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFF5FA] text-sm">
                      {rows.map((r) => (
                        <tr key={r.userEmail}>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[#1A3347]">{r.userName}</div>
                            <div className="text-xs text-[#647F94]">{r.userEmail}</div>
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-[#3C647E]">
                            {r.verifiedCode || '-'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-[#21664D] tabular-nums">
                            {r.count}×
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-[#547085] tabular-nums whitespace-nowrap">
                            {formatShortDateTime(r.lastOpenedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRM DELETE ==================== */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-[#1B2F40]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-[24px] border border-[#DCEAF3] shadow-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-[#1A3347]">Konfirmasi Penghapusan</h3>
            <p className="text-sm text-[#546E82] leading-relaxed">
              Apakah Anda yakin ingin menghapus{' '}
              <strong className="text-[#1A3347]">{confirmDelete.label}</strong>? Tindakan ini tidak
              dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-[#546E82] hover:bg-[#F2F7FA] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-[#C24737] hover:bg-[#A63A2C] text-white text-sm font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
