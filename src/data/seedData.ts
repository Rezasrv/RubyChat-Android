import type {
  AppAccount,
  CacheBucket,
  CallRecord,
  Chat,
  DirectoryUser,
  GifItem,
  ModerationReport,
  OwnerInspectChatThread,
  PersonalFileItem,
  RubinoActivityEvent,
  RubinoPost,
  Story,
  SupportTicket,
  UserProfile,
  VitrinMediaItem,
  VodItem,
  WalletTransaction,
} from '../types/rubika';
import { DEFAULT_CATEGORY_NOTIFICATION_PREFS } from '../utils/notificationPrefsLogic';

export const SAMPLE_ATTACH_IMAGES: Array<{ label: string; url: string }> = [];

export const CURATED_GIFS: GifItem[] = [
  {
    id: 'gif-salam',
    title: 'سلام و درود!',
    subtitle: 'انرژی مثبت صبحگاهی',
    emoji: '👋✨',
    gradient: 'from-teal-500 via-emerald-500 to-cyan-600',
  },
  {
    id: 'gif-clap',
    title: 'ایول دمت گرم!',
    subtitle: 'تشویق فوق‌العاده',
    emoji: '👏🔥',
    gradient: 'from-amber-500 via-orange-500 to-rose-500',
  },
  {
    id: 'gif-laugh',
    title: 'خیلی باحال بود!',
    subtitle: 'خنده از ته دل',
    emoji: '😂🎉',
    gradient: 'from-sky-500 via-indigo-500 to-violet-600',
  },
  {
    id: 'gif-love',
    title: 'عشق و محبت',
    subtitle: 'قلب‌های فراوان',
    emoji: '❤️💐',
    gradient: 'from-rose-500 via-pink-500 to-fuchsia-600',
  },
  {
    id: 'gif-rocket',
    title: 'بزن بریم!',
    subtitle: 'پرتاب پروژه جدید',
    emoji: '🚀⚡',
    gradient: 'from-indigo-600 via-blue-600 to-cyan-500',
  },
  {
    id: 'gif-tea',
    title: 'چای تازه‌دم ایرانی',
    subtitle: 'یک فنجان آرامش',
    emoji: '🍵🌿',
    gradient: 'from-emerald-600 via-teal-600 to-lime-600',
  },
  {
    id: 'gif-hundred',
    title: 'صددرصد تایید!',
    subtitle: 'کیفیت عالی',
    emoji: '💯🌟',
    gradient: 'from-slate-800 via-teal-700 to-emerald-600',
  },
  {
    id: 'gif-party',
    title: 'تبریک فراوان!',
    subtitle: 'جشن و شادی',
    emoji: '🥳🎊',
    gradient: 'from-purple-600 via-pink-500 to-amber-500',
  },
];

export const INITIAL_PROFILE: UserProfile = {
  name: 'Reza',
  username: '@Reza',
  phone: '09023542281',
  isOwner: true,
  bio: 'مالک و بنیان‌گذار سوپراپلیکیشن روبی‌چت · مدیریت شبکه و امنیت کاربران',
  birthDateLabel: 'مرداد ۱۲، ۱۳۷۲ (۳۳ ساله)',
  showBirthDate: true,
  avatarInitials: 'RZ',
  showLastSeen: true,
  lastSeenScope: 'everyone',
  phoneVisibility: 'contacts',
  groupInviteScope: 'everyone',
  appLockEnabled: false,
  appLockPin: '1234',
  preventForwarding: false,
  autoDeleteTimer: 'off',
  activeSessions: [
    {
      id: 'sess-current',
      deviceName: 'دستگاه فعلی کاربر',
      platform: 'RubiChat Web 8.0',
      location: 'ایران',
      lastActive: 'آنلاین (هم‌اکنون)',
      isCurrent: true,
    },
  ],
  notificationsEnabled: true,
  contactJoinAlerts: true,
  autoDownloadMedia: true,
  fontSize: 'medium',
  uiFont: 'vazirmatn',
  accentTheme: 'teal',
  templateStyle: 'glass_pro',
  chatThreadTemplate: 'aurora_glass',
  liveShimmer8kEnabled: true,
  language: 'fa',
  chatWallpaper: 'clean',
  twoFactorEnabled: true,
  twoFactorPin: '7394',
  twoFactorBackupCodes: [
    { code: 'RB-4829-10K4', used: false },
    { code: 'RB-7315-82M9', used: false },
    { code: 'RB-9042-37P6', used: false },
    { code: 'RB-2186-54W3', used: false },
    { code: 'RB-6590-18R7', used: false },
    { code: 'RB-3471-92X5', used: false },
    { code: 'RB-8124-66N2', used: false },
    { code: 'RB-5308-79Q8', used: false },
  ],
  categoryNotificationPrefs: DEFAULT_CATEGORY_NOTIFICATION_PREFS,
  authTemplateId: 'aurora_live',
  isPrivateRubino: false,
  disableIncomingMessages: false,
  enabledFolders: ['all', 'personal', 'groups', 'channels', 'unread'],
  isPremium: false,
  premiumBadgeIcon: 'blue_tick',
  subscriptionHistory: [],
  ghostMode: false,
  autoTranslateMessages: false,
  premiumHighContrast8k: true,
  premiumPriorityAudio: true,
  premiumStory48h: false,
  installedAppVersion: '8.0.0',
  antiPhishingEnabled: true,
  securityLog: [],
};

