import type { Timestamp } from 'firebase/firestore';

export type AppCategory = string;

export type PastelTheme =
  | 'sky'
  | 'ocean'
  | 'aqua'
  | 'mint'
  | 'emerald'
  | 'pistachio'
  | 'lime'
  | 'lemon'
  | 'butter'
  | 'mango'
  | 'tangerine'
  | 'peach'
  | 'coral'
  | 'rose'
  | 'berry'
  | 'blush'
  | 'orchid'
  | 'lavender'
  | 'periwinkle'
  | 'cobalt'
  | 'pastelBabyBlue'
  | 'pastelMintCream'
  | 'pastelSage'
  | 'pastelVanilla'
  | 'pastelApricot'
  | 'pastelSakura'
  | 'pastelLilac'
  | 'pastelCloud'
  | 'pastelSand'
  | 'pastelPowderRose';

export type AccessType = string;

export type IconKey =
  | 'Baby'
  | 'TrendingUp'
  | 'BookOpen'
  | 'Wallet'
  | 'Sparkles'
  | 'HeartHandshake'
  | 'GraduationCap'
  | 'Video'
  | 'ShoppingBag'
  | 'CalendarHeart'
  | 'Palette'
  | 'Rocket'
  | 'Heart'
  | 'Star'
  | 'Gift'
  | 'Camera'
  | 'Music'
  | 'Calculator'
  | 'BookMarked'
  | 'Store'
  | 'Info'
  | 'Users'
  | 'Headphones'
  | 'Handshake'
  | 'FileText'
  | 'ImageIcon';

export type ViewMode =
  | 'hub'
  | 'catalog'
  | 'popular'
  | 'history'
  | 'profile'
  | 'admin';

export interface PortalSettings {
  brandName: string;
  tagline: string;
  creatorCredit: string;
  welcomeGreeting: string;
  adminName: string;
  adminBio: string;
  whatsappUrl: string;
  communityUrl: string;
  elearningUrl: string;
  coverAssetsUrl: string;
  affiliateUrl: string;
  liveGuideUrl: string;
  storeTemplateUrl: string;
  customCategories?: string[];
  customAccessTypes?: string[];
  seeded: boolean;
  updatedAt?: Timestamp;
}

export type NavMenuActionType = 'modal' | 'url' | 'catalog';

export interface NavMenuItem {
  id: string;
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
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  bio: string;
  photoUrl: string;
  role: 'user' | 'admin';
  isVerified: boolean;
  verifiedCode: string;
  status: 'active' | 'suspended';
  totalOpens: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  lastActiveAt?: Timestamp;
}

export interface VerificationCode {
  id: string;
  code: string;
  label: string;
  active: boolean;
  maxUses: number;
  usedCount: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AppCard {
  id: string;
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
  openCount: number;
  uniqueUsersCount: number;
  ratingAvg: number;
  reviewCount: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AppUserStat {
  id: string;
  appId: string;
  appTitle: string;
  userId: string;
  userName: string;
  userEmail: string;
  openCount: number;
  firstOpenedAt?: Timestamp;
  lastOpenedAt?: Timestamp;
}

export interface AppReview {
  id: string;
  appId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp;
}

export interface AccessLog {
  id: string;
  appId: string;
  appTitle: string;
  appCategory: AppCategory;
  userId: string;
  userName: string;
  userEmail: string;
  verifiedCode: string;
  openedAt?: Timestamp;
}

// Validation Synchronicity constants matching firebase-blueprint.json & firestore.rules verbatim
export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  CODE_REGEX: /^[A-Z0-9_-]{3,32}$/,
  URL_REGEX: /^https?:\/\/.+/,
  BRAND_NAME_MAX: 100,
  TAGLINE_MAX: 200,
  CREATOR_CREDIT_MAX: 100,
  WELCOME_GREETING_MAX: 160,
  ADMIN_NAME_MAX: 80,
  ADMIN_BIO_MAX: 400,
  SETTING_URL_MAX: 300,
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 150,
  PHONE_MAX: 30,
  BIO_MAX: 300,
  PHOTO_URL_MAX: 500,
  CODE_LABEL_MAX: 100,
  APP_TITLE_MAX: 100,
  APP_DEVELOPER_MAX: 80,
  APP_CATEGORY_MAX: 60,
  APP_SHORT_DESC_MAX: 220,
  APP_FULL_DESC_MAX: 2000,
  APP_FEATURES_MAX: 10,
  APP_FEATURE_ITEM_MAX: 160,
  APP_URL_MAX: 500,
  APP_ICON_MAX: 300,
  APP_ACCESS_TYPE_MAX: 40,
  APP_ACCESS_NOTE_MAX: 60,
  APP_VERSION_MAX: 20,
  REVIEW_COMMENT_MAX: 500,
  NAV_TITLE_MAX: 80,
  NAV_SUBTITLE_MAX: 140,
  NAV_MODAL_TITLE_MAX: 120,
  NAV_MODAL_BODY_MAX: 2000,
  NAV_ACTION_LABEL_MAX: 60,
} as const;
