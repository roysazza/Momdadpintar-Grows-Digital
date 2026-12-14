import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_ADMIN_ACCESS_CODE,
  DEFAULT_PORTAL_SETTINGS,
  DEFAULT_VERIFICATION_CODE,
  STARTER_APPS_SEED,
  STARTER_NAV_MENUS,
} from '../constants';
import {
  BLUEPRINT_LIMITS,
  type AccessType,
  type AppCard,
  type AppCategory,
  type AppReview,
  type NavMenuActionType,
  type PastelTheme,
  type PortalSettings,
  type UserProfile,
} from '../types';

function trunc(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10).replace(/[^a-zA-Z0-9]/g, 'x');
  return `${prefix}_${Date.now()}_${rand}`.slice(0, 120);
}

export function normalizeVerificationCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPortalSettings(): Promise<PortalSettings> {
  const path = 'portalSettings/main';
  try {
    const snap = await getDoc(doc(db, 'portalSettings', 'main'));
    if (!snap.exists()) return DEFAULT_PORTAL_SETTINGS;
    return { ...DEFAULT_PORTAL_SETTINGS, ...(snap.data() as PortalSettings) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePortalSettings(settings: PortalSettings): Promise<void> {
  const path = 'portalSettings/main';
  try {
    const payload: Record<string, unknown> = {
      brandName: trunc(settings.brandName || DEFAULT_PORTAL_SETTINGS.brandName, BLUEPRINT_LIMITS.BRAND_NAME_MAX),
      tagline: trunc(settings.tagline || DEFAULT_PORTAL_SETTINGS.tagline, BLUEPRINT_LIMITS.TAGLINE_MAX),
      creatorCredit: trunc(settings.creatorCredit || DEFAULT_PORTAL_SETTINGS.creatorCredit, BLUEPRINT_LIMITS.CREATOR_CREDIT_MAX),
      welcomeGreeting: trunc(settings.welcomeGreeting || DEFAULT_PORTAL_SETTINGS.welcomeGreeting, BLUEPRINT_LIMITS.WELCOME_GREETING_MAX),
      adminName: trunc(settings.adminName || DEFAULT_PORTAL_SETTINGS.adminName, BLUEPRINT_LIMITS.ADMIN_NAME_MAX),
      adminBio: trunc(settings.adminBio || '', BLUEPRINT_LIMITS.ADMIN_BIO_MAX),
      whatsappUrl: trunc(settings.whatsappUrl || '', BLUEPRINT_LIMITS.SETTING_URL_MAX),
      communityUrl: trunc(settings.communityUrl || '', BLUEPRINT_LIMITS.SETTING_URL_MAX),
      elearningUrl: trunc(settings.elearningUrl || '', BLUEPRINT_LIMITS.SETTING_URL_MAX),
      coverAssetsUrl: trunc(settings.coverAssetsUrl || '', BLUEPRINT_LIMITS.SETTING_URL_MAX),
      affiliateUrl: trunc(settings.affiliateUrl || '', BLUEPRINT_LIMITS.SETTING_URL_MAX),
      liveGuideUrl: trunc(settings.liveGuideUrl || '', BLUEPRINT_LIMITS.SETTING_URL_MAX),
      storeTemplateUrl: trunc(settings.storeTemplateUrl || '', BLUEPRINT_LIMITS.SETTING_URL_MAX),
      seeded: Boolean(settings.seeded),
      updatedAt: serverTimestamp(),
    };
    if (Array.isArray(settings.customCategories)) {
      payload.customCategories = settings.customCategories
        .map((c) => trunc(c, BLUEPRINT_LIMITS.APP_CATEGORY_MAX))
        .filter(Boolean)
        .slice(0, 30);
    }
    if (Array.isArray(settings.customAccessTypes)) {
      payload.customAccessTypes = settings.customAccessTypes
        .map((a) => trunc(a, BLUEPRINT_LIMITS.APP_ACCESS_TYPE_MAX))
        .filter(Boolean)
        .slice(0, 20);
    }
    await setDoc(doc(db, 'portalSettings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePortalCustomOptions(
  currentSettings: PortalSettings,
  next: { customCategories?: string[]; customAccessTypes?: string[] }
): Promise<PortalSettings> {
  const merged: PortalSettings = {
    ...DEFAULT_PORTAL_SETTINGS,
    ...currentSettings,
    ...(next.customCategories !== undefined ? { customCategories: next.customCategories } : {}),
    ...(next.customAccessTypes !== undefined ? { customAccessTypes: next.customAccessTypes } : {}),
  };
  await savePortalSettings(merged);
  return merged;
}

export async function seedInitialPortalData(adminUid: string): Promise<boolean> {
  const settingsPath = 'portalSettings/main';
  try {
    const existingSettings = await getDoc(doc(db, 'portalSettings', 'main'));
    if (existingSettings.exists() && existingSettings.data()?.seeded === true) {
      return false;
    }

    const batch = writeBatch(db);

    batch.set(doc(db, 'portalSettings', 'main'), {
      ...DEFAULT_PORTAL_SETTINGS,
      seeded: true,
      updatedAt: serverTimestamp(),
    });

    const adminConfigRef = doc(db, 'adminConfig', 'access');
    const existingAdminConfig = await getDoc(adminConfigRef);
    if (!existingAdminConfig.exists()) {
      batch.set(adminConfigRef, {
        adminCode: DEFAULT_ADMIN_ACCESS_CODE,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    }

    const defaultCodeRef = doc(db, 'verificationCodes', DEFAULT_VERIFICATION_CODE.code);
    const existingCode = await getDoc(defaultCodeRef);
    if (!existingCode.exists()) {
      batch.set(defaultCodeRef, {
        code: DEFAULT_VERIFICATION_CODE.code,
        label: DEFAULT_VERIFICATION_CODE.label,
        active: true,
        maxUses: DEFAULT_VERIFICATION_CODE.maxUses,
        usedCount: 0,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const app of STARTER_APPS_SEED) {
      const appRef = doc(db, 'apps', app.id);
      batch.set(appRef, {
        title: trunc(app.title, BLUEPRINT_LIMITS.APP_TITLE_MAX),
        developer: trunc(app.developer, BLUEPRINT_LIMITS.APP_DEVELOPER_MAX),
        category: app.category,
        shortDescription: trunc(app.shortDescription, BLUEPRINT_LIMITS.APP_SHORT_DESC_MAX),
        fullDescription: trunc(app.fullDescription, BLUEPRINT_LIMITS.APP_FULL_DESC_MAX),
        features: app.features.slice(0, BLUEPRINT_LIMITS.APP_FEATURES_MAX).map((f) => trunc(f, BLUEPRINT_LIMITS.APP_FEATURE_ITEM_MAX)),
        url: trunc(app.url, BLUEPRINT_LIMITS.APP_URL_MAX),
        iconName: app.iconName,
        pastelTheme: app.pastelTheme,
        accessType: app.accessType,
        accessNote: trunc(app.accessNote, BLUEPRINT_LIMITS.APP_ACCESS_NOTE_MAX),
        version: trunc(app.version, BLUEPRINT_LIMITS.APP_VERSION_MAX),
        active: true,
        openCount: 0,
        uniqueUsersCount: 0,
        ratingAvg: 5.0,
        reviewCount: 0,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of STARTER_NAV_MENUS) {
      batch.set(doc(db, 'navMenus', item.id), {
        title: trunc(item.title, BLUEPRINT_LIMITS.NAV_TITLE_MAX),
        subtitle: trunc(item.subtitle, BLUEPRINT_LIMITS.NAV_SUBTITLE_MAX),
        iconName: trunc(item.iconName, BLUEPRINT_LIMITS.APP_ICON_MAX),
        pastelTheme: item.pastelTheme,
        actionType: item.actionType,
        url: trunc(item.url, BLUEPRINT_LIMITS.APP_URL_MAX),
        modalTitle: trunc(item.modalTitle, BLUEPRINT_LIMITS.NAV_MODAL_TITLE_MAX),
        modalBody: trunc(item.modalBody, BLUEPRINT_LIMITS.NAV_MODAL_BODY_MAX),
        actionLabel: trunc(item.actionLabel, BLUEPRINT_LIMITS.NAV_ACTION_LABEL_MAX),
        order: item.order,
        active: true,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingsPath);
  }
}

export async function fetchAdminAccessCode(): Promise<string> {
  const path = 'adminConfig/access';
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'access'));
    if (!snap.exists()) return DEFAULT_ADMIN_ACCESS_CODE;
    return String(snap.data()?.adminCode || DEFAULT_ADMIN_ACCESS_CODE);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateAdminAccessCode(
  rawCode: string,
  adminUid: string
): Promise<{ ok: boolean; message: string; code?: string }> {
  const code = normalizeVerificationCode(rawCode);
  if (!BLUEPRINT_LIMITS.CODE_REGEX.test(code)) {
    return {
      ok: false,
      message: 'Kode Admin harus 3–32 karakter (huruf kapital, angka, tanda hubung, atau garis bawah).',
    };
  }
  const path = 'adminConfig/access';
  try {
    await setDoc(doc(db, 'adminConfig', 'access'), {
      adminCode: code,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    return { ok: true, code, message: `Kode masuk Dashboard Admin diubah menjadi "${code}".` };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureAdminUserProfile(
  user: User,
  displayNameOverride?: string
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const preferredName = trunc(
      displayNameOverride?.trim() || user.displayName || 'Admin MomDadPintar',
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    );
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: preferredName,
        email: trunc(user.email || 'admin@momdadpintar.id', BLUEPRINT_LIMITS.EMAIL_MAX),
        phone: '',
        bio: 'Pengelola Portal MomDadPintar Grows Digital',
        photoUrl: trunc(user.photoURL || '', BLUEPRINT_LIMITS.PHOTO_URL_MAX),
        role: 'admin',
        isVerified: true,
        verifiedCode: 'ADMIN',
        status: 'active',
        totalOpens: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data() as UserProfile;
      await updateDoc(userRef, {
        displayName: displayNameOverride?.trim() ? preferredName : existing.displayName,
        role: 'admin',
        isVerified: true,
        status: 'active',
        updatedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function verifyAdminCodeAndUnlock(
  user: User,
  rawCode: string,
  displayNameOverride?: string
): Promise<{ ok: boolean; message: string; didSeed?: boolean }> {
  const code = normalizeVerificationCode(rawCode);
  if (!BLUEPRINT_LIMITS.CODE_REGEX.test(code)) {
    return { ok: false, message: 'Format kode Admin tidak valid.' };
  }

  const alreadyAdmin = await checkIsAdmin(user);

  if (alreadyAdmin) {
    const expectedCode = await fetchAdminAccessCode();
    if (code !== expectedCode) {
      return {
        ok: false,
        message: 'Kode akses Dashboard Admin salah. Silakan periksa kembali kode Admin Anda.',
      };
    }
    await ensureAdminUserProfile(user, displayNameOverride);
    const didSeed = await seedInitialPortalData(user.uid);
    return {
      ok: true,
      didSeed,
      message: 'Akses Dashboard Admin berhasil dibuka.',
    };
  }

  // Non-admin user attempting to unlock Admin using the secret Admin Code (validated by Firestore rules)
  try {
    await setDoc(doc(db, 'admins', user.uid), {
      email: trunc(user.email || 'admin@momdadpintar.id', BLUEPRINT_LIMITS.EMAIL_MAX),
      displayName: trunc(
        displayNameOverride?.trim() || user.displayName || 'Admin',
        BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
      ),
      addedBy: user.uid,
      accessCode: code,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED') || msg.includes('insufficient')) {
      return {
        ok: false,
        message: 'Kode akses Admin tidak valid. Silakan masukkan kode Admin yang benar.',
      };
    }
    handleFirestoreError(error, OperationType.CREATE, `admins/${user.uid}`);
  }

  await ensureAdminUserProfile(user, displayNameOverride);
  const didSeed = await seedInitialPortalData(user.uid);
  return {
    ok: true,
    didSeed,
    message: 'Kode Admin valid! Dashboard Admin berhasil dibuka.',
  };
}

export async function verifyAdminCodeDirect(
  rawCode: string,
  displayNameOverride?: string
): Promise<{ ok: boolean; sessionId?: string; didSeed?: boolean; message: string }> {
  const code = normalizeVerificationCode(rawCode);
  if (!BLUEPRINT_LIMITS.CODE_REGEX.test(code)) {
    return { ok: false, message: 'Format kode Admin tidak valid.' };
  }

  const expectedCode = await fetchAdminAccessCode();
  if (code !== expectedCode) {
    return {
      ok: false,
      message: 'Kode akses Admin salah. Silakan periksa kembali kode Admin Anda.',
    };
  }

  const adminSessionId = generateSafeId('adm');
  const preferredName = trunc(
    displayNameOverride?.trim() || 'Admin MomDadPintar',
    BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
  );

  try {
    await setDoc(doc(db, 'admins', adminSessionId), {
      email: '',
      displayName: preferredName,
      addedBy: adminSessionId,
      accessCode: code,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED') || msg.includes('insufficient')) {
      return {
        ok: false,
        message: 'Kode akses Admin tidak valid. Silakan masukkan kode Admin yang benar.',
      };
    }
    handleFirestoreError(error, OperationType.CREATE, `admins/${adminSessionId}`);
  }

  try {
    await setDoc(doc(db, 'users', adminSessionId), {
      uid: adminSessionId,
      displayName: preferredName,
      email: '',
      phone: '',
      bio: 'Pengelola Portal MomDadPintar Grows Digital',
      photoUrl: '',
      role: 'admin',
      isVerified: true,
      verifiedCode: 'ADMIN',
      status: 'active',
      totalOpens: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${adminSessionId}`);
  }

  const didSeed = await seedInitialPortalData(adminSessionId);
  return {
    ok: true,
    sessionId: adminSessionId,
    didSeed,
    message: didSeed
      ? `Berhasil masuk sebagai Admin! 6 aplikasi awal & kode member ${DEFAULT_VERIFICATION_CODE.code} siap digunakan.`
      : 'Berhasil masuk ke Dashboard Admin.',
  };
}

export async function verifyPortalCodeDirect(
  rawCode: string,
  displayName: string,
  existingSessionId?: string | null
): Promise<{
  ok: boolean;
  role?: 'user' | 'admin';
  sessionId?: string;
  didSeed?: boolean;
  message: string;
}> {
  const code = normalizeVerificationCode(rawCode);
  if (!BLUEPRINT_LIMITS.CODE_REGEX.test(code)) {
    return {
      ok: false,
      message: 'Format kode tidak valid. Gunakan huruf/angka 3–32 karakter.',
    };
  }

  const cleanName = trunc(displayName || '', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
  if (!cleanName) {
    return {
      ok: false,
      message: 'Silakan isi nama Anda terlebih dahulu.',
    };
  }

  // 1. Check Member verificationCodes/{code} first
  const codePath = `verificationCodes/${code}`;
  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'verificationCodes', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, codePath);
  }

  if (codeSnap.exists()) {
    const codeData = codeSnap.data();
    if (!codeData.active) {
      return {
        ok: false,
        message: 'Kode verifikasi ini sudah dinonaktifkan oleh Admin.',
      };
    }

    const memberId =
      existingSessionId && /^mem_[a-zA-Z0-9_-]{8,}$/.test(existingSessionId)
        ? existingSessionId
        : generateSafeId('mem');
    const userPath = `users/${memberId}`;

    try {
      const userRef = doc(db, 'users', memberId);
      const userSnap = await getDoc(userRef);
      const isSameVerifiedCode =
        userSnap.exists() &&
        userSnap.data()?.isVerified === true &&
        userSnap.data()?.verifiedCode === code;

      if (!isSameVerifiedCode && codeData.maxUses > 0 && codeData.usedCount >= codeData.maxUses) {
        return {
          ok: false,
          message: 'Batas kuota penggunaan untuk kode verifikasi ini sudah habis.',
        };
      }

      const batch = writeBatch(db);
      if (!userSnap.exists()) {
        batch.set(userRef, {
          uid: memberId,
          displayName: cleanName,
          email: '',
          phone: '',
          bio: '',
          photoUrl: '',
          role: 'user',
          isVerified: true,
          verifiedCode: code,
          status: 'active',
          totalOpens: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
        });
      } else {
        const existing = userSnap.data() as UserProfile;
        if (existing.status === 'suspended') {
          return {
            ok: false,
            message: 'Akun Anda sedang ditangguhkan. Silakan hubungi Admin.',
          };
        }
        batch.update(userRef, {
          displayName: cleanName,
          isVerified: true,
          verifiedCode: code,
          updatedAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
        });
      }

      if (!isSameVerifiedCode) {
        batch.update(doc(db, 'verificationCodes', code), {
          usedCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      return {
        ok: true,
        role: 'user',
        sessionId: memberId,
        message: `Selamat datang, ${cleanName}! Kode "${code}" berhasil diverifikasi.`,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }

  // 2. Otherwise check if it is the Admin Code (default AZZA123)
  const expectedAdminCode = await fetchAdminAccessCode();
  if (code === expectedAdminCode) {
    const adminRes = await verifyAdminCodeDirect(code, cleanName);
    if (adminRes.ok && adminRes.sessionId) {
      return {
        ok: true,
        role: 'admin',
        sessionId: adminRes.sessionId,
        didSeed: adminRes.didSeed,
        message: adminRes.message,
      };
    }
  }

  return {
    ok: false,
    message:
      code === DEFAULT_VERIFICATION_CODE.code
        ? `Portal belum diinisialisasi. Masuk sekali menggunakan kode Admin (${DEFAULT_ADMIN_ACCESS_CODE}) untuk mengaktifkan katalog dan kode member ${DEFAULT_VERIFICATION_CODE.code}.`
        : 'Kode verifikasi tidak ditemukan atau salah. Pastikan kode dari Admin sudah benar.',
  };
}

export async function updateOwnUserProfile(
  uid: string,
  updates: { displayName: string; phone: string; bio: string; photoUrl: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: trunc(updates.displayName || 'Member', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
      phone: trunc(updates.phone || '', BLUEPRINT_LIMITS.PHONE_MAX),
      bio: trunc(updates.bio || '', BLUEPRINT_LIMITS.BIO_MAX),
      photoUrl: trunc(updates.photoUrl || '', BLUEPRINT_LIMITS.PHOTO_URL_MAX),
      updatedAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateUser(
  targetUser: UserProfile,
  changes: { displayName: string; phone: string; status: 'active' | 'suspended'; isVerified: boolean }
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      displayName: trunc(changes.displayName || targetUser.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
      phone: trunc(changes.phone || '', BLUEPRINT_LIMITS.PHONE_MAX),
      status: changes.status,
      isVerified: changes.isVerified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminToggleUserAdminRole(
  targetUser: UserProfile,
  adminUid: string,
  makeAdmin: boolean
): Promise<void> {
  const path = `admins/${targetUser.uid}`;
  try {
    const batch = writeBatch(db);
    if (makeAdmin) {
      const currentAdminCode = await fetchAdminAccessCode();
      batch.set(doc(db, 'admins', targetUser.uid), {
        email: trunc(targetUser.email, BLUEPRINT_LIMITS.EMAIL_MAX),
        displayName: trunc(targetUser.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
        addedBy: adminUid,
        accessCode: currentAdminCode,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', targetUser.uid), {
        role: 'admin',
        isVerified: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.delete(doc(db, 'admins', targetUser.uid));
      batch.update(doc(db, 'users', targetUser.uid), {
        role: 'user',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteUser(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createVerificationCode(params: {
  rawCode: string;
  label: string;
  maxUses: number;
  createdBy: string;
}): Promise<{ ok: boolean; message: string }> {
  const code = normalizeVerificationCode(params.rawCode);
  if (!BLUEPRINT_LIMITS.CODE_REGEX.test(code)) {
    return {
      ok: false,
      message: 'Kode harus 3–32 karakter (hanya huruf kapital, angka, tanda hubung, atau garis bawah).',
    };
  }
  const path = `verificationCodes/${code}`;
  try {
    const ref = doc(db, 'verificationCodes', code);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return { ok: false, message: `Kode "${code}" sudah terdaftar. Gunakan kode lain.` };
    }
    await setDoc(ref, {
      code,
      label: trunc(params.label || 'Kode Akses Member', BLUEPRINT_LIMITS.CODE_LABEL_MAX),
      active: true,
      maxUses: Math.max(0, Math.min(100000, Math.floor(params.maxUses || 0))),
      usedCount: 0,
      createdBy: params.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, message: `Kode verifikasi "${code}" berhasil ditambahkan.` };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleVerificationCodeStatus(codeId: string, active: boolean): Promise<void> {
  const path = `verificationCodes/${codeId}`;
  try {
    await updateDoc(doc(db, 'verificationCodes', codeId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVerificationCode(codeId: string): Promise<void> {
  const path = `verificationCodes/${codeId}`;
  try {
    await deleteDoc(doc(db, 'verificationCodes', codeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface AppFormPayload {
  title: string;
  developer: string;
  category: AppCategory;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  url: string;
  iconName: string;
  pastelTheme: PastelTheme;
  accessType: AccessType;
  accessNote: string;
  version: string;
  active: boolean;
}

export async function createAppCard(payload: AppFormPayload, adminUid: string): Promise<string> {
  const id = generateSafeId('app');
  const path = `apps/${id}`;
  const cleanUrl = payload.url.trim().startsWith('http')
    ? payload.url.trim()
    : `https://${payload.url.trim()}`;
  const cleanFeatures = payload.features
    .map((f) => trunc(f, BLUEPRINT_LIMITS.APP_FEATURE_ITEM_MAX))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.APP_FEATURES_MAX);
  const cleanCategory = trunc(payload.category || 'Umum', BLUEPRINT_LIMITS.APP_CATEGORY_MAX) || 'Umum';
  const cleanIcon = trunc(payload.iconName || 'Sparkles', BLUEPRINT_LIMITS.APP_ICON_MAX) || 'Sparkles';
  const cleanAccessType =
    trunc(payload.accessType || 'gratis', BLUEPRINT_LIMITS.APP_ACCESS_TYPE_MAX) || 'gratis';

  try {
    await setDoc(doc(db, 'apps', id), {
      title: trunc(payload.title, BLUEPRINT_LIMITS.APP_TITLE_MAX),
      developer: trunc(payload.developer || 'MomDadPintar Studio', BLUEPRINT_LIMITS.APP_DEVELOPER_MAX),
      category: cleanCategory,
      shortDescription: trunc(payload.shortDescription, BLUEPRINT_LIMITS.APP_SHORT_DESC_MAX),
      fullDescription: trunc(payload.fullDescription || payload.shortDescription, BLUEPRINT_LIMITS.APP_FULL_DESC_MAX),
      features: cleanFeatures,
      url: trunc(cleanUrl, BLUEPRINT_LIMITS.APP_URL_MAX),
      iconName: cleanIcon,
      pastelTheme: payload.pastelTheme,
      accessType: cleanAccessType,
      accessNote: trunc(
        payload.accessNote || (cleanAccessType.toLowerCase() === 'gratis' ? 'Akses Sepuasnya' : 'Eksklusif Member'),
        BLUEPRINT_LIMITS.APP_ACCESS_NOTE_MAX
      ),
      version: trunc(payload.version || 'v1.0.0', BLUEPRINT_LIMITS.APP_VERSION_MAX),
      active: payload.active,
      openCount: 0,
      uniqueUsersCount: 0,
      ratingAvg: 5.0,
      reviewCount: 0,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAppCard(appId: string, payload: AppFormPayload): Promise<void> {
  const path = `apps/${appId}`;
  const cleanUrl = payload.url.trim().startsWith('http')
    ? payload.url.trim()
    : `https://${payload.url.trim()}`;
  const cleanFeatures = payload.features
    .map((f) => trunc(f, BLUEPRINT_LIMITS.APP_FEATURE_ITEM_MAX))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.APP_FEATURES_MAX);
  const cleanCategory = trunc(payload.category || 'Umum', BLUEPRINT_LIMITS.APP_CATEGORY_MAX) || 'Umum';
  const cleanIcon = trunc(payload.iconName || 'Sparkles', BLUEPRINT_LIMITS.APP_ICON_MAX) || 'Sparkles';
  const cleanAccessType =
    trunc(payload.accessType || 'gratis', BLUEPRINT_LIMITS.APP_ACCESS_TYPE_MAX) || 'gratis';

  try {
    await updateDoc(doc(db, 'apps', appId), {
      title: trunc(payload.title, BLUEPRINT_LIMITS.APP_TITLE_MAX),
      developer: trunc(payload.developer || 'MomDadPintar Studio', BLUEPRINT_LIMITS.APP_DEVELOPER_MAX),
      category: cleanCategory,
      shortDescription: trunc(payload.shortDescription, BLUEPRINT_LIMITS.APP_SHORT_DESC_MAX),
      fullDescription: trunc(payload.fullDescription || payload.shortDescription, BLUEPRINT_LIMITS.APP_FULL_DESC_MAX),
      features: cleanFeatures,
      url: trunc(cleanUrl, BLUEPRINT_LIMITS.APP_URL_MAX),
      iconName: cleanIcon,
      pastelTheme: payload.pastelTheme,
      accessType: cleanAccessType,
      accessNote: trunc(
        payload.accessNote || (cleanAccessType.toLowerCase() === 'gratis' ? 'Akses Sepuasnya' : 'Eksklusif Member'),
        BLUEPRINT_LIMITS.APP_ACCESS_NOTE_MAX
      ),
      version: trunc(payload.version || 'v1.0.0', BLUEPRINT_LIMITS.APP_VERSION_MAX),
      active: payload.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAppCard(appId: string): Promise<void> {
  const path = `apps/${appId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordAppOpen(app: AppCard, profile: UserProfile): Promise<void> {
  const userStatPath = `apps/${app.id}/userStats/${profile.uid}`;
  try {
    const userStatRef = doc(db, 'apps', app.id, 'userStats', profile.uid);
    const statSnap = await getDoc(userStatRef);
    const isFirstOpenByUser = !statSnap.exists();

    const batch = writeBatch(db);
    const appRef = doc(db, 'apps', app.id);

    batch.update(appRef, {
      openCount: increment(1),
      ...(isFirstOpenByUser ? { uniqueUsersCount: increment(1) } : {}),
      updatedAt: serverTimestamp(),
    });

    if (isFirstOpenByUser) {
      batch.set(userStatRef, {
        appId: app.id,
        appTitle: trunc(app.title, BLUEPRINT_LIMITS.APP_TITLE_MAX),
        userId: profile.uid,
        userName: trunc(profile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
        userEmail: trunc(profile.email, BLUEPRINT_LIMITS.EMAIL_MAX),
        openCount: 1,
        firstOpenedAt: serverTimestamp(),
        lastOpenedAt: serverTimestamp(),
      });
    } else {
      batch.update(userStatRef, {
        openCount: increment(1),
        lastOpenedAt: serverTimestamp(),
        appTitle: trunc(app.title, BLUEPRINT_LIMITS.APP_TITLE_MAX),
        userName: trunc(profile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
      });
    }

    const logId = generateSafeId('log');
    batch.set(doc(db, 'accessLogs', logId), {
      appId: app.id,
      appTitle: trunc(app.title, BLUEPRINT_LIMITS.APP_TITLE_MAX),
      appCategory: app.category,
      userId: profile.uid,
      userName: trunc(profile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
      userEmail: trunc(profile.email, BLUEPRINT_LIMITS.EMAIL_MAX),
      verifiedCode: trunc(profile.verifiedCode || '', 32),
      openedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', profile.uid), {
      totalOpens: increment(1),
      updatedAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userStatPath);
  }
}

export async function fetchAppReviews(appId: string): Promise<AppReview[]> {
  const path = `apps/${appId}/reviews`;
  try {
    const q = query(
      collection(db, 'apps', appId, 'reviews'),
      where('appId', '==', appId),
      limit(30)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppReview, 'id'>) }));
    list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitAppReview(
  app: AppCard,
  profile: UserProfile,
  rating: number,
  comment: string
): Promise<{ ok: boolean; message: string }> {
  const reviewPath = `apps/${app.id}/reviews/${profile.uid}`;
  const cleanComment = trunc(comment, BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX);
  if (!cleanComment) {
    return { ok: false, message: 'Silakan tulis komentar ulasan Anda terlebih dahulu.' };
  }

  try {
    const reviewRef = doc(db, 'apps', app.id, 'reviews', profile.uid);
    const existing = await getDoc(reviewRef);
    if (existing.exists()) {
      return { ok: false, message: 'Anda sudah memberikan ulasan untuk aplikasi ini.' };
    }

    const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
    const newCount = app.reviewCount + 1;
    const baseTotal = app.reviewCount === 0 ? 0 : app.ratingAvg * app.reviewCount;
    const newAvg = Number(((baseTotal + clampedRating) / newCount).toFixed(2));

    const batch = writeBatch(db);
    batch.set(reviewRef, {
      appId: app.id,
      userId: profile.uid,
      userName: trunc(profile.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
      rating: clampedRating,
      comment: cleanComment,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'apps', app.id), {
      ratingAvg: newAvg,
      reviewCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { ok: true, message: 'Terima kasih! Ulasan Anda berhasil disimpan.' };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reviewPath);
  }
}

export interface NavMenuFormPayload {
  title: string;
  subtitle: string;
  iconName: string;
  pastelTheme: PastelTheme;
  actionType: NavMenuActionType;
  url: string;
  modalTitle: string;
  modalBody: string;
  actionLabel: string;
  order: number;
  active: boolean;
}

export async function seedStarterNavMenus(adminUid: string): Promise<void> {
  const path = 'navMenus';
  try {
    const batch = writeBatch(db);
    for (const item of STARTER_NAV_MENUS) {
      batch.set(doc(db, 'navMenus', item.id), {
        title: trunc(item.title, BLUEPRINT_LIMITS.NAV_TITLE_MAX),
        subtitle: trunc(item.subtitle, BLUEPRINT_LIMITS.NAV_SUBTITLE_MAX),
        iconName: trunc(item.iconName, BLUEPRINT_LIMITS.APP_ICON_MAX),
        pastelTheme: item.pastelTheme,
        actionType: item.actionType,
        url: trunc(item.url, BLUEPRINT_LIMITS.APP_URL_MAX),
        modalTitle: trunc(item.modalTitle, BLUEPRINT_LIMITS.NAV_MODAL_TITLE_MAX),
        modalBody: trunc(item.modalBody, BLUEPRINT_LIMITS.NAV_MODAL_BODY_MAX),
        actionLabel: trunc(item.actionLabel, BLUEPRINT_LIMITS.NAV_ACTION_LABEL_MAX),
        order: item.order,
        active: true,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createNavMenu(payload: NavMenuFormPayload, adminUid: string): Promise<string> {
  const id = generateSafeId('nav');
  const path = `navMenus/${id}`;
  const rawUrl = payload.url.trim();
  const cleanUrl = rawUrl
    ? rawUrl.startsWith('http')
      ? rawUrl
      : `https://${rawUrl}`
    : '';

  try {
    await setDoc(doc(db, 'navMenus', id), {
      title: trunc(payload.title || 'Menu Baru', BLUEPRINT_LIMITS.NAV_TITLE_MAX) || 'Menu Baru',
      subtitle: trunc(payload.subtitle || '', BLUEPRINT_LIMITS.NAV_SUBTITLE_MAX),
      iconName: trunc(payload.iconName || 'Sparkles', BLUEPRINT_LIMITS.APP_ICON_MAX) || 'Sparkles',
      pastelTheme: payload.pastelTheme,
      actionType: payload.actionType,
      url: trunc(cleanUrl, BLUEPRINT_LIMITS.APP_URL_MAX),
      modalTitle: trunc(payload.modalTitle || payload.title || '', BLUEPRINT_LIMITS.NAV_MODAL_TITLE_MAX),
      modalBody: trunc(payload.modalBody || '', BLUEPRINT_LIMITS.NAV_MODAL_BODY_MAX),
      actionLabel: trunc(payload.actionLabel || 'Buka Tautan', BLUEPRINT_LIMITS.NAV_ACTION_LABEL_MAX),
      order: Math.max(0, Math.min(999, Math.floor(Number(payload.order) || 0))),
      active: Boolean(payload.active),
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNavMenu(menuId: string, payload: NavMenuFormPayload): Promise<void> {
  const path = `navMenus/${menuId}`;
  const rawUrl = payload.url.trim();
  const cleanUrl = rawUrl
    ? rawUrl.startsWith('http')
      ? rawUrl
      : `https://${rawUrl}`
    : '';

  try {
    await updateDoc(doc(db, 'navMenus', menuId), {
      title: trunc(payload.title || 'Menu', BLUEPRINT_LIMITS.NAV_TITLE_MAX) || 'Menu',
      subtitle: trunc(payload.subtitle || '', BLUEPRINT_LIMITS.NAV_SUBTITLE_MAX),
      iconName: trunc(payload.iconName || 'Sparkles', BLUEPRINT_LIMITS.APP_ICON_MAX) || 'Sparkles',
      pastelTheme: payload.pastelTheme,
      actionType: payload.actionType,
      url: trunc(cleanUrl, BLUEPRINT_LIMITS.APP_URL_MAX),
      modalTitle: trunc(payload.modalTitle || payload.title || '', BLUEPRINT_LIMITS.NAV_MODAL_TITLE_MAX),
      modalBody: trunc(payload.modalBody || '', BLUEPRINT_LIMITS.NAV_MODAL_BODY_MAX),
      actionLabel: trunc(payload.actionLabel || 'Buka Tautan', BLUEPRINT_LIMITS.NAV_ACTION_LABEL_MAX),
      order: Math.max(0, Math.min(999, Math.floor(Number(payload.order) || 0))),
      active: Boolean(payload.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNavMenu(menuId: string): Promise<void> {
  const path = `navMenus/${menuId}`;
  try {
    await deleteDoc(doc(db, 'navMenus', menuId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