export const INITIAL_ACCOUNTS: AppAccount[] = [
  {
    id: 'acc-owner',
    name: 'Reza',
    username: '@Reza',
    phone: '09023542281',
    password: 'Reza1387fmk0',
    isOwner: true,
    twoFactorEnabled: true,
    twoFactorPin: '7394',
    twoFactorBackupCodes: [
      { code: 'RB-4829-10K4', used: false },
      { code: 'RB-7315-82M9', used: false },
      { code: 'RB-9042-37P6', used: false },
      { code: 'RB-2186-54W3', used: false },
      { code: 'RB-6590-18R7', used: false },
      { code: 'RB-3471-92X5', used: false },
      { code: 'RB-8124-66N2', used: false },
      { code: 'RB-5308-79Q8', used: false },
    ],
    bio: 'مالک و بنیان‌گذار سوپراپلیکیشن روبی‌چت · مدیریت شبکه و امنیت کاربران',
    birthDateLabel: 'مرداد ۱۲، ۱۳۷۲ (۳۳ ساله)',
    showBirthDate: true,
    avatarInitials: 'RZ',
    avatarBg: 'bg-sky-600',
    followersCount: 0,
    followingCount: 0,
    isPrivateRubino: false,
    disableIncomingMessages: false,
    isPremium: false,
    premiumBadgeIcon: 'blue_tick',
  },
];

export const INITIAL_DIRECTORY_USERS: DirectoryUser[] = [];

export const INITIAL_REPORTS: ModerationReport[] = [];

export const INITIAL_STORIES: Story[] = [];

export const INITIAL_CHATS: Chat[] = [
  {
    id: 'chat-saved',
    title: 'پیام‌های ذخیره شده',
    kind: 'saved',
    avatarInitials: 'ذخ',
    avatarBg: 'bg-slate-900',
    isPinned: true,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  },
  {
    id: 'chat-channel-official',
    title: 'کانال رسمی روبی‌چت',
    kind: 'channel',
    isOfficial: true,
    communityTemplate: 'classic',
    handle: '@rubichat_official',
    inviteLink: 'rubichat.ir/c/rubichat_official',
    description: 'اطلاعیه‌های رسمی، آپدیت‌های امنیتی 8K و راهنمای امکانات جدید روبی‌چت برای همه کاربران',
    avatarInitials: 'رچ',
    avatarBg: 'bg-slate-900',
    isVerified: true,
    membersCount: 1,
    slowModeSec: 0,
    lockMediaForMembers: true,
    requireJoinApproval: false,
    members: [
      {
        id: 'acc-owner',
        name: 'Reza',
        username: '@Reza',
        phone: '09023542281',
        avatarInitials: 'RZ',
        avatarBg: 'bg-sky-600',
        role: 'owner',
      },
    ],
    removedMembers: [],
    dailyViews: [],
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  },
];

export const INITIAL_RUBINO_POSTS: RubinoPost[] = [];

export const INITIAL_RUBINO_ACTIVITY: RubinoActivityEvent[] = [];

export const INITIAL_WALLET_BALANCE = 0;

export const INITIAL_TRANSACTIONS: WalletTransaction[] = [];

export const INITIAL_VOD_ITEMS: VodItem[] = [];

export const INITIAL_CALLS: CallRecord[] = [];

export const INITIAL_CACHE_BUCKETS: CacheBucket[] = [
  {
    id: 'cache-img-chats',
    category: 'images',
    title: 'کش تصاویر گفتگوها و کانال‌ها',
    description: 'تصاویر ذخیره‌شده از گفتگوها و کانال‌ها',
    sizeMb: 0,
    filesCount: 0,
    ageDays: 0,
    lastAccessedLabel: 'بدون فایل',
  },
  {
    id: 'cache-img-rubino',
    category: 'images',
    title: 'کش تصاویر روبینو و استوری‌ها',
    description: 'تصاویر کش‌شده پست‌های روبینو و استوری‌ها',
    sizeMb: 0,
    filesCount: 0,
    ageDays: 0,
    lastAccessedLabel: 'بدون فایل',
  },
  {
    id: 'cache-vid-chats',
    category: 'videos',
    title: 'کش ویدیوها و گیف‌های گفتگوها',
    description: 'ویدیوها و گیف‌های ذخیره‌شده در دستگاه',
    sizeMb: 0,
    filesCount: 0,
    ageDays: 0,
    lastAccessedLabel: 'بدون فایل',
  },
  {
    id: 'cache-audio-docs',
    category: 'audio_docs',
    title: 'پیام‌های صوتی و اسناد',
    description: 'فایل‌های صوتی و اسناد ذخیره‌شده',
    sizeMb: 0,
    filesCount: 0,
    ageDays: 0,
    lastAccessedLabel: 'بدون فایل',
  },
];

export const SEED_USER_AUDIT_THREADS: OwnerInspectChatThread[] = [];

export const INITIAL_PERSONAL_FILES: PersonalFileItem[] = [];

export const INITIAL_VITRIN_ITEMS: VitrinMediaItem[] = [];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [];


