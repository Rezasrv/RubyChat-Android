import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Ban,
  BarChart3,
  Bell,
  Bookmark,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileAudio,
  FileText,
  Film,
  Fingerprint,
  FolderKanban,
  Globe,
  HardDrive,
  Headphones,
  Image as ImageIcon,
  KeyRound,
  Laptop,
  Layers,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  MessageSquareOff,
  MoreVertical,
  Music,
  Package,
  Palette,
  Phone,
  QrCode,
  RefreshCw,
  ScrollText,
  Search,
  Send,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  User,
  UserPlus,
  UserX,
  Users,
  Vibrate,
  Video,
  Volume2,
  Wallet,
  Wifi,
  WifiOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AccentTheme,
  AppAccount,
  AppLanguage,
  ArchiveLockConfig,
  AutoDeleteTimerOption,
  CacheBucket,
  CacheMediaCategory,
  Chat,
  ChatCategoryNotificationKey,
  ChatFolder,
  ChatWallpaper,
  DirectoryUser,
  ModerationReport,
  NotificationSoundId,
  PersonalFileCategory,
  PersonalFileItem,
  PrivacyAudienceScope,
  TerminatedAccountRecord,
  UiFontId,
  UserProfile,
  VibrationPatternId,
  WalletTransaction,
} from '../types/rubika';
import type { BirthDateVisibility } from '../types/rubika';
import { formatToman, toPersianDigits } from '../utils/chatLogic';
import {
  formatBackupCodesForExport,
  generateBackupCodes,
  getRemainingBackupCodesCount,
} from '../utils/backupCodesLogic';
import {
  FREE_MAX_ACCOUNTS,
  PREMIUM_MAX_ACCOUNTS,
  getMaxAllowedAccounts,
  inferReportSeverity,
  isAppOwner,
  isUserCurrentlyBanned,
  searchUsersForOwnerBlueKey,
  validateProfileUsername,
} from '../utils/moderationLogic';
import {
  CHAT_NOTIFICATION_CATEGORIES,
  NOTIFICATION_SOUND_OPTIONS,
  resolveCategoryNotificationPrefs,
  updateCategoryNotificationPref,
  VIBRATION_PATTERN_OPTIONS,
} from '../utils/notificationPrefsLogic';
import {
  countGrantedPermissions,
  DEVICE_PERMISSION_ITEMS,
  getPermissionStatusLabelFa,
  type DevicePermissionKey,
  type DevicePermissionsState,
} from '../utils/permissionsLogic';
import {
  APP_RELEASE_NOTES,
  LATEST_APP_VERSION,
  PREMIUM_BADGE_OPTIONS,
} from '../utils/premiumLogic';
import { compressImageFileToWebP } from '../utils/mediaUpload';
import { CHAT_THREAD_TEMPLATES, getChatThreadTemplate } from '../utils/chatThemeLogic';
import { getUiFontOption, UI_FONT_OPTIONS } from '../utils/fontLogic';
import {
  AUTO_CLEANUP_MIN_AGE_DAYS,
  calculateStorageSummary,
  filterAndSortPersonalFiles,
  findOldMediaCaches,
  formatStorageSizeFa,
  type PersonalFileSortBy,
} from '../utils/storageLogic';
import type { WalletOperationInput } from '../utils/superAppLogic';
import {
  makeImageWallpaper,
  makeSolidColorWallpaper,
  parseChatWallpaper,
  PRESET_WALLPAPER_IMAGES,
  SOLID_WALLPAPER_COLORS,
} from '../utils/wallpaperLogic';
import {
  appendSecurityEvent,
  calculateSecurityAudit,
} from '../utils/securityLogic';
import { validateArchivePattern, validateArchivePin } from '../utils/archiveLockLogic';
import {
  CURRENT_JALALI_DATE,
  formatBirthDateDisplay,
  formatJalaliBirthDateWithAge,
  getBirthDateVisibilityLabel,
  JALALI_MONTHS,
  parseBirthDateString,
  resolveBirthDateVisibility,
} from '../utils/birthDateLogic';
import {
  addProfilePhotos,
  normalizeAvatarGallery,
  removeProfilePhoto,
  selectProfilePhoto,
} from '../utils/avatarGalleryLogic';
import {
  enrollDeviceBiometric,
  isPlatformBiometricAvailable,
} from '../utils/biometricLogic';
import { resolveEffectiveInstalledVersion } from '../utils/ownerAppsLogic';
import { Avatar } from './Avatar';
import { DayNightSwitch } from './DayNightSwitch';
import { JalaliBirthDateWheelModal } from './JalaliBirthDateWheelModal';
import { PremiumBadge } from './PremiumBadge';
import { ProWalletPanel } from './ProWalletPanel';
import { QrCodeSection } from './QrCodeSection';
import {
  AccountAutoDestructPanel,
  RubikaAppearancePreviewPanel,
} from './RubikaProfileSettingsPanels';

interface SettingsViewProps {
  profile: UserProfile;
  accounts: AppAccount[];
  activeAccountId: string;
  chats: Chat[];
  directoryUsers: DirectoryUser[];
  reports: ModerationReport[];
  terminatedAccounts?: TerminatedAccountRecord[];
  cacheBuckets: CacheBucket[];
  personalFiles: PersonalFileItem[];
  walletBalance: number;
  walletTransactions: WalletTransaction[];
  archiveLock: ArchiveLockConfig;
  supportWaitingCount?: number;
  onUpdateProfile: (next: UserProfile) => void;
  onOpenRegisterAccount: () => void;
  onOpenLoginAccount?: () => void;
  onRequestSwitchAccount: (accountId: string) => void;
  onResolveReport: (reportId: string, action: 'ban_24h' | 'dismiss') => void;
  onOwnerOpenUserChat?: (target: { username: string; phone?: string; name?: string }) => void;
  onOwnerImpersonateUser?: (target: { username: string; phone?: string; name?: string }) => void;
  onOwnerTerminateAccount?: (
    target: { username: string; phone?: string; name?: string },
    reason?: string
  ) => { ok: boolean; error?: string };
  onWalletOp: (input: WalletOperationInput) => { ok: boolean; error?: string };
  onDeletePersonalFile: (fileId: string) => void;
  onClearPersonalFilesCategory: (category: PersonalFileCategory | 'all') => void;
  onOpenConfigureArchiveLock?: () => void;
  onOpenLiveSupport?: () => void;
  onOpenSavedMessages: () => void;
  onScanQrPayload: (rawPayload: string) => { ok: boolean; message: string };
  onClearCacheCategory: (category: CacheMediaCategory) => { freedMb: number; freedFiles: number };
  onClearSingleBucket: (bucketId: string) => { freedMb: number; freedFiles: number };
  onClearOldMediaCaches?: () => { freedMb: number; freedFiles: number; cleanedCount: number };
  onClearAllCaches: () => { freedMb: number; freedFiles: number };
  onLockAppNow?: () => void;
  onOwnerBroadcastOfficial?: (text: string) => { ok: boolean; channelsCount: number };
  onOpenOwnerDashboard?: () => void;
  devicePermissions?: DevicePermissionsState;
  onRequestPermission?: (key: DevicePermissionKey) => void;
  blockedUsernames?: string[];
  onUnblockUsername?: (username: string) => void;
  onLogout?: () => void;
  pendingDeletionCodeIssued?: boolean;
  onRequestDeletionSupportCode?: () => { ok: boolean; code?: string; error?: string };
  onVerifyAndSelfDeleteAccount?: (code: string) => { ok: boolean; error?: string };
  onOpenDesktopWorkspace?: () => void;
  onOpenNotifications?: () => void;
  unreadBroadcastsCount?: number;
  cloudConnected?: boolean;
  cloudAuthEmail?: string | null;
  onConnectGoogleCloud?: () => void | Promise<void>;
  onDisconnectGoogleCloud?: () => void | Promise<void>;
  isDark?: boolean;
  onToggleDark?: () => void;
}

type PrivacySubFolder = 'overview' | 'info' | 'lock' | 'chats' | 'sessions' | 'delete_account';

type SettingsFolder =
  | 'wallet'
  | 'premium'
  | 'files'
  | 'appearance'
  | 'privacy'
  | 'qr'
  | 'language'
  | 'folders'
  | 'storage'
  | 'updates'
  | 'notifications'
  | 'sound_vibration'
  | 'rules'
  | 'moderation';

type AppearanceSubFolder =
  | 'overview'
  | 'theme'
  | 'chat_templates'
  | 'fonts_8k'
  | 'wallpaper';

const ACCENT_OPTIONS: { id: AccentTheme; label: string; swatchClass: string }[] = [
  { id: 'teal', label: 'فیروزه‌ای', swatchClass: 'bg-teal-600' },
  { id: 'sky', label: 'آبی آسمانی', swatchClass: 'bg-sky-600' },
  { id: 'indigo', label: 'نیلی مدرن', swatchClass: 'bg-indigo-600' },
  { id: 'violet', label: 'کهکشانی', swatchClass: 'bg-violet-600' },
  { id: 'emerald', label: 'زمردی زنده', swatchClass: 'bg-emerald-600' },
  { id: 'rose', label: 'رز یاقوتی', swatchClass: 'bg-rose-600' },
  { id: 'amber', label: 'کهربایی', swatchClass: 'bg-amber-600' },
];

const LANGUAGE_OPTIONS: { id: AppLanguage; label: string; native: string; sample: string }[] = [
  { id: 'fa', label: 'فارسی', native: 'Persian (Iran)', sample: 'پیام‌رسان فوق‌العاده روبی‌چت آماده است.' },
  { id: 'en', label: 'انگلیسی', native: 'English', sample: 'RubiChat Super-App Messenger is ready.' },
  { id: 'ku', label: 'کوردی', native: 'کوردیی ناوەندی', sample: 'پەیامنێری ڕووبی‌چەت ئامادەیە.' },
  { id: 'az', label: 'تورکی آزربایجانی', native: 'Azərbaycanca', sample: 'RubiChat mesajlaşma tətbiqi hazırdır.' },
];

const FOLDER_CHOICES: { id: ChatFolder; label: string; desc: string }[] = [
  { id: 'personal', label: 'گفتگوهای شخصی', desc: 'نمایش پوشه چت‌های دو نفره و پیام‌های ذخیره شده' },
  { id: 'groups', label: 'گروه‌ها', desc: 'نمایش پوشه گروه‌های دوستانه و کاری' },
  { id: 'channels', label: 'کانال‌ها', desc: 'نمایش پوشه کانال‌های خبری و محتوایی' },
  { id: 'unread', label: 'پیام‌های نخوانده', desc: 'نمایش سریع گفتگوهای دارای پیام خوانده‌نشده' },
];

const AUDIENCE_LABELS: { id: PrivacyAudienceScope; label: string }[] = [
  { id: 'everyone', label: 'همه' },
  { id: 'contacts', label: 'مخاطبین' },
  { id: 'nobody', label: 'هیچ‌کس' },
];

const AUTO_DELETE_OPTIONS: { id: AutoDeleteTimerOption; label: string }[] = [
  { id: 'off', label: 'خاموش' },
  { id: '24h', label: '۲۴ ساعت' },
  { id: '7d', label: '۷ روز' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  accounts,
  activeAccountId,
  chats,
  directoryUsers,
  reports,
  terminatedAccounts = [],
  cacheBuckets,
  personalFiles,
  walletBalance,
  walletTransactions,
  archiveLock,
  supportWaitingCount = 0,
  onUpdateProfile,
  onOpenRegisterAccount,
  onOpenLoginAccount,
  onRequestSwitchAccount,
  onResolveReport,
  onOwnerOpenUserChat,
  onOwnerImpersonateUser,
  onOwnerTerminateAccount,
  onWalletOp,
  onDeletePersonalFile,
  onClearPersonalFilesCategory,
  onOpenConfigureArchiveLock,
  onOpenLiveSupport,
  onOpenSavedMessages,
  onScanQrPayload,
  onClearCacheCategory,
  onClearSingleBucket,
  onClearOldMediaCaches,
  onClearAllCaches,
  onLockAppNow,
  onOwnerBroadcastOfficial,
  onOpenOwnerDashboard,
  devicePermissions,
  onRequestPermission,
  blockedUsernames = [],
  onUnblockUsername,
  onLogout,
  pendingDeletionCodeIssued = false,
  onRequestDeletionSupportCode,
  onVerifyAndSelfDeleteAccount,
  onOpenDesktopWorkspace,
  onOpenNotifications,
  unreadBroadcastsCount = 0,
  cloudConnected = false,
  cloudAuthEmail = null,
  onConnectGoogleCloud,
  onDisconnectGoogleCloud,
  isDark = false,
  onToggleDark,
}) => {
  const [activeFolder, setActiveFolder] = useState<SettingsFolder>('wallet');
  const [appearanceSubFolder, setAppearanceSubFolder] = useState<AppearanceSubFolder>('overview');
  const [privacySubFolder, setPrivacySubFolder] = useState<PrivacySubFolder>('overview');
  const [deletionCodeInput, setDeletionCodeInput] = useState('');
  const [deletionFeedback, setDeletionFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [mobileFolderOpen, setMobileFolderOpen] = useState(false);
  const [showAccountsMenu, setShowAccountsMenu] = useState(false);
  const [showOverflowMenu, setShowOverflowMenu] = useState(false);
  const [showSettingsSearch, setShowSettingsSearch] = useState(false);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');
  const [showQuickIdentityModal, setShowQuickIdentityModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showJalaliWheelModal, setShowJalaliWheelModal] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [avatarLightboxIndex, setAvatarLightboxIndex] = useState(0);
  const [avatarZoom, setAvatarZoom] = useState(1);

  const [serverHealth, setServerHealth] = useState<{
    loading: boolean;
    ok: boolean;
    latencyMs: number | null;
    realtimeWs: boolean;
    databasePersisted: boolean;
    connectedClients: number;
    onlineUsersCount: number;
    storedUsersCount: number;
    storedPostsCount: number;
    serverTime?: string;
  }>({
    loading: true,
    ok: false,
    latencyMs: null,
    realtimeWs: false,
    databasePersisted: false,
    connectedClients: 0,
    onlineUsersCount: 0,
    storedUsersCount: 0,
    storedPostsCount: 0,
  });
  const [cloudActionBusy, setCloudActionBusy] = useState(false);

  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [phone, setPhone] = useState(profile.phone);
  const [bio, setBio] = useState(profile.bio);
  const [birthDateLabel, setBirthDateLabel] = useState(profile.birthDateLabel ?? '');
  const [birthDateVisibility, setBirthDateVisibility] = useState<BirthDateVisibility>(() =>
    resolveBirthDateVisibility(profile.showBirthDate, profile.birthDateVisibility)
  );
  const [showBirthDate, setShowBirthDate] = useState(profile.showBirthDate !== false);
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [twoFactorPin, setTwoFactorPin] = useState(profile.twoFactorPin);
  const [appLockPin, setAppLockPin] = useState(profile.appLockPin ?? '1234');
  const [appLockPatternDraft, setAppLockPatternDraft] = useState<number[]>(
    profile.appLockPattern && profile.appLockPattern.length >= 4
      ? profile.appLockPattern
      : [0, 1, 2, 5, 8]
  );
  const [appLockConfigNotice, setAppLockConfigNotice] = useState<string | null>(null);
  const [biometricSupported, setBiometricSupported] = useState<boolean | null>(null);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricNotice, setBiometricNotice] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);
  const [backupCodesNotice, setBackupCodesNotice] = useState<string | null>(null);
  const [showOwnerBlueKey, setShowOwnerBlueKey] = useState(false);
  const [ownerLockUnlocked, setOwnerLockUnlocked] = useState(!profile.ownerLockEnabled);
  const [ownerLockPinInput, setOwnerLockPinInput] = useState('');
  const [ownerLockPinDraft, setOwnerLockPinDraft] = useState(profile.ownerLockPin ?? '2026');
  const [ownerLockError, setOwnerLockError] = useState<string | null>(null);
  const [ownerSearchQuery, setOwnerSearchQuery] = useState('');
  const [ownerFilterMode, setOwnerFilterMode] = useState<'all' | 'premium' | 'banned'>('all');
  const [ownerBroadcastText, setOwnerBroadcastText] = useState('');
  const [ownerActionNotice, setOwnerActionNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState('');
  const [wallpaperNotice, setWallpaperNotice] = useState<string | null>(null);
  const [updateProgress, setUpdateProgress] = useState<number | null>(null);
  const [updateStatusMsg, setUpdateStatusMsg] = useState<string | null>(null);
  const wallpaperFileRef = useRef<HTMLInputElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const settingsScrollRef = useRef<HTMLDivElement | null>(null);

  // Personal File Manager filters
  const [fileCategoryFilter, setFileCategoryFilter] = useState<PersonalFileCategory | 'all'>('all');
  const [fileSortBy, setFileSortBy] = useState<PersonalFileSortBy>('size_desc');
  const [fileSearchQuery, setFileSearchQuery] = useState('');

  const ownerAccessGranted = isAppOwner(profile);
  const maxAllowedAccounts = getMaxAllowedAccounts(accounts, Boolean(profile.isPremium));
  const currentVersion = resolveEffectiveInstalledVersion(profile.installedAppVersion);
  const hasNewUpdate = currentVersion !== LATEST_APP_VERSION;
  const [ownerZipDownloading, setOwnerZipDownloading] = useState(false);
  const [ownerZipNotice, setOwnerZipNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!ownerAccessGranted && activeFolder === 'updates') {
      setActiveFolder('wallet');
    }
  }, [ownerAccessGranted, activeFolder]);

  const handleOwnerDownloadSourceZip = async () => {
    if (!ownerAccessGranted || ownerZipDownloading) return;
    setOwnerZipDownloading(true);
    setOwnerZipNotice(null);
    try {
      const res = await fetch('/download/rubichat-source.zip', {
        method: 'GET',
        headers: {
          'x-rubichat-owner': profile.username || '@Reza',
          'x-rubichat-owner-phone': profile.phone || '',
        },
        cache: 'no-store',
      });
      if (!res.ok) {
        let errMsg = 'امکان دانلود فایل زیپ سورس وجود ندارد.';
        try {
          const payload = (await res.json()) as { error?: string };
          if (payload?.error) errMsg = payload.error;
        } catch {
          // Ignore non-JSON error body
        }
        throw new Error(errMsg);
      }
      const rawBlob = await res.blob();
      if (!rawBlob || rawBlob.size === 0) {
        throw new Error('فایل زیپ دریافت‌شده خالی است.');
      }
      const zipBlob = new Blob([rawBlob], { type: 'application/zip' });
      const objectUrl = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'rubichat-source.zip';
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
      setOwnerZipNotice({
        ok: true,
        text: `فایل زیپ کامل سورس و پوشه‌ها (rubichat-source.zip · ${(zipBlob.size / (1024 * 1024)).toFixed(2)} MB) با موفقیت آماده و دانلود شد.`,
      });
    } catch (err) {
      setOwnerZipNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'خطا در دانلود فایل زیپ سورس.',
      });
    } finally {
      setOwnerZipDownloading(false);
    }
  };

  const refreshServerHealth = async () => {
    setServerHealth((prev) => ({ ...prev, loading: true }));
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const latency = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started)
      );
      if (!res.ok) throw new Error('health_failed');
      const data = (await res.json()) as {
        ok?: boolean;
        realtimeWs?: boolean;
        databasePersisted?: boolean;
        connectedClients?: number;
        onlineUsersCount?: number;
        storedUsersCount?: number;
        storedPostsCount?: number;
        serverTime?: string;
      };
      setServerHealth({
        loading: false,
        ok: Boolean(data.ok),
        latencyMs: latency,
        realtimeWs: Boolean(data.realtimeWs),
        databasePersisted: Boolean(data.databasePersisted),
        connectedClients: Number(data.connectedClients ?? 0),
        onlineUsersCount: Number(data.onlineUsersCount ?? 0),
        storedUsersCount: Number(data.storedUsersCount ?? 0),
        storedPostsCount: Number(data.storedPostsCount ?? 0),
        serverTime: data.serverTime,
      });
    } catch {
      setServerHealth((prev) => ({
        ...prev,
        loading: false,
        ok: false,
        latencyMs: null,
      }));
    }
  };

  useEffect(() => {
    void refreshServerHealth();
  }, []);

  useEffect(() => {
    if (!ownerAccessGranted && activeFolder === 'moderation') {
      setActiveFolder('wallet');
    }
    if (activeFolder !== 'appearance') {
      setAppearanceSubFolder('overview');
    }
    if (activeFolder !== 'privacy') {
      setPrivacySubFolder('overview');
    }
  }, [ownerAccessGranted, activeFolder]);

  useEffect(() => {
    let mounted = true;
    void isPlatformBiometricAvailable().then((avail) => {
      if (mounted) setBiometricSupported(avail);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) ?? accounts[0],
    [accounts, activeAccountId]
  );

  const categoryNotifPrefs = useMemo(
    () => resolveCategoryNotificationPrefs(profile),
    [profile]
  );

  const backupCodes = useMemo(() => {
    if (profile.twoFactorBackupCodes && profile.twoFactorBackupCodes.length > 0) {
      return profile.twoFactorBackupCodes;
    }
    return activeAccount?.twoFactorBackupCodes ?? [];
  }, [profile.twoFactorBackupCodes, activeAccount?.twoFactorBackupCodes]);

  const ownerMatchedUsers = useMemo(
    () =>
      searchUsersForOwnerBlueKey(
        accounts,
        directoryUsers,
        terminatedAccounts,
        ownerSearchQuery
      ),
    [accounts, directoryUsers, terminatedAccounts, ownerSearchQuery]
  );

  const handleInstallSystemUpdate = () => {
    if (!hasNewUpdate || updateProgress !== null) return;
    setUpdateStatusMsg(null);
    setUpdateProgress(12);
    const steps = [34, 58, 82, 100];
    steps.forEach((pct, i) => {
      window.setTimeout(() => {
        setUpdateProgress(pct);
        if (pct === 100) {
          onUpdateProfile({
            ...profile,
            installedAppVersion: LATEST_APP_VERSION,
          });
          setUpdateProgress(null);
          setUpdateStatusMsg(
            `به‌روزرسانی به نسخه ${LATEST_APP_VERSION} Ultra 8K با موفقیت نصب و فعال شد.`
          );
        }
      }, (i + 1) * 320);
    });
  };

  const parsedWallpaper = useMemo(
    () => parseChatWallpaper(profile.chatWallpaper),
    [profile.chatWallpaper]
  );

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void compressImageFileToWebP(file)
      .then((compressed) => {
        onUpdateProfile({
          ...profile,
          chatWallpaper: makeImageWallpaper(compressed.dataUrl),
        });
        setWallpaperNotice('تصویر پس‌زمینه دلخواه با کیفیت WebP روی گفتگوها اعمال شد.');
        window.setTimeout(() => setWallpaperNotice(null), 3500);
      })
      .catch(() => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            onUpdateProfile({
              ...profile,
              chatWallpaper: makeImageWallpaper(reader.result),
            });
            setWallpaperNotice('تصویر پس‌زمینه دلخواه با موفقیت روی گفتگوها اعمال شد.');
            window.setTimeout(() => setWallpaperNotice(null), 3500);
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleApplyWallpaperUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customWallpaperUrl.trim();
    if (!cleaned) return;
    onUpdateProfile({
      ...profile,
      chatWallpaper: makeImageWallpaper(cleaned),
    });
    setCustomWallpaperUrl('');
    setWallpaperNotice('لینک تصویر پس‌زمینه اعمال شد.');
    window.setTimeout(() => setWallpaperNotice(null), 3500);
  };

  useEffect(() => {
    void isPlatformBiometricAvailable().then(setBiometricSupported);
  }, []);

  useEffect(() => {
    const resolvedVis = resolveBirthDateVisibility(
      profile.showBirthDate,
      profile.birthDateVisibility
    );
    setName(profile.name);
    setUsername(profile.username);
    setPhone(profile.phone);
    setBio(profile.bio);
    setBirthDateLabel(profile.birthDateLabel ?? '');
    setBirthDateVisibility(resolvedVis);
    setShowBirthDate(resolvedVis !== 'nobody');
    setProfileSaveError(null);
    setTwoFactorPin(profile.twoFactorPin);
    setAppLockPin(profile.appLockPin ?? '1234');
    setAppLockPatternDraft(
      profile.appLockPattern && profile.appLockPattern.length >= 4
        ? profile.appLockPattern
        : [0, 1, 2, 5, 8]
    );
    setOwnerLockPinDraft(profile.ownerLockPin ?? '2026');
    if (!profile.ownerLockEnabled) {
      setOwnerLockUnlocked(true);
    }
  }, [profile]);

  const avatarGallery = useMemo(
    () => normalizeAvatarGallery(profile.avatarGallery, profile.avatarUrl),
    [profile.avatarGallery, profile.avatarUrl]
  );

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;
    void Promise.all(
      files.map((file) =>
        compressImageFileToWebP(file)
          .then((res) => res.dataUrl)
          .catch(
            () =>
              new Promise<string | null>((resolve) => {
                const reader = new FileReader();
                reader.onload = () =>
                  resolve(typeof reader.result === 'string' ? reader.result : null);
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(file);
              })
          )
      )
    ).then((urls) => {
      const validUrls = urls.filter((u): u is string => Boolean(u));
      if (validUrls.length === 0) return;
      const merged = addProfilePhotos(profile.avatarGallery, profile.avatarUrl, validUrls);
      onUpdateProfile({
        ...profile,
        avatarUrl: merged.avatarUrl,
        avatarGallery: merged.avatarGallery,
      });
    });
  };

  const handleSelectProfilePhoto = (url: string) => {
    const next = selectProfilePhoto(avatarGallery, url);
    onUpdateProfile({
      ...profile,
      avatarUrl: next.avatarUrl,
      avatarGallery: next.avatarGallery,
    });
  };

  const handleRemoveProfilePhoto = (targetUrl?: string) => {
    const next = removeProfilePhoto(avatarGallery, profile.avatarUrl, targetUrl);
    onUpdateProfile({
      ...profile,
      avatarUrl: next.avatarUrl,
      avatarGallery: next.avatarGallery,
    });
  };

  const filteredPersonalFiles = useMemo(
    () =>
      filterAndSortPersonalFiles(personalFiles, {
        category: fileCategoryFilter,
        sortBy: fileSortBy,
        query: fileSearchQuery,
      }),
    [personalFiles, fileCategoryFilter, fileSortBy, fileSearchQuery]
  );

  const personalFilesTotalMb = useMemo(
    () => Math.round(personalFiles.reduce((sum, f) => sum + f.sizeMb, 0) * 10) / 10,
    [personalFiles]
  );

  const pendingReportsCount = reports.filter((r) => r.status === 'pending').length;

  const storageSummary = useMemo(
    () => calculateStorageSummary(cacheBuckets),
    [cacheBuckets]
  );

  const imageBuckets = useMemo(
    () => cacheBuckets.filter((b) => b.category === 'images'),
    [cacheBuckets]
  );
  const videoBuckets = useMemo(
    () => cacheBuckets.filter((b) => b.category === 'videos'),
    [cacheBuckets]
  );
  const otherBuckets = useMemo(
    () => cacheBuckets.filter((b) => b.category === 'audio_docs'),
    [cacheBuckets]
  );

  const oldMediaBuckets = useMemo(
    () => findOldMediaCaches(cacheBuckets, AUTO_CLEANUP_MIN_AGE_DAYS),
    [cacheBuckets]
  );

  const oldMediaStats = useMemo(() => {
    const totalMb =
      Math.round(oldMediaBuckets.reduce((sum, b) => sum + b.sizeMb, 0) * 10) / 10;
    const totalFiles = oldMediaBuckets.reduce((sum, b) => sum + b.filesCount, 0);
    return { totalMb, totalFiles };
  }, [oldMediaBuckets]);

  const showFreedFeedback = (label: string, res: { freedMb: number; freedFiles: number }) => {
    if (res.freedMb <= 0) {
      setStorageNotice(`در بخش ${label} فایل کشی برای حذف وجود ندارد.`);
    } else {
      setStorageNotice(
        `${formatStorageSizeFa(res.freedMb)} (${toPersianDigits(res.freedFiles)} فایل) از ${label} با موفقیت حذف و آزاد شد.`
      );
    }
    window.setTimeout(() => setStorageNotice(null), 5000);
  };

  const handleSaveProfile = (e: React.FormEvent): boolean => {
    e.preventDefault();
    if (!name.trim()) return false;
    const rawUser = username.trim() || profile.username;
    const usernameCheck = validateProfileUsername(rawUser, {
      currentAccountId: activeAccountId,
      currentOwnUsername: profile.username,
      accounts,
      directoryUsers,
    });
    if (!usernameCheck.ok) {
      setProfileSaveError(usernameCheck.error ?? 'نام کاربری نامعتبر یا تکراری است.');
      return false;
    }
    setProfileSaveError(null);
    const normalizedUser = usernameCheck.normalized;
    const nextVisibility = resolveBirthDateVisibility(showBirthDate, birthDateVisibility);
    const nextShowBirthDate = nextVisibility !== 'nobody';
    const formattedBirth = birthDateLabel.trim()
      ? formatBirthDateDisplay(birthDateLabel.trim())?.label ?? birthDateLabel.trim()
      : undefined;
    if (formattedBirth) {
      setBirthDateLabel(formattedBirth);
    }
    onUpdateProfile({
      ...profile,
      name: name.trim(),
      username: normalizedUser,
      phone: profile.phone,
      bio: bio.trim(),
      birthDateLabel: formattedBirth,
      showBirthDate: nextShowBirthDate,
      birthDateVisibility: nextVisibility,
      twoFactorPin: twoFactorPin.trim() || profile.twoFactorPin,
      appLockPin: appLockPin.trim() || profile.appLockPin || '1234',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
    return true;
  };

  const parsedDraftBirth = useMemo(
    () => parseBirthDateString(birthDateLabel) ?? { year: 1376, month: 9, day: 1 },
    [birthDateLabel]
  );

  const birthDateDisplayInfo = useMemo(
    () => formatBirthDateDisplay(birthDateLabel),
    [birthDateLabel]
  );

  const handleSelectJalaliBirthParts = (parts: { year?: number; month?: number; day?: number }) => {
    const nextYear = parts.year ?? parsedDraftBirth.year;
    const nextMonth = parts.month ?? parsedDraftBirth.month;
    const nextDay = parts.day ?? parsedDraftBirth.day;
    const nextLabel = formatJalaliBirthDateWithAge(nextYear, nextMonth, nextDay);
    setBirthDateLabel(nextLabel);
  };

  const BIRTH_VISIBILITY_OPTIONS: { id: BirthDateVisibility; label: string }[] = [
    { id: 'everyone', label: 'برای همه' },
    { id: 'contacts', label: 'فقط مخاطبین' },
    { id: 'nobody', label: 'هیچ‌کس' },
  ];

  const handleChangeBirthDateVisibility = (
    nextVisibility: BirthDateVisibility,
    commitImmediately: boolean
  ) => {
    const nextShow = nextVisibility !== 'nobody';
    setBirthDateVisibility(nextVisibility);
    setShowBirthDate(nextShow);
    if (commitImmediately) {
      onUpdateProfile({
        ...profile,
        showBirthDate: nextShow,
        birthDateVisibility: nextVisibility,
      });
    }
  };

  const toggleChatFolderVisibility = (folderId: ChatFolder) => {
    if (folderId === 'all') return;
    const exists = profile.enabledFolders.includes(folderId);
    const next = exists
      ? profile.enabledFolders.filter((f) => f !== folderId)
      : [...profile.enabledFolders, folderId];
    onUpdateProfile({ ...profile, enabledFolders: next });
  };

  const securityAudit = useMemo(() => calculateSecurityAudit(profile), [profile]);

  const handleTerminateSession = (sessionId: string) => {
    const nextSessions = (profile.activeSessions ?? []).filter((s) => s.id !== sessionId);
    onUpdateProfile({
      ...profile,
      activeSessions: nextSessions,
      securityLog: appendSecurityEvent(profile.securityLog, {
        title: 'خاتمه نشست دستگاه',
        detail: 'یک نشست فعال دیگر با موفقیت از حساب خارج شد.',
        severity: 'warning',
      }),
    });
    setSecurityNotice('نشست دستگاه انتخاب‌شده با موفقیت خاتمه یافت.');
    window.setTimeout(() => setSecurityNotice(null), 3500);
  };

  const handleTerminateOtherSessions = () => {
    const currentOnly = (profile.activeSessions ?? []).filter((s) => s.isCurrent);
    onUpdateProfile({
      ...profile,
      activeSessions: currentOnly,
      securityLog: appendSecurityEvent(profile.securityLog, {
        title: 'خاتمه همه نشست‌های دیگر',
        detail: 'دسترسی تمام دستگاه‌های غیرفعلی فوراً لغو شد.',
        severity: 'success',
      }),
    });
    setSecurityNotice('تمام نشست‌های دیگر به جز دستگاه فعلی با موفقیت بسته شدند.');
    window.setTimeout(() => setSecurityNotice(null), 4000);
  };

  const activeTemplateTitle = 'قالب مدرن یکپارچه';

  const folderTabs: {
    id: SettingsFolder;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    iconTone: string;
    badge?: number;
  }[] = [
    {
      id: 'wallet',
      label: 'کیف پول هوشمند روبی‌پی',
      subtitle: 'بزودی... · فعلاً غیرفعال',
      icon: Wallet,
      iconTone: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    },
    {
      id: 'premium',
      label: 'اشتراک پرمیوم روبی‌چت',
      subtitle: 'بزودی... · فقط تیک آبی و تیک سبز',
      icon: Sparkles,
      iconTone: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
    },
    {
      id: 'files',
      label: 'مدیریت فایل‌های شخصی',
      subtitle: `${toPersianDigits(personalFiles.length)} فایل · ${formatStorageSizeFa(personalFilesTotalMb)}`,
      icon: FileText,
      iconTone: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400',
    },
    {
      id: 'appearance',
      label: 'ظاهر، فونت و پس‌زمینه',
      subtitle: activeTemplateTitle,
      icon: Layers,
      iconTone: 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400',
    },
    {
      id: 'privacy',
      label: 'حریم خصوصی و امنیت',
      subtitle: profile.twoFactorEnabled ? 'تایید دو مرحله‌ای فعال' : 'تنظیمات امنیتی حساب',
      icon: ShieldCheck,
      iconTone: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'qr',
      label: 'کد QR و اسکنر',
      subtitle: 'اشتراک پروفایل و عضویت سریع',
      icon: QrCode,
      iconTone: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400',
    },
    {
      id: 'language',
      label: 'انتخاب زبان',
      subtitle: LANGUAGE_OPTIONS.find((l) => l.id === profile.language)?.label ?? 'فارسی',
      icon: Globe,
      iconTone: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
    },
    {
      id: 'folders',
      label: 'پوشه‌های گفتگو',
      subtitle: `${toPersianDigits(profile.enabledFolders.length)} پوشه فعال`,
      icon: FolderKanban,
      iconTone: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400',
    },
    {
      id: 'storage',
      label: 'مدیریت حافظه و کش',
      subtitle: formatStorageSizeFa(storageSummary.totalUsedMb),
      icon: HardDrive,
      iconTone: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    },
    ...(ownerAccessGranted
      ? [
          {
            id: 'updates' as SettingsFolder,
            label: 'نصب برنامه، APK و سرور آنلاین',
            subtitle: `${serverHealth.ok ? 'سرور آنلاین' : 'بررسی سرور'} · نسخه ${toPersianDigits(currentVersion)}`,
            icon: Server,
            iconTone: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400',
            badge: hasNewUpdate ? 1 : 0,
          },
        ]
      : []),
    {
      id: 'notifications',
      label: 'اعلان‌ها و داده‌ها',
      subtitle: profile.notificationsEnabled ? 'اعلان‌ها فعال' : 'اعلان‌ها خاموش',
      icon: Bell,
      iconTone: 'bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400',
    },
    {
      id: 'sound_vibration',
      label: 'صدا و لرزش اعلان‌ها',
      subtitle: 'تنظیم مجزا برای خصوصی، گروه و کانال',
      icon: Volume2,
      iconTone: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400',
    },
    {
      id: 'rules',
      label: 'قوانین و مقررات مهم',
      subtitle: profile.rulesAcceptedAt ? 'مطالعه و تایید شده' : 'ضوابط حریم خصوصی، ضد فیشینگ و مدیریت',
      icon: ScrollText,
      iconTone: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    },
    ...(ownerAccessGranted
      ? [
          {
            id: 'moderation' as SettingsFolder,
            label: 'پنل مالکیت، نظارت و گزارش‌ها',
            subtitle: `${toPersianDigits(pendingReportsCount)} گزارش · کنترل کلید مالک`,
            icon: ShieldAlert,
            iconTone: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400',
            badge: pendingReportsCount,
          },
        ]
      : []),
  ];

  const activeFolderMeta = folderTabs.find((t) => t.id === activeFolder) ?? folderTabs[0];

  const visibleFolderTabs = useMemo(() => {
    const q = settingsSearchQuery.trim().toLowerCase();
    if (!q) return folderTabs;
    return folderTabs.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q)
    );
  }, [folderTabs, settingsSearchQuery]);

  const renderFolderPanel = () => (
    <>
      {activeFolder === 'wallet' && (
        <div data-testid="settings-wallet-panel" className="space-y-4">
          <ProWalletPanel
            balance={walletBalance}
            transactions={walletTransactions}
            ownerName={profile.name}
            ownerPhone={profile.phone}
            isPremium={profile.isPremium}
            directoryUsers={directoryUsers}
            onWalletOp={onWalletOp}
          />
        </div>
      )}

      {activeFolder === 'premium' && (
        <div data-testid="settings-premium-panel" className="space-y-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
            <div
              data-testid="settings-premium-coming-soon-banner"
              className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h3 className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                    اشتراک پرمیوم روبی‌چت به‌زودی فعال می‌شود
                  </h3>
                </div>
                <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                  خرید اشتراک، تغییر نشان پروفایل و شکلک‌های ویژه چت موقتاً غیرفعال است و پس از تکمیل نهایی باز می‌شود.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-extrabold shrink-0">
                بزودی...
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  نشان تک‌شکلک پروفایل (فقط تیک آبی یا تیک سبز)
                </h4>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  تک‌نشان روی پروفایل
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PREMIUM_BADGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled
                    data-testid={`settings-premium-badge-${opt.id}`}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2 opacity-65 cursor-not-allowed text-right"
                  >
                    <div className="flex items-center gap-2.5">
                      <PremiumBadge icon={opt.id} size="md" />
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          نمایش به‌عنوان تنها نشان پروفایل
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                      بزودی...
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                شکلک‌ها و استیکرهای پرمیوم داخل گفتگو فقط برای کاربران دارای اشتراک پرمیوم فعال می‌شوند.
              </p>
              <button
                type="button"
                disabled
                data-testid="settings-premium-activate-disabled"
                className="min-h-[38px] px-4 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-xs font-extrabold cursor-not-allowed shrink-0"
              >
                بزودی...
              </button>
            </div>
          </section>
        </div>
      )}

      {activeFolder === 'files' && (
        <div data-testid="settings-personal-files-panel" className="space-y-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                    مدیریت فایل‌های شخصی دانلودشده
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {toPersianDigits(personalFiles.length)} فایل ذخیره شده · مجموع{' '}
                    {formatStorageSizeFa(personalFilesTotalMb)}
                  </p>
                </div>
              </div>

              {filteredPersonalFiles.length > 0 && (
                <button
                  type="button"
                  data-testid="clear-files-category-btn"
                  onClick={() => onClearPersonalFilesCategory(fileCategoryFilter)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>پاکسازی دسته فعلی</span>
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                <input
                  type="search"
                  data-testid="personal-files-search-input"
                  value={fileSearchQuery}
                  onChange={(e) => setFileSearchQuery(e.target.value)}
                  placeholder="جستجوی نام فایل، پسوند یا نام گفتگو..."
                  className="w-full min-h-[42px] pr-9 pl-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-slate-400" />
                <select
                  data-testid="personal-files-sort-select"
                  value={fileSortBy}
                  onChange={(e) => setFileSortBy(e.target.value as PersonalFileSortBy)}
                  aria-label="مرتب‌سازی فایل‌ها"
                  className="min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="size_desc">بیشترین حجم</option>
                  <option value="size_asc">کمترین حجم</option>
                  <option value="date_desc">جدیدترین تاریخ</option>
                  <option value="date_asc">قدیمی‌ترین تاریخ</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  { id: 'all', label: 'همه فایل‌ها' },
                  { id: 'video', label: 'ویدیوها' },
                  { id: 'document', label: 'مستندات' },
                  { id: 'image', label: 'تصاویر' },
                  { id: 'audio', label: 'صوت و پادکست' },
                ] as const
              ).map((cat) => {
                const active = fileCategoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`personal-files-cat-${cat.id}`}
                    onClick={() => setFileCategoryFilter(cat.id)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {filteredPersonalFiles.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  فایلی در این دسته یا جستجو یافت نشد.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/70 dark:border-slate-800 rounded-2xl overflow-hidden">
                {filteredPersonalFiles.map((file) => (
                  <div
                    key={file.id}
                    data-testid={`personal-file-row-${file.id}`}
                    className="p-3.5 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          file.category === 'video'
                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                            : file.category === 'document'
                              ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400'
                              : file.category === 'audio'
                                ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {file.category === 'video' ? (
                          <Video className="w-4 h-4" />
                        ) : file.category === 'document' ? (
                          <FileText className="w-4 h-4" />
                        ) : file.category === 'audio' ? (
                          <Music className="w-4 h-4" />
                        ) : (
                          <ImageIcon className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {file.name}
                          </p>
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 uppercase shrink-0">
                            {file.extension}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                          {formatStorageSizeFa(file.sizeMb)} · {file.dateLabel} · از {file.sourceChatTitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`delete-file-${file.id}`}
                      onClick={() => onDeletePersonalFile(file.id)}
                      aria-label={`حذف فایل ${file.name}`}
                      className="min-h-[36px] min-w-[36px] px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">حذف</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeFolder === 'appearance' && (
        <div data-testid="settings-appearance-panel" className="space-y-4">
          {appearanceSubFolder !== 'overview' && (
            <button
              type="button"
              data-testid="appearance-subfolder-back-btn"
              onClick={() => setAppearanceSubFolder('overview')}
              className="min-h-[40px] px-4 rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به پوشه تنظیمات ظاهری و قالب‌ها</span>
            </button>
          )}

          {appearanceSubFolder === 'overview' && (
            <div className="space-y-4">
              {onToggleDark && (
                <div className="p-4 rounded-2xl bg-gradient-to-l from-sky-50/90 via-white to-indigo-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/50 border border-sky-200/70 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      حالت روز و شب برنامه
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      تغییر فوری روشنایی رابط کاربری بین روز درخشان و شب آرام
                    </p>
                  </div>
                  <DayNightSwitch
                    isDark={isDark}
                    onToggle={onToggleDark}
                    size="sm"
                    testId="settings-appearance-day-night-toggle"
                  />
                </div>
              )}

              <div
                data-testid="appearance-subfolders-grid"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {[
                  {
                    id: 'theme' as const,
                    title: 'رنگ تاکیدی و حباب گفتگو',
                    desc: 'پالت رنگ اصلی و پیش‌نمایش زنده حباب‌های چت',
                    icon: Palette,
                    tone: 'bg-slate-950 dark:bg-white text-white dark:text-slate-950',
                  },
                  {
                    id: 'chat_templates' as const,
                    title: 'چیدمان و حس‌وحال گفتگو',
                    desc: `سبک فعلی: ${getChatThreadTemplate(profile.chatThreadTemplate).title}`,
                    icon: Sparkles,
                    tone: 'bg-slate-950 dark:bg-white text-white dark:text-slate-950',
                  },
                  {
                    id: 'fonts_8k' as const,
                    title: 'فونت‌های فارسی، سایز متن و 8K+',
                    desc: `فونت فعال: ${getUiFontOption(profile.uiFont).label} · موتور نورپردازی زنده`,
                    icon: Type,
                    tone: 'bg-slate-950 dark:bg-white text-white dark:text-slate-950',
                  },
                  {
                    id: 'wallpaper' as const,
                    title: 'پس‌زمینه صفحه گفتگو',
                    desc: `حالت فعلی: ${parsedWallpaper.label} · گالری و آپلود تصویر سفارشی`,
                    icon: ImageIcon,
                    tone: 'bg-slate-950 dark:bg-white text-white dark:text-slate-950',
                  },
                ].map((folder) => {
                  const IconComp = folder.icon;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      data-testid={`appearance-folder-card-${folder.id}`}
                      onClick={() => setAppearanceSubFolder(folder.id)}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-900 dark:hover:border-white text-right flex items-center justify-between gap-3 transition-all cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${folder.tone}`}>
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                            {folder.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {folder.desc}
                          </p>
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {appearanceSubFolder === 'theme' && (
            <div data-testid="appearance-subfolder-theme" className="space-y-4">
              {/* Accent Color */}
              <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  رنگ تاکیدی رابط کاربری
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_OPTIONS.map((opt) => {
                    const selected = profile.accentTheme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateProfile({ ...profile, accentTheme: opt.id })}
                        aria-pressed={selected}
                        className={`min-h-[40px] px-3 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'border-slate-950 dark:border-white bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full shrink-0 ${opt.swatchClass} flex items-center justify-center`}>
                          {selected && <Check className="w-2.5 h-2.5 text-white" />}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Video 1: Rubika Live Chat Bubble Preview, Corner Radius, 2/3-Line Mode & Swipe Gesture */}
              <RubikaAppearancePreviewPanel
                profile={profile}
                onChangePatch={(patch) => onUpdateProfile({ ...profile, ...patch })}
              />
            </div>
          )}

          {appearanceSubFolder === 'chat_templates' && (
            <section
              data-testid="settings-thread-template-studio"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-slate-900 dark:text-white" />
                    <span>قالب اختصاصی صفحه گفتگو (Chat Thread)</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    ساختار هدر گفتگو، پس‌زمینه پویا، شعاع حباب‌ها و کادر تایپ پیام را شخصی‌سازی کنید
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-200">
                  قالب فعال: {getChatThreadTemplate(profile.chatThreadTemplate).title}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {CHAT_THREAD_TEMPLATES.map((tpl) => {
                  const selected = (profile.chatThreadTemplate ?? 'aurora_glass') === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      data-testid={`thread-template-option-${tpl.id}`}
                      onClick={() => onUpdateProfile({ ...profile, chatThreadTemplate: tpl.id })}
                      aria-pressed={selected}
                      className={`p-3 rounded-2xl border text-right space-y-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-slate-950 dark:border-white bg-slate-100 dark:bg-slate-800/80 ring-2 ring-slate-900/20 dark:ring-white/25'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <div className={`h-10 rounded-xl bg-gradient-to-l ${tpl.previewGradientClass} px-3 flex items-center justify-between text-white text-xs font-extrabold`}>
                        <span>{tpl.title}</span>
                        {selected && <Check className="w-4 h-4" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {tpl.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {appearanceSubFolder === 'fonts_8k' && (
            <section
              data-testid="appearance-subfolder-fonts-8k"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Type className="w-4 h-4 text-slate-900 dark:text-white" />
                      <span>انتخاب فونت فارسی رابط کاربری</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      تغییر فوری فونت متون، منوها و کارت‌ها در کل برنامه
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-200">
                    فونت فعال: {getUiFontOption(profile.uiFont).label}
                  </span>
                </div>

                <div
                  data-testid="settings-font-selector"
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                >
                  {UI_FONT_OPTIONS.map((font) => {
                    const activeFont = (profile.uiFont ?? 'vazirmatn') === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        data-testid={`font-btn-${font.id}`}
                        aria-pressed={activeFont}
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            uiFont: font.id as UiFontId,
                          })
                        }
                        className={`p-3 rounded-2xl border text-right space-y-1.5 transition-all cursor-pointer ${
                          activeFont
                            ? 'border-slate-950 dark:border-white bg-slate-100 dark:bg-slate-800/80 ring-2 ring-slate-900/20 dark:ring-white/25'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                            {font.label}
                          </span>
                          {activeFont && (
                            <span className="w-4 h-4 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                        <p
                          style={{ fontFamily: font.fontFamily }}
                          className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed truncate"
                        >
                          {font.sample}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {font.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  اندازه فونت پیام‌ها
                </p>
                <div className="grid grid-cols-3 gap-2 max-w-md bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
                  {(
                    [
                      { id: 'small', label: 'کوچک' },
                      { id: 'medium', label: 'متوسط' },
                      { id: 'large', label: 'بزرگ' },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => onUpdateProfile({ ...profile, fontSize: sz.id })}
                      className={`min-h-[38px] rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        profile.fontSize === sz.id
                          ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      درخشش زنده 8K+ و نورپردازی متحرک رابط کاربری
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      اجرای درخشش‌های زنده واقعی در پس‌زمینه گفتگو، بنر کانال‌ها و نشان‌های پرمیوم
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    data-testid="settings-live-shimmer-toggle"
                    aria-checked={profile.liveShimmer8kEnabled ?? true}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        liveShimmer8kEnabled: !(profile.liveShimmer8kEnabled ?? true),
                      })
                    }
                    className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer shrink-0 ${
                      (profile.liveShimmer8kEnabled ?? true)
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {(profile.liveShimmer8kEnabled ?? true) ? 'روشن (8K+)' : 'خاموش'}
                  </button>
                </div>

                {(profile.liveShimmer8kEnabled ?? true) && (
                  <div
                    data-testid="live-shimmer-8k-preview"
                    className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-slate-950 via-slate-900 to-slate-800 text-white p-4 flex items-center justify-between gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer-8k"
                    />
                    <div className="relative flex items-center gap-2.5 min-w-0">
                      <Sparkles className="w-5 h-5 text-amber-300 animate-twinkle-8k shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold">موتور درخشش زنده Ultra 8K+ فعال است</p>
                        <p className="text-[11px] text-slate-300 truncate">
                          رندر سخت‌افزاری روان با انیمیشن پیوسته درخشش بلوری
                        </p>
                      </div>
                    </div>
                    <span className="relative text-[11px] font-extrabold text-amber-300 tabular-nums shrink-0">
                      8K · 120Hz
                    </span>
                  </div>
                )}
              </div>
            </section>
          )}

          {appearanceSubFolder === 'wallpaper' && (
            <section
              data-testid="appearance-subfolder-wallpaper"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    پس‌زمینه صفحه گفتگو
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    حالت فعلی:{' '}
                    <span className="font-bold text-slate-900 dark:text-white">
                      {parsedWallpaper.label}
                    </span>
                  </p>
                </div>

                {profile.chatWallpaper !== 'clean' && (
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, chatWallpaper: 'clean' })}
                    className="min-h-[34px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    بازگشت به حالت ساده
                  </button>
                )}
              </div>

              {wallpaperNotice && (
                <p role="status" className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{wallpaperNotice}</span>
                </p>
              )}

              <div
                data-testid="settings-wallpaper-preview"
                data-wallpaper-value={profile.chatWallpaper}
                style={
                  parsedWallpaper.kind === 'color'
                    ? { backgroundColor: parsedWallpaper.colorHex }
                    : parsedWallpaper.kind === 'image'
                      ? {
                          backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.25), rgba(15, 23, 42, 0.25)), url("${parsedWallpaper.imageUrl}")`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : undefined
                }
                className={`rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 transition-all ${
                  parsedWallpaper.kind === 'preset'
                    ? parsedWallpaper.presetId === 'dots'
                      ? 'bg-slate-50 dark:bg-slate-950 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:18px_18px]'
                      : parsedWallpaper.presetId === 'waves'
                        ? 'bg-gradient-to-b from-slate-100 via-slate-50 to-sky-50/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950'
                        : 'bg-slate-50 dark:bg-slate-950'
                    : ''
                }`}
              >
                <div className="flex justify-end">
                  <div className="max-w-[75%] rounded-2xl rounded-bl-sm bg-white/95 dark:bg-slate-800/95 text-slate-900 dark:text-slate-100 px-3 py-2 text-xs shadow-xs border border-slate-200/70 dark:border-slate-700/70">
                    پیش‌نمایش پس‌زمینه انتخابی در صفحه گفتگو
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[75%] rounded-2xl rounded-br-sm bg-slate-950 text-white px-3 py-2 text-xs shadow-xs">
                    عالی به نظر می‌رسد! ✨
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 max-w-md">
                {(
                  [
                    { id: 'clean', label: 'ساده' },
                    { id: 'dots', label: 'نقطه‌ای' },
                    { id: 'waves', label: 'موج رنگ' },
                  ] as { id: ChatWallpaper; label: string }[]
                ).map((wp) => (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, chatWallpaper: wp.id })}
                    aria-pressed={profile.chatWallpaper === wp.id}
                    className={`min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer ${
                      profile.chatWallpaper === wp.id
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {wp.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">رنگ‌های ثابت پس‌زمینه</p>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                    <span>رنگ دلخواه:</span>
                    <input
                      type="color"
                      aria-label="انتخاب رنگ دلخواه پس‌زمینه"
                      value={parsedWallpaper.kind === 'color' && parsedWallpaper.colorHex ? parsedWallpaper.colorHex : '#0f172a'}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          chatWallpaper: makeSolidColorWallpaper(e.target.value),
                        })
                      }
                      className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {SOLID_WALLPAPER_COLORS.map((swatch) => {
                    const active = profile.chatWallpaper === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => onUpdateProfile({ ...profile, chatWallpaper: swatch.id })}
                        aria-label={`رنگ پس‌زمینه ${swatch.label}`}
                        aria-pressed={active}
                        title={swatch.label}
                        className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'border-slate-950 dark:border-white bg-slate-100 dark:bg-slate-800 ring-2 ring-slate-900/25'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: swatch.hex }}
                          className="w-7 h-7 rounded-lg border border-black/15 dark:border-white/15 flex items-center justify-center shadow-xs"
                        >
                          {active && <Check className="w-3.5 h-3.5 text-slate-900 dark:text-white" />}
                        </span>
                        <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 truncate max-w-full">
                          {swatch.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    تصاویر پس‌زمینه و آپلود تصویر سفارشی
                  </p>
                  <button
                    type="button"
                    onClick={() => wallpaperFileRef.current?.click()}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>آپلود تصویر از دستگاه</span>
                  </button>
                  <input
                    ref={wallpaperFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleWallpaperUpload}
                    aria-label="فایل تصویر پس‌زمینه سفارشی"
                    className="hidden"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PRESET_WALLPAPER_IMAGES.map((img) => {
                    const active = profile.chatWallpaper === img.id;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => onUpdateProfile({ ...profile, chatWallpaper: img.id })}
                        aria-label={`تصویر پس‌زمینه ${img.label}`}
                        aria-pressed={active}
                        className={`relative rounded-xl overflow-hidden aspect-16/10 border-2 transition-all cursor-pointer group ${
                          active
                            ? 'border-slate-950 dark:border-white ring-2 ring-slate-900/25'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={img.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 py-1.5 flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-white truncate">{img.label}</span>
                          {active && (
                            <span className="w-4 h-4 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleApplyWallpaperUrl} className="flex items-center gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={customWallpaperUrl}
                    onChange={(e) => setCustomWallpaperUrl(e.target.value)}
                    placeholder="https://rubichat.ir/wallpaper.jpg"
                    aria-label="آدرس تصویر پس‌زمینه سفارشی"
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-left text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={!customWallpaperUrl.trim()}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    اعمال لینک
                  </button>
                </form>
              </div>
            </section>
          )}
        </div>
      )}

      {activeFolder === 'privacy' && (
        <div data-testid="settings-privacy-panel" className="space-y-4">
          {securityNotice && (
            <div
              role="status"
              className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{securityNotice}</span>
            </div>
          )}

          {privacySubFolder !== 'overview' && (
            <button
              type="button"
              data-testid="privacy-subfolder-back-btn"
              onClick={() => setPrivacySubFolder('overview')}
              className="min-h-[40px] px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer shadow-2xs"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به پوشه حریم خصوصی</span>
            </button>
          )}

          {privacySubFolder === 'overview' && (
            <div className="space-y-4">
              {/* Organized Privacy Sub-Folders */}
              <div
                data-testid="privacy-subfolders-grid"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {[
                  {
                    id: 'info' as const,
                    title: 'نمایش اطلاعات و پروفایل',
                    desc: 'ویرایش مشخصات، گالری تصاویر، تاریخ تولد و رمز تایید دو مرحله‌ای',
                    icon: User,
                    tone: 'bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400',
                  },
                  {
                    id: 'lock' as const,
                    title: 'قفل برنامه و اثر انگشت',
                    desc: 'بازگشایی با اثر انگشت گوشی، الگوی نقطه‌ای، رمز عددی و تایید دو مرحله‌ای',
                    icon: Fingerprint,
                    tone: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400',
                  },
                  {
                    id: 'chats' as const,
                    title: 'حریم خصوصی چت و مسدودی‌ها',
                    desc: 'آخرین بازدید، شماره موبایل، صفحه شخصی روبینو، جلوگیری از فوروارد و بلاک لیست',
                    icon: Shield,
                    tone: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400',
                  },
                  {
                    id: 'sessions' as const,
                    title: 'نشست‌ها، ضد فیشینگ و کدهای پشتیبان',
                    desc: 'مدیریت دستگاه‌های متصل، گزارش زنده امنیتی و کلیدهای بازیابی یک‌بارمصرف',
                    icon: KeyRound,
                    tone: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400',
                  },
                  {
                    id: 'delete_account' as const,
                    title: 'حذف دائمی حساب کاربری',
                    desc: 'حذف کامل حساب و تمام داده‌ها با تایید کد یک‌بارمصرف پشتیبانی زنده',
                    icon: UserX,
                    tone: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400',
                  },
                ].map((folder) => {
                  const IconComp = folder.icon;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      data-testid={`privacy-folder-card-${folder.id}`}
                      onClick={() => {
                        setDeletionFeedback(null);
                        setPrivacySubFolder(folder.id);
                      }}
                      className={`p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 text-right flex items-center justify-between gap-3 shadow-xs transition-all cursor-pointer ${
                        folder.id === 'delete_account' ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${folder.tone}`}>
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                            {folder.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {folder.desc}
                          </p>
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>

              {/* 0. Ultra-Advanced Security Health Audit Card */}
              <section
                data-testid="security-audit-card"
                className="rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-900/70 p-4 sm:p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        سپر امنیت فوق‌پیشرفته روبی‌چت
                      </h3>
                      <p className={`text-xs font-bold mt-0.5 ${securityAudit.toneClass}`}>
                        {securityAudit.gradeLabel}
                      </p>
                    </div>
                  </div>

                  <div className="text-left">
                    <span className="text-xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                      {toPersianDigits(securityAudit.score)}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">
                      از ۱۰۰
                    </span>
                  </div>
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, securityAudit.score)}%` }}
                    className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-teal-600 transition-all duration-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {securityAudit.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                        chk.passed
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                          : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/70 dark:border-amber-900/60 text-amber-800 dark:text-amber-200'
                      }`}
                    >
                      <span className="font-semibold truncate">{chk.label}</span>
                      <span className="font-extrabold text-[11px] shrink-0">
                        {chk.passed ? 'فعال ✓' : 'نیاز به فعال‌سازی'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {onLockAppNow && (
                    <button
                      type="button"
                      data-testid="lock-app-now-btn"
                      onClick={onLockAppNow}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>قفل فوری برنامه</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="terminate-other-sessions-btn"
                    disabled={(profile.activeSessions ?? []).filter((s) => !s.isCurrent).length === 0}
                    onClick={handleTerminateOtherSessions}
                    className="min-h-[42px] px-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-extrabold hover:bg-rose-100 disabled:opacity-45 cursor-pointer"
                  >
                    خاتمه همه نشست‌های دیگر
                  </button>
                </div>
              </section>
            </div>
          )}

          {privacySubFolder === 'lock' && (
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  امنیت حساب و قفل برنامه
                </h3>
              </div>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                سطح حفاظت: {profile.twoFactorEnabled && profile.appLockEnabled ? 'حداکثری' : 'استاندارد'}
              </span>
            </div>

            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    تایید دو مرحله‌ای ورود (2FA)
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    درخواست رمز دوم هنگام جابه‌جایی یا ورود مجدد
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.twoFactorEnabled}
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      twoFactorEnabled: !profile.twoFactorEnabled,
                    })
                  }
                  className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                    profile.twoFactorEnabled
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {profile.twoFactorEnabled ? 'فعال' : 'غیرفعال'}
                </button>
              </div>
            </div>

            {/* Always-Visible Dedicated Fingerprint / Biometric Lock Toggle */}
            <div className="p-4 sm:p-5 space-y-2.5 bg-emerald-50/35 dark:bg-emerald-950/15">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Fingerprint className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      قفل و بازگشایی با اثر انگشت گوشی
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {profile.appLockEnabled && profile.appLockMode === 'biometric' && profile.webauthnCredentialId
                        ? 'حسگر اثر انگشت / تشخیص چهره این گوشی فعال است و برنامه را باز می‌کند.'
                        : biometricSupported === false
                          ? 'در مرورگر یا پیش‌نمایش فعلی دسترسی مستقیم به حسگر محدود است؛ در مرورگر گوشی باز کنید.'
                          : 'باز کردن قفل روبی‌چت با اثر انگشت یا تشخیص چهره واقعی گوشی خودتان'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {profile.appLockEnabled && profile.appLockMode === 'biometric' && profile.webauthnCredentialId && onLockAppNow && (
                    <button
                      type="button"
                      onClick={onLockAppNow}
                      className="min-h-[38px] px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                    >
                      امتحان قفل
                    </button>
                  )}
                  <button
                    type="button"
                    role="switch"
                    data-testid="settings-biometric-quick-btn"
                    aria-checked={Boolean(
                      profile.appLockEnabled &&
                        profile.appLockMode === 'biometric' &&
                        profile.webauthnCredentialId
                    )}
                    disabled={biometricBusy}
                    onClick={async () => {
                      if (
                        profile.appLockEnabled &&
                        profile.appLockMode === 'biometric' &&
                        profile.webauthnCredentialId
                      ) {
                        onUpdateProfile({
                          ...profile,
                          appLockEnabled: false,
                        });
                        setBiometricNotice('قفل اثر انگشت موقتاً غیرفعال شد.');
                        return;
                      }
                      setBiometricBusy(true);
                      setBiometricNotice(null);
                      const res = await enrollDeviceBiometric({
                        username: profile.username,
                        displayName: profile.name,
                      });
                      setBiometricBusy(false);
                      if (res.ok && res.credentialId) {
                        setBiometricSupported(true);
                        onUpdateProfile({
                          ...profile,
                          appLockEnabled: true,
                          appLockMode: 'biometric',
                          appLockPin: appLockPin.trim() || profile.appLockPin || '1234',
                          webauthnCredentialId: res.credentialId,
                        });
                        setBiometricNotice('اثر انگشت گوشی با موفقیت ثبت و فعال شد.');
                      } else {
                        setBiometricNotice(
                          res.error ?? 'امکان ثبت اثر انگشت در این پنجره وجود ندارد.'
                        );
                      }
                    }}
                    className={`min-h-[38px] px-4 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60 ${
                      profile.appLockEnabled &&
                      profile.appLockMode === 'biometric' &&
                      profile.webauthnCredentialId
                        ? 'bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200'
                        : 'bg-slate-950 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950'
                    }`}
                  >
                    {biometricBusy
                      ? 'در حال ارتباط با حسگر...'
                      : profile.appLockEnabled &&
                          profile.appLockMode === 'biometric' &&
                          profile.webauthnCredentialId
                        ? 'فعال (غیرفعال‌سازی)'
                        : 'فعال‌سازی اثر انگشت'}
                  </button>
                </div>
              </div>

              {biometricNotice && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {biometricNotice}
                  </p>
                  {typeof window !== 'undefined' && window.self !== window.top && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[32px] px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>باز کردن مستقیم در مرورگر گوشی</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      قفل برنامه (رمز عددی، الگو و بیومتریک)
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      محافظت از کل پیام‌رسان با رمز ۴ تا ۶ رقمی، الگوی ۹ نقطه‌ای یا حسگر بیومتریک
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {profile.appLockEnabled && onLockAppNow && (
                    <button
                      type="button"
                      data-testid="settings-lock-app-now-btn"
                      onClick={onLockAppNow}
                      className="min-h-[38px] px-3 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                    >
                      قفل فوری
                    </button>
                  )}
                  <button
                    type="button"
                    role="switch"
                    data-testid="app-lock-enable-toggle"
                    aria-checked={Boolean(profile.appLockEnabled)}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        appLockEnabled: !profile.appLockEnabled,
                        appLockMode: profile.appLockMode ?? 'pin',
                        appLockPin: appLockPin.trim() || profile.appLockPin || '1234',
                        appLockPattern: appLockPatternDraft,
                      })
                    }
                    className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                      profile.appLockEnabled
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {profile.appLockEnabled ? 'قفل فعال' : 'خاموش'}
                  </button>
                </div>
              </div>

              {profile.appLockEnabled && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'pin', label: 'رمز عددی (PIN)' },
                        { id: 'pattern', label: 'الگوی نقطه‌ای (۳×۳)' },
                        { id: 'biometric', label: 'بیومتریک / اثر انگشت' },
                      ] as const
                    ).map((m) => {
                      const active = (profile.appLockMode ?? 'pin') === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`app-lock-mode-${m.id}`}
                          onClick={() => {
                            setAppLockConfigNotice(null);
                            onUpdateProfile({
                              ...profile,
                              appLockMode: m.id,
                              appLockPin: appLockPin.trim() || profile.appLockPin || '1234',
                              appLockPattern: appLockPatternDraft,
                            });
                          }}
                          className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  {(profile.appLockMode ?? 'pin') === 'pin' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={8}
                        data-testid="app-lock-pin-config-input"
                        value={appLockPin}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAppLockPin(val);
                          setAppLockConfigNotice(null);
                        }}
                        aria-label="رمز قفل برنامه"
                        placeholder="مثلاً 1234"
                        className="w-28 min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-center font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        data-testid="app-lock-pin-save-btn"
                        onClick={() => {
                          const v = validateArchivePin(appLockPin);
                          if (!v.ok) {
                            setAppLockConfigNotice(v.error ?? 'رمز نامعتبر است.');
                            return;
                          }
                          onUpdateProfile({ ...profile, appLockPin: appLockPin.trim() });
                          setAppLockConfigNotice('رمز عددی قفل برنامه ذخیره شد.');
                        }}
                        className="min-h-[38px] px-3.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                      >
                        ذخیره رمز
                      </button>
                    </div>
                  )}

                  {profile.appLockMode === 'pattern' && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        حداقل ۴ نقطه را به ترتیب لمس کنید ({toPersianDigits(appLockPatternDraft.length)} نقطه انتخاب شده):
                      </p>
                      <div className="grid grid-cols-3 gap-2 max-w-[180px]" data-testid="settings-app-lock-pattern-grid">
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((node) => {
                          const orderIdx = appLockPatternDraft.indexOf(node);
                          const selected = orderIdx >= 0;
                          return (
                            <button
                              key={node}
                              type="button"
                              data-testid={`settings-pattern-node-${node}`}
                              onClick={() => {
                                setAppLockConfigNotice(null);
                                setAppLockPatternDraft((prev) =>
                                  prev.includes(node)
                                    ? prev.filter((n) => n !== node)
                                    : [...prev, node]
                                );
                              }}
                              aria-label={`نقطه الگو ${node + 1}`}
                              className={`h-12 rounded-2xl border text-xs font-extrabold cursor-pointer transition-all ${
                                selected
                                  ? 'bg-indigo-600 border-indigo-500 text-white shadow'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'
                              }`}
                            >
                              {selected ? toPersianDigits(orderIdx + 1) : '•'}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAppLockPatternDraft([])}
                          className="min-h-[34px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          پاک کردن الگو
                        </button>
                        <button
                          type="button"
                          data-testid="settings-pattern-save-btn"
                          onClick={() => {
                            const v = validateArchivePattern(appLockPatternDraft);
                            if (!v.ok) {
                              setAppLockConfigNotice(v.error ?? 'الگو نامعتبر است.');
                              return;
                            }
                            onUpdateProfile({
                              ...profile,
                              appLockMode: 'pattern',
                              appLockPattern: appLockPatternDraft,
                            });
                            setAppLockConfigNotice('الگوی نقطه‌ای قفل برنامه با موفقیت ذخیره شد.');
                          }}
                          className="min-h-[34px] px-3.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                        >
                          ذخیره الگو
                        </button>
                      </div>
                    </div>
                  )}

                  {profile.appLockMode === 'biometric' && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                          <Fingerprint className="w-5 h-5 shrink-0" />
                          <span>
                            {profile.webauthnCredentialId
                              ? 'حسگر اثر انگشت / تشخیص چهره این دستگاه ثبت و فعال شده است.'
                              : biometricSupported === false
                                ? 'مرورگر یا دستگاه فعلی از بیومتریک سخت‌افزاری (WebAuthn) پشتیبانی نمی‌کند.'
                                : 'برای فعال‌سازی، اثر انگشت یا چهره خود را روی این دستگاه ثبت کنید.'}
                          </span>
                        </div>
                        <button
                          type="button"
                          data-testid="settings-enroll-biometric-btn"
                          disabled={biometricBusy}
                          onClick={async () => {
                            setBiometricBusy(true);
                            setBiometricNotice(null);
                            const res = await enrollDeviceBiometric({
                              username: profile.username,
                              displayName: profile.name,
                            });
                            setBiometricBusy(false);
                            if (res.ok && res.credentialId) {
                              onUpdateProfile({
                                ...profile,
                                appLockEnabled: true,
                                appLockMode: 'biometric',
                                webauthnCredentialId: res.credentialId,
                              });
                              setBiometricNotice('بیومتریک سخت‌افزاری دستگاه با موفقیت ثبت شد.');
                            } else {
                              setBiometricNotice(
                                res.error ?? 'امکان ثبت اثر انگشت در این مرورگر وجود ندارد.'
                              );
                            }
                          }}
                          className="min-h-[36px] px-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shrink-0"
                        >
                          {biometricBusy
                            ? 'در حال ارتباط با حسگر...'
                            : profile.webauthnCredentialId
                              ? 'ثبت مجدد بیومتریک'
                              : 'ثبت اثر انگشت / چهره'}
                        </button>
                      </div>
                      {biometricNotice && (
                        <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          {biometricNotice}
                        </p>
                      )}
                    </div>
                  )}

                  {appLockConfigNotice && (
                    <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {appLockConfigNotice}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
          )}

          {privacySubFolder === 'sessions' && (
          <div className="space-y-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
            {/* Anti-Phishing & Malicious Link Shield */}
            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    سپر ضد فیشینگ و پالایش لینک‌های مشکوک
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    اسکن آنی پیام‌ها و هشدار فوری هنگام ارسال یا دریافت درگاه جعلی و لینک‌های ناامن
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                data-testid="anti-phishing-toggle"
                aria-checked={profile.antiPhishingEnabled !== false}
                onClick={() => {
                  const nextVal = !(profile.antiPhishingEnabled !== false);
                  onUpdateProfile({
                    ...profile,
                    antiPhishingEnabled: nextVal,
                    securityLog: appendSecurityEvent(profile.securityLog, {
                      title: nextVal ? 'فعال‌سازی سپر ضد فیشینگ' : 'توقف موقت سپر ضد فیشینگ',
                      detail: nextVal
                        ? 'اسکن خودکار لینک‌های مشکوک و درگاه‌های جعلی در چت‌ها فعال شد.'
                        : 'هشدار خودکار لینک‌های مشکوک توسط کاربر خاموش شد.',
                      severity: nextVal ? 'success' : 'warning',
                    }),
                  });
                }}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  profile.antiPhishingEnabled !== false
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {profile.antiPhishingEnabled !== false ? 'محافظت فعال' : 'خاموش'}
              </button>
            </div>

            {/* Active Sessions */}
            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  دستگاه‌ها و نشست‌های فعال ({toPersianDigits((profile.activeSessions ?? []).length)})
                </p>
              </div>
              <div className="space-y-2">
                {(profile.activeSessions ?? []).map((sess) => (
                  <div
                    key={sess.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-teal-600 dark:text-teal-400">
                        {sess.isCurrent ? (
                          <Smartphone className="w-4 h-4" />
                        ) : (
                          <Laptop className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {sess.deviceName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {sess.platform} · {sess.location} · {sess.lastActive}
                        </p>
                      </div>
                    </div>
                    {sess.isCurrent ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                        دستگاه فعلی
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleTerminateSession(sess.id)}
                        className="min-h-[34px] px-3 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                      >
                        خاتمه نشست
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 1.2 Live Security Activity Log */}
          <section
            data-testid="security-activity-log"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs"
          >
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  گزارش زنده رویدادهای امنیتی حساب
                </h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {toPersianDigits((profile.securityLog ?? []).length)} رویداد ثبت‌شده
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(profile.securityLog ?? []).length === 0 ? (
                <p className="p-4 text-xs text-slate-500 text-center">
                  هنوز رویداد امنیتی ثبت نشده است.
                </p>
              ) : (
                (profile.securityLog ?? []).slice(0, 6).map((log) => (
                  <div key={log.id} className="px-4 sm:px-5 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-extrabold ${
                          log.severity === 'warning'
                            ? 'text-amber-700 dark:text-amber-300'
                            : log.severity === 'success'
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {log.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {log.detail}
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 whitespace-nowrap tabular-nums shrink-0">
                      {log.timestamp}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* 1.5. Two-Factor Backup & Recovery Codes */}
          <section
            data-testid="backup-codes-section"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs"
          >
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  کلیدهای پشتیبان بازیابی حساب (Backup Codes)
                </h3>
              </div>
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {toPersianDigits(getRemainingBackupCodesCount(backupCodes))} از{' '}
                {toPersianDigits(backupCodes.length)} کد آماده استفاده
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                در صورت گم شدن دستگاه یا فراموشی رمز تایید دو مرحله‌ای، با هر یک از این کدهای یک‌بارمصرف می‌توانید حساب خود را بازیابی کنید.
              </p>

              {backupCodesNotice && (
                <div
                  role="status"
                  className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{backupCodesNotice}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {backupCodes.map((entry, idx) => (
                  <div
                    key={entry.code}
                    data-testid={`backup-code-item-${idx}`}
                    className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                      entry.used
                        ? 'bg-slate-100/70 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-65'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span
                      dir="ltr"
                      className={`font-mono-num text-xs font-extrabold tracking-wider ${
                        entry.used
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {entry.code}
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        entry.used
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {entry.used ? 'استفاده‌شده' : 'آماده استفاده'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  data-testid="backup-codes-regenerate-btn"
                  onClick={() => {
                    const fresh = generateBackupCodes(8);
                    onUpdateProfile({
                      ...profile,
                      twoFactorBackupCodes: fresh,
                    });
                    setBackupCodesNotice('۸ کلید پشتیبان جدید جایگزین کدهای قبلی شد.');
                    window.setTimeout(() => setBackupCodesNotice(null), 3500);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تولید کدهای جدید</span>
                </button>

                <button
                  type="button"
                  data-testid="backup-codes-copy-btn"
                  onClick={() => {
                    const txt = formatBackupCodesForExport(profile.username, backupCodes);
                    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                      void navigator.clipboard.writeText(txt).catch(() => {});
                    }
                    setBackupCodesNotice('تمامی کلیدهای پشتیبان در حافظه کلیپ‌بورد کپی شد.');
                    window.setTimeout(() => setBackupCodesNotice(null), 3500);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی همه کدها</span>
                </button>

                <button
                  type="button"
                  data-testid="backup-codes-download-btn"
                  onClick={() => {
                    const txt = formatBackupCodesForExport(profile.username, backupCodes);
                    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `rubichat-backup-codes-${profile.username.replace(/^@/, '')}.txt`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    setBackupCodesNotice('فایل متنی کلیدهای پشتیبان با موفقیت دانلود شد.');
                    window.setTimeout(() => setBackupCodesNotice(null), 3500);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود فایل (.txt)</span>
                </button>
              </div>
            </div>
          </section>
          </div>
          )}

          {privacySubFolder === 'chats' && (
          <div className="space-y-4">
          {/* 2. Audience & Contact Privacy */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                حریم خصوصی مخاطبین و نمایش اطلاعات
              </h3>
            </div>

            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">محدوده آخرین بازدید</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">چه کسانی زمان آنلاین بودن شما را ببینند؟</p>
              </div>
              <div className="flex items-center gap-1.5">
                {AUDIENCE_LABELS.map((scope) => (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        lastSeenScope: scope.id,
                        showLastSeen: scope.id !== 'nobody',
                      })
                    }
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                      profile.lastSeenScope === scope.id
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">نمایش شماره موبایل</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">چه کسانی شماره تلفن شما را ببینند؟</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {AUDIENCE_LABELS.map((scope) => (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, phoneVisibility: scope.id })}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                      (profile.phoneVisibility ?? 'contacts') === scope.id
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">دعوت به گروه‌ها و کانال‌ها</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">چه کسانی بتوانند شما را به گروه اضافه کنند؟</p>
              </div>
              <div className="flex items-center gap-1.5">
                {AUDIENCE_LABELS.map((scope) => (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, groupInviteScope: scope.id })}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                      (profile.groupInviteScope ?? 'everyone') === scope.id
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-slate-500" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">صفحه شخصی روبینو</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    پست‌های روبینو فقط برای دنبال‌کنندگان شما قابل مشاهده باشد
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.isPrivateRubino}
                onClick={() =>
                  onUpdateProfile({ ...profile, isPrivateRubino: !profile.isPrivateRubino })
                }
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  profile.isPrivateRubino
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {profile.isPrivateRubino ? 'شخصی' : 'عمومی'}
              </button>
            </div>

            <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <MessageSquareOff className="w-5 h-5 text-slate-500" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">مسدودسازی پیام از افراد ناشناس</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    امکان ارسال پیام جدید به آیدی شما غیرفعال شود
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.disableIncomingMessages}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    disableIncomingMessages: !profile.disableIncomingMessages,
                  })
                }
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  profile.disableIncomingMessages
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {profile.disableIncomingMessages ? 'مسدود' : 'آزاد'}
              </button>
            </div>
          </section>

          {/* 3. Content Protection & Auto-Delete */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 flex items-center gap-2">
              <ShieldOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                حفاظت پیشرفته از محتوا و پیام‌ها
              </h3>
            </div>

            <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  جلوگیری از فوروارد و ذخیره محتوا
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  محدود کردن انتقال یا کپی پیام‌های ارسالی شما توسط دیگران
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(profile.preventForwarding)}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    preventForwarding: !profile.preventForwarding,
                  })
                }
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  profile.preventForwarding
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {profile.preventForwarding ? 'محافظت فعال' : 'آزاد'}
              </button>
            </div>

            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    حذف خودکار پیام‌های حساس
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    تعیین زمان پاک‌سازی خودکار گفتگوهای جدید
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {AUTO_DELETE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, autoDeleteTimer: opt.id })}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                      (profile.autoDeleteTimer ?? 'off') === opt.id
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Video 1: Auto-Destruct Account If Inactive */}
          <AccountAutoDestructPanel
            months={profile.autoDestructAccountMonths ?? 6}
            onChangeMonths={(m) => onUpdateProfile({ ...profile, autoDestructAccountMonths: m })}
          />

          {/* 3.5. Blocked Users Management */}
          <section
            data-testid="settings-blocked-users-section"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-slate-800"
          >
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Ban className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  کاربران مسدودشده ({toPersianDigits(blockedUsernames.length)})
                </h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                مدیریت بلاک لیست
              </span>
            </div>

            {blockedUsernames.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                هیچ کاربری در فهرست مسدودی‌های شما نیست.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {blockedUsernames.map((handle) => (
                  <div
                    key={handle}
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3"
                  >
                    <span dir="ltr" className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {handle}
                    </span>
                    {onUnblockUsername && (
                      <button
                        type="button"
                        onClick={() => onUnblockUsername(handle)}
                        className="min-h-[34px] px-3 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        رفع مسدودی
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
          </div>
          )}

          {privacySubFolder === 'info' && (
          /* 4. Account Profile & Saved Messages */
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar
                  initials={profile.avatarInitials}
                  bgClass={activeAccount?.avatarBg || 'bg-teal-600'}
                  imageUrl={profile.avatarUrl}
                  size="md"
                  isOnline
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{profile.name}</h3>
                  <p className="text-xs text-slate-500">
                    <span dir="ltr" className="inline-block">{profile.username}</span>
                    {' · '}
                    <span dir="ltr" className="inline-block tabular-nums">{profile.phone}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenSavedMessages}
                className="min-h-[40px] px-3 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-4 h-4" />
                <span>ذخیره‌شده‌ها</span>
              </button>
            </div>

            {/* Unlimited Sequential Profile Photos Gallery inside Privacy -> Account Profile */}
            <div
              data-testid="settings-privacy-avatar-gallery"
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  گالری تصاویر پروفایل چت ({toPersianDigits(avatarGallery.length)})
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="settings-add-avatar-btn"
                    onClick={() => avatarFileInputRef.current?.click()}
                    className="min-h-[34px] px-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>افزودن عکس</span>
                  </button>
                  {(profile.avatarUrl || avatarGallery.length > 0) && (
                    <button
                      type="button"
                      data-testid="settings-remove-avatar-btn"
                      onClick={() => handleRemoveProfilePhoto()}
                      className="min-h-[34px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف عکس فعلی</span>
                    </button>
                  )}
                </div>
              </div>

              {avatarGallery.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {avatarGallery.map((url, idx) => {
                    const isActive = url === profile.avatarUrl;
                    return (
                      <div key={`${url.slice(0, 24)}-${idx}`} className="relative">
                        <button
                          type="button"
                          onClick={() => handleSelectProfilePhoto(url)}
                          aria-label={`انتخاب عکس پروفایل ${toPersianDigits(idx + 1)}`}
                          className={`w-11 h-11 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                            isActive
                              ? 'border-teal-500 ring-2 ring-teal-400/40 scale-105'
                              : 'border-slate-300 dark:border-slate-700 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img src={url} alt="" className="w-full h-full object-cover" />
                        </button>
                        <button
                          type="button"
                          data-testid={`settings-delete-avatar-item-${idx}`}
                          onClick={() => handleRemoveProfilePhoto(url)}
                          aria-label={`حذف عکس پروفایل ${toPersianDigits(idx + 1)}`}
                          className="absolute -top-1.5 -left-1.5 w-4.5 h-4.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    نام و نام خانوادگی
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="profile-user" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    نام کاربری (@آیدی)
                  </label>
                  <input
                    id="profile-user"
                    data-testid="profile-username-input"
                    type="text"
                    dir="ltr"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (profileSaveError) setProfileSaveError(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-left text-slate-900 dark:text-slate-100"
                  />
                  {profileSaveError && (
                    <p
                      role="alert"
                      data-testid="profile-username-error"
                      className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400"
                    >
                      {profileSaveError}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="profile-bio" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    بیوگرافی
                  </label>
                  <input
                    id="profile-bio"
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="profile-birthdate" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      تاریخ تولد و سن
                    </label>
                    {birthDateDisplayInfo?.age !== null && birthDateDisplayInfo?.age !== undefined && (
                      <span className="text-[11px] font-extrabold text-teal-600 dark:text-teal-400 tabular-nums">
                        {toPersianDigits(birthDateDisplayInfo.age)} ساله
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="profile-birthdate"
                      data-testid="profile-birthdate-input"
                      type="text"
                      value={birthDateLabel}
                      onChange={(e) => setBirthDateLabel(e.target.value)}
                      placeholder="مثلاً آذر ۰۱, ۱۳۷۶ (۲۹ ساله)"
                      className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      data-testid="open-jalali-wheel-btn"
                      onClick={() => setShowJalaliWheelModal(true)}
                      aria-label="انتخاب تاریخ تولد شمسی از جدول چرخشی"
                      className="min-h-[42px] px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold shrink-0 cursor-pointer"
                    >
                      انتخاب شمسی
                    </button>
                  </div>
                  <div className="mt-2 space-y-1">
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      نمایش تاریخ تولد برای:
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {BIRTH_VISIBILITY_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`profile-birthdate-vis-${opt.id}`}
                          onClick={() => handleChangeBirthDateVisibility(opt.id, true)}
                          className={`min-h-[30px] px-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                            birthDateVisibility === opt.id
                              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-2xs'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <label htmlFor="profile-2fa-pin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    رمز تایید دو مرحله‌ای (2FA)
                  </label>
                  <input
                    id="profile-2fa-pin"
                    type="text"
                    dir="ltr"
                    value={twoFactorPin}
                    onChange={(e) => setTwoFactorPin(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-left tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <User className="w-4 h-4" />
                  <span>ذخیره پروفایل و رمز دوم</span>
                </button>
                {savedNotice && (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    <span>ذخیره شد</span>
                  </span>
                )}
              </div>
            </form>
          </section>
          )}

          {privacySubFolder === 'delete_account' && (
            <section
              data-testid="privacy-self-delete-panel"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/70 p-4 sm:p-5 space-y-4 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <UserX className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    حذف کامل و دائمی حساب کاربری
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    پس از تایید کد پشتیبانی زنده و حذف کامل حساب، تمام گفتگوها، اطلاعات و پست‌های این حساب برای همیشه پاک می‌شوند و برای تمام کاربرانی که شماره یا آیدی شما را داشته‌اند عبارت «این کاربر حذف شده» نمایش داده خواهد شد.
                  </p>
                </div>
              </div>

              {ownerAccessGranted ? (
                <div
                  data-testid="owner-delete-protected-notice"
                  className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-200"
                >
                  حساب مالک اصلی شبکه (@Reza) برای حفظ امنیت و مدیریت سرورها قابل حذف خودکار نیست.
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {deletionFeedback && (
                    <div
                      role="status"
                      data-testid="self-delete-feedback"
                      className={`p-3 rounded-xl border text-xs font-bold ${
                        deletionFeedback.ok
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {deletionFeedback.text}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="request-self-delete-code-btn"
                      onClick={() => {
                        if (!onRequestDeletionSupportCode) return;
                        const res = onRequestDeletionSupportCode();
                        if (res.ok) {
                          setDeletionFeedback({
                            ok: true,
                            text: 'کد تایید ۶ رقمی به صندوق «پشتیبانی زنده» حساب شما ارسال شد. لطفاً کد را از پشتیبانی زنده بردارید و در کادر زیر وارد کنید.',
                          });
                        } else {
                          setDeletionFeedback({
                            ok: false,
                            text: res.error ?? 'ارسال کد پشتیبانی با خطا مواجه شد.',
                          });
                        }
                      }}
                      className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      {pendingDeletionCodeIssued
                        ? 'ارسال مجدد کد تایید به پشتیبانی زنده'
                        : 'درخواست کد تایید پشتیبانی'}
                    </button>

                    {onOpenLiveSupport && (
                      <button
                        type="button"
                        data-testid="self-delete-open-support-btn"
                        onClick={onOpenLiveSupport}
                        className="min-h-[42px] px-4 rounded-xl border border-slate-900 dark:border-white/30 text-slate-900 dark:text-slate-100 text-xs font-extrabold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Headphones className="w-4 h-4" />
                        <span>باز کردن پشتیبانی زنده</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={6}
                      inputMode="numeric"
                      data-testid="self-delete-code-input"
                      value={deletionCodeInput}
                      onChange={(e) => setDeletionCodeInput(e.target.value)}
                      placeholder="کد ۶ رقمی پشتیبانی"
                      aria-label="کد ۶ رقمی تایید حذف حساب"
                      className="flex-1 min-w-[180px] min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-center font-extrabold tracking-widest tabular-nums text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      data-testid="confirm-self-delete-account-btn"
                      onClick={() => {
                        if (!onVerifyAndSelfDeleteAccount) return;
                        const res = onVerifyAndSelfDeleteAccount(deletionCodeInput);
                        if (!res.ok) {
                          setDeletionFeedback({
                            ok: false,
                            text: res.error ?? 'کد تایید پشتیبانی نادرست است.',
                          });
                        } else {
                          setDeletionCodeInput('');
                          setDeletionFeedback({
                            ok: true,
                            text: 'حساب کاربری شما برای همیشه حذف شد.',
                          });
                        }
                      }}
                      className="min-h-[44px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>حذف دائمی حساب کاربری</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {activeFolder === 'qr' && (
        <QrCodeSection
          profile={profile}
          chats={chats}
          directoryUsers={directoryUsers}
          onScanQrPayload={onScanQrPayload}
        />
      )}

      {activeFolder === 'language' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              انتخاب زبان برنامه
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              زبان پیش‌فرض رابط کاربری و تاریخچه پیام‌ها
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LANGUAGE_OPTIONS.map((lang) => {
              const selected = profile.language === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, language: lang.id })}
                  className={`p-4 rounded-xl border text-right flex items-center justify-between gap-3 cursor-pointer ${
                    selected
                      ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {lang.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{lang.native}</p>
                    <p className="text-[11px] text-teal-700 dark:text-teal-400 mt-1">{lang.sample}</p>
                  </div>
                  {selected && <Check className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {activeFolder === 'folders' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
          <div className="p-4 sm:p-5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              مدیریت پوشه‌های صفحه گفتگو
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              انتخاب کنید کدام تب‌ها در بالای فهرست گفتگوها نمایش داده شوند
            </p>
          </div>
          {FOLDER_CHOICES.map((fc) => {
            const enabled = profile.enabledFolders.includes(fc.id);
            return (
              <div key={fc.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{fc.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{fc.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleChatFolderVisibility(fc.id)}
                  className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                    enabled
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {enabled ? 'نمایش' : 'مخفی'}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {activeFolder === 'storage' && (
        <div className="space-y-4">
          {storageNotice && (
            <div
              role="status"
              className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{storageNotice}</span>
            </div>
          )}

          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    مدیریت حافظه و کش رسانه‌ها
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    حجم اشغال‌شده:{' '}
                    <strong className="text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatStorageSizeFa(storageSummary.totalUsedMb)}
                    </strong>{' '}
                    از{' '}
                    <span className="tabular-nums">
                      {formatStorageSizeFa(storageSummary.deviceQuotaMb)}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={storageSummary.totalUsedMb <= 0}
                onClick={() => showFreedFeedback('کل حافظه کش', onClearAllCaches())}
                className="min-h-[40px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-rose-700 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>پاک‌سازی کامل همه کش‌ها</span>
              </button>
            </div>

            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              <div
                style={{
                  width: `${Math.min(100, (storageSummary.imagesMb / storageSummary.deviceQuotaMb) * 100)}%`,
                }}
                className="h-full bg-sky-500 transition-all"
              />
              <div
                style={{
                  width: `${Math.min(100, (storageSummary.videosMb / storageSummary.deviceQuotaMb) * 100)}%`,
                }}
                className="h-full bg-amber-500 transition-all"
              />
              <div
                style={{
                  width: `${Math.min(100, (storageSummary.audioDocsMb / storageSummary.deviceQuotaMb) * 100)}%`,
                }}
                className="h-full bg-teal-500 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                <span>کش تصاویر: {formatStorageSizeFa(storageSummary.imagesMb)}</span>
              </span>
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>کش ویدیوها: {formatStorageSizeFa(storageSummary.videosMb)}</span>
              </span>
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                <span>سایر فایل‌ها: {formatStorageSizeFa(storageSummary.audioDocsMb)}</span>
              </span>
            </div>
          </section>

          {/* Auto-Cleanup Media Older Than 30 Days (پاکسازی خودکار) */}
          <section
            data-testid="storage-auto-cleanup-section"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    پاکسازی خودکار فایل‌های رسانه‌ای (قدیمی‌تر از {toPersianDigits(AUTO_CLEANUP_MIN_AGE_DAYS)} روز)
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {oldMediaBuckets.length > 0
                      ? `${toPersianDigits(oldMediaBuckets.length)} مجموعه (${toPersianDigits(
                          oldMediaStats.totalFiles
                        )} فایل · ${formatStorageSizeFa(oldMediaStats.totalMb)}) قابل آزادسازی شناسایی شد`
                      : 'همه رسانه‌های قدیمی‌تر از ۳۰ روز پاکسازی شده‌اند'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="auto-cleanup-old-media-btn"
                disabled={oldMediaBuckets.length === 0}
                onClick={() => {
                  const res = onClearOldMediaCaches
                    ? onClearOldMediaCaches()
                    : { freedMb: 0, freedFiles: 0, cleanedCount: 0 };
                  showFreedFeedback('پاکسازی خودکار رسانه‌های قدیمی‌تر از ۳۰ روز', res);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold flex items-center gap-2 disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف یک‌کلیک فایل‌های قدیمی‌تر از ۳۰ روز</span>
              </button>
            </div>

            {oldMediaBuckets.length === 0 ? (
              <div
                data-testid="auto-cleanup-empty-state"
                className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>هیچ فایل رسانه‌ای قدیمی‌تر از ۳۰ روز در حافظه کش وجود ندارد.</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {oldMediaBuckets.map((bucket) => (
                  <div
                    key={bucket.id}
                    data-testid={`old-media-item-${bucket.id}`}
                    className="p-3 sm:px-4 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {bucket.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                        {bucket.lastAccessedLabel ??
                          `${toPersianDigits(bucket.ageDays ?? 31)} روز پیش`}{' '}
                        · {toPersianDigits(bucket.filesCount)} فایل
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                      {formatStorageSizeFa(bucket.sizeMb)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section
              aria-label="مدیریت کش تصاویر"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      فایل‌های کش تصاویر
                    </h4>
                    <p
                      data-testid="image-cache-size"
                      className="text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums"
                    >
                      {formatStorageSizeFa(storageSummary.imagesMb)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={storageSummary.imagesMb <= 0}
                  onClick={() => showFreedFeedback('کش تصاویر', onClearCacheCategory('images'))}
                  className="min-h-[40px] px-3 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-sky-700 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف کش تصاویر</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {imageBuckets.map((bucket) => (
                  <div key={bucket.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {bucket.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatStorageSizeFa(bucket.sizeMb)} · {toPersianDigits(bucket.filesCount)} فایل
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={bucket.sizeMb <= 0}
                      onClick={() => showFreedFeedback(bucket.title, onClearSingleBucket(bucket.id))}
                      aria-label={`حذف ${bucket.title}`}
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section
              aria-label="مدیریت کش ویدیوها"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Film className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      فایل‌های کش ویدیوها
                    </h4>
                    <p
                      data-testid="video-cache-size"
                      className="text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums"
                    >
                      {formatStorageSizeFa(storageSummary.videosMb)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={storageSummary.videosMb <= 0}
                  onClick={() => showFreedFeedback('کش ویدیوها', onClearCacheCategory('videos'))}
                  className="min-h-[40px] px-3 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-amber-700 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف کش ویدیوها</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {videoBuckets.map((bucket) => (
                  <div key={bucket.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {bucket.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatStorageSizeFa(bucket.sizeMb)} · {toPersianDigits(bucket.filesCount)} فایل
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={bucket.sizeMb <= 0}
                      onClick={() => showFreedFeedback(bucket.title, onClearSingleBucket(bucket.id))}
                      aria-label={`حذف ${bucket.title}`}
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {otherBuckets.length > 0 && (
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-xs">
              {otherBuckets.map((bucket) => (
                <div key={bucket.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <FileAudio className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {bucket.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {bucket.description} · {formatStorageSizeFa(bucket.sizeMb)} ({toPersianDigits(bucket.filesCount)} فایل)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={bucket.sizeMb <= 0}
                    onClick={() => showFreedFeedback(bucket.title, onClearSingleBucket(bucket.id))}
                    className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                  >
                    حذف فایل‌های موقت
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {activeFolder === 'updates' && ownerAccessGranted && (
        <div data-testid="settings-system-update-panel" className="space-y-4">
          {/* Live Online Server & Cloud Database Status */}
          <section
            data-testid="settings-server-cloud-panel"
            aria-label="وضعیت سرور آنلاین و دیتابیس ابری"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800"
          >
            <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    serverHealth.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {serverHealth.ok ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    وضعیت سرور آنلاین و دیتابیس ابری
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {serverHealth.loading
                      ? 'در حال استعلام از سرور زنده...'
                      : serverHealth.ok
                        ? `متصل و پایدار · پینگ ${toPersianDigits(serverHealth.latencyMs ?? 0)} میلی‌ثانیه`
                        : 'ارتباط موقت با سرور برقرار نشد'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="settings-refresh-server-btn"
                onClick={() => void refreshServerHealth()}
                disabled={serverHealth.loading}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${serverHealth.loading ? 'animate-spin' : ''}`} />
                <span>بررسی اتصال</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-100 dark:divide-slate-800">
              <div className="px-4 py-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">وب‌سوکت زنده</p>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
                  {serverHealth.realtimeWs ? 'فعال و متصل' : 'در حال اتصال'}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">دیتابیس سرور</p>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
                  {serverHealth.databasePersisted ? 'ذخیره‌سازی فعال' : 'در حال بررسی'}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">کاربران ثبت‌شده</p>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {toPersianDigits(serverHealth.storedUsersCount)} کاربر
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">نشست‌های فعال</p>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {toPersianDigits(serverHealth.connectedClients)} کلاینت
                </p>
              </div>
            </div>

            <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Cloud className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    همگام‌سازی ابری Firestore
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {cloudConnected
                      ? `متصل با ${cloudAuthEmail || 'حساب تاییدشده'}`
                      : 'برای پشتیبان‌گیری ابری حساب گوگل خود را متصل کنید'}
                  </p>
                </div>
              </div>

              {cloudConnected && onDisconnectGoogleCloud ? (
                <button
                  type="button"
                  data-testid="settings-cloud-disconnect-btn"
                  disabled={cloudActionBusy}
                  onClick={() => {
                    setCloudActionBusy(true);
                    void Promise.resolve(onDisconnectGoogleCloud()).finally(() =>
                      setCloudActionBusy(false)
                    );
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-50"
                >
                  قطع اتصال ابری
                </button>
              ) : onConnectGoogleCloud ? (
                <button
                  type="button"
                  data-testid="settings-cloud-connect-btn"
                  disabled={cloudActionBusy}
                  onClick={() => {
                    setCloudActionBusy(true);
                    void Promise.resolve(onConnectGoogleCloud())
                      .catch(() => {})
                      .finally(() => setCloudActionBusy(false));
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer disabled:opacity-50"
                >
                  اتصال حساب ابری
                </button>
              ) : null}
            </div>
          </section>

          {/* App Version & Release Notes */}
          <section
            aria-label="به‌روزرسانی جدید برنامه"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                  <RefreshCw className={`w-5 h-5 ${updateProgress !== null ? 'animate-spin' : ''}`} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {hasNewUpdate
                      ? `نسخه جدید ${toPersianDigits(LATEST_APP_VERSION)} آماده نصب است`
                      : `روبی‌چت به آخرین نسخه (${toPersianDigits(currentVersion)}) به‌روز است`}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    نسخه فعلی: {toPersianDigits(currentVersion)} · آخرین نسخه رسمی: {toPersianDigits(LATEST_APP_VERSION)}
                  </p>
                </div>
              </div>

              {hasNewUpdate ? (
                <button
                  type="button"
                  data-testid="install-system-update-btn"
                  disabled={updateProgress !== null}
                  onClick={handleInstallSystemUpdate}
                  className="min-h-[42px] px-4 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold flex items-center gap-2 hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-60 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {updateProgress !== null
                      ? `در حال نصب (${toPersianDigits(updateProgress)}٪)`
                      : 'نصب نسخه جدید'}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>به‌روز</span>
                </span>
              )}
            </div>

            {updateProgress !== null && (
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${updateProgress}%` }}
                    className="h-full bg-teal-600 transition-all duration-300"
                  />
                </div>
                <p className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                  در حال اعمال به‌روزرسانی... {toPersianDigits(updateProgress)}٪
                </p>
              </div>
            )}

            {updateStatusMsg && (
              <div
                role="status"
                data-testid="system-update-success-banner"
                className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{updateStatusMsg}</span>
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
              {APP_RELEASE_NOTES.map((rel) => (
                <div key={rel.version} className="p-3.5 space-y-2 bg-slate-50/40 dark:bg-slate-900/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      {rel.title} ({rel.version})
                    </h4>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {rel.dateFa}
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {rel.highlights.map((note, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
                      >
                        <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeFolder === 'notifications' && (
        <div className="space-y-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
            <div className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-slate-500" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">اعلان پیام‌ها و تماس‌ها</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    دریافت اعلان فوری برای گفتگوهای دریافتی
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.notificationsEnabled}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    notificationsEnabled: !profile.notificationsEnabled,
                  })
                }
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  profile.notificationsEnabled
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {profile.notificationsEnabled ? 'فعال' : 'غیرفعال'}
              </button>
            </div>

            <div className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <UserPlus className="w-5 h-5 text-teal-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    اعلان پیوستن مخاطبین به روبی‌چت
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    وقتی فردی که شماره او را دارید ثبت‌نام کند، به شما اطلاع داده شود
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.contactJoinAlerts}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    contactJoinAlerts: !profile.contactJoinAlerts,
                  })
                }
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  profile.contactJoinAlerts
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {profile.contactJoinAlerts ? 'فعال' : 'غیرفعال'}
              </button>
            </div>

            <div className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5 text-slate-500" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">دانلود خودکار رسانه</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ذخیره خودکار تصاویر و گیف‌ها در گفتگوها
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.autoDownloadMedia}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    autoDownloadMedia: !profile.autoDownloadMedia,
                  })
                }
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                  profile.autoDownloadMedia
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {profile.autoDownloadMedia ? 'فعال' : 'دستی'}
              </button>
            </div>
          </section>

          {/* Device Permissions Manager (اعلان‌ها، میکروفون، دوربین و گالری) */}
          {devicePermissions && (
            <section
              data-testid="settings-device-permissions-card"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-slate-800"
            >
              <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    دسترسی‌ها و مجوزهای واقعی دستگاه
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                  {toPersianDigits(countGrantedPermissions(devicePermissions))} از ۴ مجوز فعال
                </span>
              </div>

              {DEVICE_PERMISSION_ITEMS.map((item) => {
                const status = devicePermissions[item.key];
                const isGranted = status === 'granted';
                const isDenied = status === 'denied';
                return (
                  <div
                    key={item.key}
                    data-testid={`permission-row-${item.key}`}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                            isGranted
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : isDenied
                                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {getPermissionStatusLabelFa(status)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {onRequestPermission && (
                      <button
                        type="button"
                        data-testid={`request-permission-${item.key}`}
                        onClick={() => onRequestPermission(item.key)}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 transition-colors ${
                          isGranted
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-950 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950'
                        }`}
                      >
                        {isGranted ? 'بررسی مجدد ✓' : 'درخواست مجوز'}
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}

      {activeFolder === 'sound_vibration' && (
        <div data-testid="settings-sound-vibration-panel" className="space-y-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-2 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                <Volume2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  تنظیمات صدای اعلان و الگوی لرزش بر اساس دسته گفتگو
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  برای گفتگوهای خصوصی، گروه‌ها و کانال‌ها به صورت مجزا زنگ و ویبره انتخاب کنید.
                </p>
              </div>
            </div>
          </section>

          {CHAT_NOTIFICATION_CATEGORIES.map((cat) => {
            const pref = categoryNotifPrefs[cat.id];
            return (
              <section
                key={cat.id}
                data-testid={`notif-category-card-${cat.id}`}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {cat.label}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {cat.subtitle}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                    {NOTIFICATION_SOUND_OPTIONS.find((s) => s.id === pref.sound)?.label} ·{' '}
                    {VIBRATION_PATTERN_OPTIONS.find((v) => v.id === pref.vibration)?.label}
                  </span>
                </div>

                {/* Sound selector */}
                <div className="space-y-2">
                  <label
                    htmlFor={`sound-select-${cat.id}`}
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-cyan-600" />
                    <span>نوع صدای اعلان</span>
                  </label>

                  <select
                    id={`sound-select-${cat.id}`}
                    data-testid={`notif-sound-select-${cat.id}`}
                    value={pref.sound}
                    onChange={(e) => {
                      const nextSound = e.target.value as NotificationSoundId;
                      onUpdateProfile({
                        ...profile,
                        categoryNotificationPrefs: updateCategoryNotificationPref(
                          profile.categoryNotificationPrefs,
                          cat.id,
                          { sound: nextSound }
                        ),
                      });
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    {NOTIFICATION_SOUND_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} — {opt.description}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Vibration pattern selector */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Vibrate className="w-3.5 h-3.5 text-indigo-600" />
                    <span>الگوی لرزش (Vibration)</span>
                  </span>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {VIBRATION_PATTERN_OPTIONS.map((opt) => {
                      const active = pref.vibration === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`notif-vib-${cat.id}-${opt.id}`}
                          onClick={() => {
                            onUpdateProfile({
                              ...profile,
                              categoryNotificationPrefs: updateCategoryNotificationPref(
                                profile.categoryNotificationPrefs,
                                cat.id,
                                { vibration: opt.id as VibrationPatternId }
                              ),
                            });
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-right transition-colors cursor-pointer ${
                            active
                              ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          <p className="text-xs font-extrabold">{opt.label}</p>
                          <p className="text-[10px] opacity-80 truncate">{opt.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {activeFolder === 'rules' && (
        <div data-testid="settings-rules-panel" className="space-y-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <ScrollText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                    قوانین و مقررات مهم روبی‌چت
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    رعایت این ضوابط برای حفظ امنیت کاربران، جلوگیری از کلاهبرداری و سلامت فضای گفتگو الزامی است
                  </p>
                </div>
              </div>
              {profile.rulesAcceptedAt && (
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>تاییدشده ({profile.rulesAcceptedAt})</span>
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {[
                {
                  num: '۱',
                  title: 'حفظ حریم خصوصی و محرمانگی اطلاعات کاربران',
                  body: 'انتشار شماره تماس، تصاویر خصوصی، آدرس یا اطلاعات هویتی افراد بدون رضایت صریح ممنوع است و منجر به مسدودسازی دائمی حساب می‌شود.',
                },
                {
                  num: '۲',
                  title: 'ممنوعیت مطلق لینک‌های فیشینگ، درگاه جعلی و کلاهبرداری',
                  body: 'ارسال هرگونه لینک جعلی بانکی، درخواست کد تایید (OTP)، رمز کارت یا ابزارهای فریبکارانه بلافاصله توسط سپر ضد فیشینگ شناسایی و مسدود می‌شود.',
                },
                {
                  num: '۳',
                  title: 'ممنوعیت هرزنامه (اسپم)، مزاحمت و محتوای غیراخلاقی',
                  body: 'ارسال پیام‌های تبلیغاتی انبوه، کلمات توهین‌آمیز و محتوای مغایر با قوانین در گفتگوها، گروه‌ها، کانال‌ها و روبینو مشمول محرومیت ۲۴ ساعته یا دائم است.',
                },
                {
                  num: '۴',
                  title: 'مسئولیت مدیران گروه‌ها و کانال‌ها',
                  body: 'مدیران موظف‌اند با فعال‌سازی حالت آهسته (Slow Mode)، کنترل ارسال رسانه و ابزار بلاک آنی، از سلامت محتوای جامعه خود محافظت کنند.',
                },
                {
                  num: '۵',
                  title: 'امنیت دو مرحله‌ای و کلیدهای پشتیبان (Backup Codes)',
                  body: 'توصیه می‌شود تایید دو مرحله‌ای (2FA) و قفل گذرواژه برنامه را فعال کرده و کلیدهای پشتیبان را در محلی امن نگهداری کنید.',
                },
                {
                  num: '۶',
                  title: 'اختیارات نظارتی مالک شبکه و رسیدگی به گزارش‌ها',
                  body: 'تمامی گزارش‌های ثبت‌شده از منوی چت یا بخش روبینو توسط مالک برنامه (@Reza) بررسی شده و در صورت تخلف قطعی، دسترسی کاربر متخلف به صورت دائم قطع می‌گردد.',
                },
              ].map((rule) => (
                <div
                  key={rule.num}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-start gap-3"
                >
                  <span className="w-7 h-7 rounded-xl bg-amber-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                    {rule.num}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {rule.title}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {rule.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                با فشردن دکمه تایید، پایبندی خود به قوانین روبی‌چت را در گزارش امنیتی ثبت می‌کنید.
              </p>
              <button
                type="button"
                data-testid="accept-rules-btn"
                onClick={() => {
                  const acceptedLabel = `امروز · ${new Date().toLocaleTimeString('fa-IR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`;
                  onUpdateProfile({
                    ...profile,
                    rulesAcceptedAt: acceptedLabel,
                    securityLog: appendSecurityEvent(profile.securityLog, {
                      title: 'تایید قوانین و مقررات روبی‌چت',
                      detail: 'ضوابط حریم خصوصی، امنیت و ضد فیشینگ توسط کاربر مطالعه و تایید شد.',
                      severity: 'success',
                    }),
                  });
                }}
                className="min-h-[44px] px-5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {profile.rulesAcceptedAt
                    ? 'قوانین مطالعه و تایید شده است'
                    : 'مطالعه کردم و قوانین را می‌پذیرم'}
                </span>
              </button>
            </div>
          </section>
        </div>
      )}

      {activeFolder === 'moderation' && ownerAccessGranted && (
        <div className="space-y-4">
          {/* Owner Network KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">کل کاربران دایرکتوری</p>
              <p className="text-base font-black text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {toPersianDigits(directoryUsers.length)}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">اعضای پرمیوم فعال</p>
              <p className="text-base font-black text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
                {toPersianDigits(directoryUsers.filter((u) => u.isPremium).length)}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">گزارش‌های در انتظار</p>
              <p className="text-base font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                {toPersianDigits(pendingReportsCount)}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">مسدودی‌های همیشگی</p>
              <p className="text-base font-black text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                {toPersianDigits(terminatedAccounts.length)}
              </p>
            </div>
          </div>

          {/* Owner-Only Full Source Code ZIP Package */}
          <section
            data-testid="owner-source-zip-card"
            aria-label="بسته سورس کامل پروژه (فقط مالک)"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                  <Package className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                    دانلود فایل زیپ کامل کدها و پوشه‌ها (مخصوص مالک)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    تمامی کدها، کامپوننت‌ها، سرور، تنظیمات و پوشه‌های پروژه در یک فایل زیپ یکپارچه و پنهان از دید سایر کاربران.
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="owner-download-source-zip-btn"
                disabled={ownerZipDownloading}
                onClick={() => void handleOwnerDownloadSourceZip()}
                className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shrink-0"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {ownerZipDownloading
                    ? 'در حال آماده‌سازی و دانلود فایل زیپ...'
                    : 'دانلود فایل زیپ کامل (rubichat-source.zip)'}
                </span>
              </button>
            </div>

            {ownerZipNotice && (
              <div
                role="status"
                data-testid="owner-download-source-zip-status"
                className={`p-3 rounded-2xl text-xs font-bold border ${
                  ownerZipNotice.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}
              >
                {ownerZipNotice.text}
              </div>
            )}
          </section>

          {/* Owner Blue Key Card */}
          <section
            data-testid="owner-blue-key-card"
            aria-label="کلید آبی مالک برنامه"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-900/80 shadow-xs overflow-hidden"
          >
            <div className="p-4 sm:p-5 bg-gradient-to-l from-sky-50 via-cyan-50/60 to-white dark:from-sky-950/60 dark:via-slate-900 dark:to-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                    کلید آبی مالک برنامه (بازرسی و حذف همیشگی)
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    جستجوی شماره موبایل یا نام کاربری برای ورود مستقیم به صفحه گفتگو، مشاهده پیوی‌ها و مسدودسازی دائم
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                {onOpenOwnerDashboard && (
                  <button
                    type="button"
                    data-testid="owner-open-fullscreen-dashboard-btn"
                    onClick={onOpenOwnerDashboard}
                    className="w-full sm:w-auto min-h-[42px] px-3.5 rounded-xl bg-gradient-to-l from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all text-center"
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>داشبورد تحلیلی مالک</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="owner-blue-key-btn"
                  onClick={() => setShowOwnerBlueKey((v) => !v)}
                  className="w-full sm:w-auto min-h-[42px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors text-center"
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>{showOwnerBlueKey ? 'بستن کلید آبی مالک' : 'باز کردن کلید آبی مالک'}</span>
                </button>
              </div>
            </div>

            {showOwnerBlueKey && (
              <div
                data-testid="owner-blue-key-panel"
                className="p-4 sm:p-5 border-t border-sky-100 dark:border-slate-800 space-y-4"
              >
                {/* Owner Vault Security PIN Guard */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        قفل امنیتی پین‌کد کلید آبی مالک
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        محافظت مضاعف از ابزار بازرسی و مسدودسازی دائمی حساب‌ها
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={8}
                      value={ownerLockPinDraft}
                      onChange={(e) => setOwnerLockPinDraft(e.target.value)}
                      placeholder="پین مالک (مثلاً 2026)"
                      aria-label="پین امنیتی مالک"
                      className="w-24 min-h-[36px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-center tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextEnabled = !profile.ownerLockEnabled;
                        onUpdateProfile({
                          ...profile,
                          ownerLockEnabled: nextEnabled,
                          ownerLockPin: ownerLockPinDraft.trim() || '2026',
                          securityLog: appendSecurityEvent(profile.securityLog, {
                            title: nextEnabled ? 'فعال‌سازی قفل پین کلید مالک' : 'غیرفعال‌سازی قفل کلید مالک',
                            detail: 'تنظیمات امنیتی پنل کلید آبی مالک به‌روزرسانی شد.',
                            severity: 'info',
                          }),
                        });
                        if (!nextEnabled) setOwnerLockUnlocked(true);
                      }}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold cursor-pointer ${
                        profile.ownerLockEnabled
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {profile.ownerLockEnabled ? 'قفل فعال است' : 'فعال‌سازی قفل'}
                    </button>
                  </div>
                </div>

                {profile.ownerLockEnabled && !ownerLockUnlocked ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (ownerLockPinInput.trim() === (profile.ownerLockPin ?? '2026')) {
                        setOwnerLockUnlocked(true);
                        setOwnerLockPinInput('');
                        setOwnerLockError(null);
                      } else {
                        setOwnerLockError('پین امنیتی مالک نادرست است.');
                      }
                    }}
                    className="p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-3 text-center"
                  >
                    <Lock className="w-7 h-7 text-indigo-600 dark:text-indigo-400 mx-auto" />
                    <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      کلید آبی مالک با پین امنیتی محافظت می‌شود
                    </p>
                    {ownerLockError && (
                      <p role="alert" className="text-xs font-bold text-rose-600 dark:text-rose-400">
                        {ownerLockError}
                      </p>
                    )}
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2 max-w-xs mx-auto">
                      <input
                        type="password"
                        dir="ltr"
                        value={ownerLockPinInput}
                        onChange={(e) => {
                          setOwnerLockPinInput(e.target.value);
                          setOwnerLockError(null);
                        }}
                        placeholder="پین مالک را وارد کنید..."
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 text-center text-xs font-bold"
                      />
                      <button
                        type="submit"
                        className="w-full sm:w-auto min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        بازگشایی
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                {/* Official Channel Broadcast Tool */}
                {onOwnerBroadcastOfficial && (
                  <form
                    data-testid="owner-broadcast-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const res = onOwnerBroadcastOfficial(ownerBroadcastText);
                      if (res.ok) {
                        setOwnerBroadcastText('');
                        setOwnerActionNotice({
                          ok: true,
                          text: `اطلاعیه رسمی در ${toPersianDigits(res.channelsCount)} کانال رسمی روبی‌چت منتشر شد.`,
                        });
                      } else {
                        setOwnerActionNotice({
                          ok: false,
                          text: 'لطفاً متن اطلاعیه رسمی را وارد کنید.',
                        });
                      }
                    }}
                    className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 space-y-2.5"
                  >
                    <p className="text-xs font-extrabold text-sky-900 dark:text-sky-200">
                      انتشار فوری اطلاعیه مالک در کانال‌های رسمی روبی‌چت
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        data-testid="owner-broadcast-input"
                        value={ownerBroadcastText}
                        onChange={(e) => setOwnerBroadcastText(e.target.value)}
                        placeholder="متن اطلاعیه رسمی برای همه اعضای کانال‌های رسمی..."
                        className="flex-1 min-h-[42px] px-3 rounded-xl border border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        data-testid="owner-broadcast-submit"
                        className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>انتشار در کانال‌های رسمی</span>
                      </button>
                    </div>
                  </form>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1 flex items-center">
                    <Search className="w-4 h-4 text-sky-600 dark:text-sky-400 absolute right-3.5 pointer-events-none" />
                    <input
                      type="text"
                      data-testid="owner-blue-key-search-input"
                      value={ownerSearchQuery}
                      onChange={(e) => setOwnerSearchQuery(e.target.value)}
                      placeholder="شماره موبایل یا نام کاربری را وارد کنید (مثلاً @sara_design یا 0912...)"
                      className="w-full min-h-[44px] pr-10 pl-3.5 rounded-xl border border-sky-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(
                      [
                        { id: 'all', label: 'همه' },
                        { id: 'premium', label: 'پرمیوم' },
                        { id: 'banned', label: 'مسدودشده' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOwnerFilterMode(f.id)}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                          ownerFilterMode === f.id
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {ownerActionNotice && (
                  <div
                    role="status"
                    className={`p-3 rounded-2xl text-xs font-bold border ${
                      ownerActionNotice.ok
                        ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {ownerActionNotice.text}
                  </div>
                )}

                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {(() => {
                    const filteredOwnerUsers = ownerMatchedUsers.filter((u) => {
                      if (ownerFilterMode === 'banned') return u.isPermanentlyBanned;
                      if (ownerFilterMode === 'premium') {
                        const ma = accounts.find((a) => a.username.toLowerCase() === u.username.toLowerCase());
                        const md = directoryUsers.find((d) => d.username.toLowerCase() === u.username.toLowerCase());
                        return Boolean(ma?.isPremium || md?.isPremium);
                      }
                      return true;
                    });
                    if (filteredOwnerUsers.length === 0) {
                      return (
                        <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                          کاربری با این شماره، نام کاربری یا فیلتر یافت نشد.
                        </p>
                      );
                    }
                    return filteredOwnerUsers.map((user) => {
                      const isSelf =
                        user.username.toLowerCase() === profile.username.toLowerCase();
                      const matchedAcc = accounts.find(
                        (a) => a.username.toLowerCase() === user.username.toLowerCase()
                      );
                      const matchedDir = directoryUsers.find(
                        (d) => d.username.toLowerCase() === user.username.toLowerCase()
                      );
                      const userHasPremium = Boolean(matchedAcc?.isPremium || matchedDir?.isPremium);
                      return (
                        <div
                          key={user.key}
                          data-testid={`owner-user-row-${user.username}`}
                          className={`p-3.5 rounded-2xl border space-y-2.5 ${
                            user.isPermanentlyBanned
                              ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div
                            className={`flex flex-wrap items-center justify-between gap-2 ${
                              user.isPermanentlyBanned ? 'border-b-2 border-rose-600 pb-2' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar
                                initials={user.avatarInitials}
                                bgClass={user.avatarBg}
                                size="sm"
                                isOnline={user.isOnline && !user.isPermanentlyBanned}
                              />
                              <div className="min-w-0">
                                <p
                                  className={`text-xs sm:text-sm font-extrabold truncate ${
                                    user.isPermanentlyBanned
                                      ? 'text-rose-700 dark:text-rose-300'
                                      : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {user.name}
                                  {isSelf && ' (مالک برنامه)'}
                                  {userHasPremium && !user.isPermanentlyBanned && ' · پرمیوم فعال'}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                                  <span dir="ltr" className="font-semibold text-sky-600 dark:text-sky-400">
                                    {user.username}
                                  </span>
                                  <span>·</span>
                                  <span dir="ltr" className="tabular-nums">
                                    {user.phone || 'بدون شماره'}
                                  </span>
                                </p>
                              </div>
                            </div>

                            {!isSelf && (
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {onOwnerImpersonateUser && !user.isPermanentlyBanned && (
                                  <button
                                    type="button"
                                    data-testid={`owner-impersonate-${user.username}`}
                                    onClick={() =>
                                      onOwnerImpersonateUser({
                                        username: user.username,
                                        phone: user.phone,
                                        name: user.name,
                                      })
                                    }
                                    className="min-h-[38px] px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    <LogIn className="w-3.5 h-3.5" />
                                    <span>ورود به حساب و پیوی‌ها</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  data-testid={`owner-open-chat-${user.username}`}
                                  onClick={() =>
                                    onOwnerOpenUserChat?.({
                                      username: user.username,
                                      phone: user.phone,
                                      name: user.name,
                                    })
                                  }
                                  className="min-h-[38px] px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>بازرسی گفتگوها</span>
                                </button>

                                {!user.isPermanentlyBanned && onOwnerTerminateAccount && (
                                  <button
                                    type="button"
                                    data-testid={`owner-terminate-btn-${user.username}`}
                                    onClick={() => {
                                      const res = onOwnerTerminateAccount({
                                        username: user.username,
                                        phone: user.phone,
                                        name: user.name,
                                      });
                                      setOwnerActionNotice({
                                        ok: res.ok,
                                        text: res.ok
                                          ? `اکانت «${user.name}» (${user.username}) برای همیشه پاک شد و دیگر با شماره، نام کاربری یا رمز عبور خود امکان ورود ندارد.`
                                          : res.error ?? 'خطا در مسدودسازی اکانت.',
                                      });
                                    }}
                                    className="min-h-[38px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    <UserX className="w-3.5 h-3.5" />
                                    <span>حذف همیشگی اکانت</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {user.isPermanentlyBanned && (
                            <p className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
                              {user.banReasonText ??
                                'این اکانت به دلیل تخلف برای همیشه پاک و مسدود شده است و با شماره، رمز عبور و نام کاربری قبلی امکان ورود ندارد.'}
                            </p>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>

                {terminatedAccounts.length > 0 && (
                  <div
                    data-testid="terminated-accounts-list"
                    className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <p className="text-xs font-extrabold text-rose-700 dark:text-rose-400">
                      اکانت‌های متخلف پاک‌شده برای همیشه ({toPersianDigits(terminatedAccounts.length)})
                    </p>
                    {terminatedAccounts.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-rose-600 pb-1.5">
                          <span className="text-xs font-extrabold text-rose-800 dark:text-rose-200">
                            {rec.name} · <span dir="ltr">{rec.username}</span> ·{' '}
                            <span dir="ltr" className="tabular-nums">{rec.phone}</span>
                          </span>
                          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            {rec.terminatedAt}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                          {rec.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                  </>
                )}
              </div>
            )}
          </section>

          <section
            aria-label="پنل بررسی گزارش‌های مدیر"
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 shadow-xs"
          >
            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  صف بررسی گزارش‌های تخلف (پنل مدیر برنامه)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  نمایش کامل گزارش‌دهنده، کاربر متخلف، نوع تخلف، شدت و تاریخ ثبت گزارش
                </p>
              </div>
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {toPersianDigits(pendingReportsCount)} در انتظار بررسی
              </span>
            </div>

            {reports.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                هیچ گزارشی ثبت نشده است.
              </div>
            ) : (
              reports.map((rep) => {
                const severity = rep.severity ?? inferReportSeverity(rep.reason);
                const targetTypeLabel =
                  rep.targetType === 'post'
                    ? 'پست روبینو'
                    : rep.targetType === 'group'
                      ? 'گروه'
                      : rep.targetType === 'channel'
                        ? 'کانال'
                        : 'پیام چت';
                return (
                  <div key={rep.id} data-testid={`moderation-report-${rep.id}`} className="p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                              severity === 'high'
                                ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                : severity === 'medium'
                                  ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                  : 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {severity === 'high' ? 'اولویت بحرانی' : severity === 'medium' ? 'اولویت متوسط' : 'اولویت عادی'}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                            {targetTypeLabel}
                          </span>
                          <span className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400">
                            علت: {rep.reason}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="text-slate-500 dark:text-slate-400">گزارش‌دهنده:</span>
                          <span className="font-extrabold text-slate-900 dark:text-slate-100">
                            {rep.reporterName}
                          </span>
                          {rep.reporterUsername && (
                            <span dir="ltr" className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                              ({rep.reporterUsername})
                            </span>
                          )}
                          <span className="text-slate-400 mx-1">⬅️</span>
                          <span className="text-slate-500 dark:text-slate-400">گزارش‌شده:</span>
                          <span className="font-extrabold text-rose-700 dark:text-rose-300">
                            {rep.reportedUserName}
                          </span>
                          <span dir="ltr" className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                            ({rep.reportedUsername})
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          محل ثبت: {rep.chatTitle} · زمان: {rep.createdAt}
                        </p>
                      </div>

                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                          rep.status === 'pending'
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                            : rep.status === 'banned_24h'
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {rep.status === 'pending'
                          ? 'در انتظار بررسی'
                          : rep.status === 'banned_24h'
                            ? 'مسدود ۲۴ ساعته شد'
                            : 'رد شده'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                      <p className="font-medium">محتوای گزارش‌شده: «{rep.contentPreview}»</p>
                      {rep.details && <p className="text-[11px] text-slate-500">توضیحات تکمیلی: {rep.details}</p>}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {ownerAccessGranted && onOwnerOpenUserChat && (
                        <button
                          type="button"
                          onClick={() =>
                            onOwnerOpenUserChat({
                              username: rep.reportedUsername,
                              name: rep.reportedUserName,
                            })
                          }
                          className="min-h-[36px] px-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-100 cursor-pointer whitespace-nowrap"
                        >
                          بازرسی کاربر گزارش‌شده
                        </button>
                      )}
                      {rep.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onResolveReport(rep.id, 'dismiss')}
                            className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                          >
                            رد گزارش (بدون تخلف)
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveReport(rep.id, 'ban_24h')}
                            className="min-h-[38px] px-4 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>مسدودسازی ۲۴ ساعته حساب</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}
    </>
  );

  const archiveLockLabel = !archiveLock.enabled
    ? 'غیرفعال'
    : archiveLock.mode === 'both'
      ? 'رمز عددی + الگوی نقطه‌ای فعال'
      : archiveLock.mode === 'pattern'
        ? 'الگوی نقطه‌ای فعال'
        : 'رمز عددی فعال';

  return (
    <div
      ref={settingsScrollRef}
      className="flex-1 h-full overflow-y-auto bg-slate-100 dark:bg-slate-950 pb-32 lg:pb-8"
    >
      {/* Hidden unlimited multi-photo avatar picker */}
      <input
        ref={avatarFileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleAvatarUpload}
        aria-label="انتخاب تصاویر پروفایل"
        className="hidden"
      />

      {/* Modernized Solid Profile Header */}
      <div
        role="banner"
        data-solid-header="true"
        data-testid="settings-rubika-header"
        style={{ backgroundColor: '#1c2733' }}
        className="relative bg-[#1c2733] text-white pt-4 pb-8 px-4 sm:px-6 rounded-b-3xl shadow-sm"
      >
        <div className="max-w-5xl mx-auto space-y-4">
          {/* Top action bar: Title + Account Switcher + Search + QR + ⋮ menu */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm sm:text-lg font-black tracking-tight whitespace-nowrap">
                <span className="sm:hidden">تنظیمات</span>
                <span className="hidden sm:inline">تنظیمات روبی‌چت</span>
              </h2>
              {/* Accounts Switcher Button */}
              <div className="relative min-w-0">
                <button
                  type="button"
                  data-testid="settings-top-accounts-menu-btn"
                  onClick={() => setShowAccountsMenu((v) => !v)}
                  aria-expanded={showAccountsMenu}
                  aria-label="منوی حساب‌های کاربری"
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 flex items-center gap-1.5 text-xs font-bold cursor-pointer max-w-full"
                >
                  <span className="truncate max-w-[115px] sm:max-w-[150px]">{profile.username}</span>
                  <span className="text-[10px] text-sky-300 tabular-nums shrink-0">
                    {toPersianDigits(accounts.length)}/{toPersianDigits(maxAllowedAccounts)}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-300 transition-transform ${
                      showAccountsMenu ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showAccountsMenu && (
                  <>
                    <div
                      aria-hidden="true"
                      onClick={() => setShowAccountsMenu(false)}
                      className="fixed inset-0 z-40 bg-black/30 sm:hidden"
                    />
                    <div
                      data-testid="settings-accounts-dropdown"
                      className="fixed inset-x-3 top-16 z-50 sm:inset-auto sm:right-0 sm:top-10 sm:w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden text-slate-900 dark:text-slate-100"
                    >
                      <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold">
                          حساب‌های کاربری من ({toPersianDigits(accounts.length)} از {toPersianDigits(maxAllowedAccounts)})
                        </span>
                        {!profile.isPremium && (
                          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                            پرمیوم تا {toPersianDigits(PREMIUM_MAX_ACCOUNTS)} حساب (بزودی...)
                          </span>
                        )}
                      </div>

                      <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[55dvh] overflow-y-auto">
                        {accounts.map((acc) => {
                          const isActive = acc.id === activeAccountId;
                          const isBanned = isUserCurrentlyBanned(acc);
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => {
                                setShowAccountsMenu(false);
                                if (!isActive) onRequestSwitchAccount(acc.id);
                              }}
                              className={`w-full px-4 py-3 flex items-center justify-between gap-2.5 text-right transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-slate-950/[0.06] dark:bg-white/10'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Avatar
                                  initials={acc.avatarInitials}
                                  bgClass={acc.avatarBg}
                                  imageUrl={isActive ? profile.avatarUrl : acc.avatarUrl}
                                  size="sm"
                                  isOnline={isActive}
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1">
                                    <p className="text-xs font-bold truncate">{acc.name}</p>
                                    {(isActive ? profile.isPremium : acc.isPremium) && (
                                      <PremiumBadge
                                        icon={isActive ? profile.premiumBadgeIcon : acc.premiumBadgeIcon}
                                        size="sm"
                                      />
                                    )}
                                  </div>
                                  <p dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400 truncate text-right">
                                    {acc.username}
                                  </p>
                                  {isBanned && (
                                    <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                      مسدود ۲۴ ساعته
                                    </span>
                                  )}
                                </div>
                              </div>
                              {isActive && <Check className="w-4 h-4 text-slate-950 dark:text-white shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      <div className="p-2.5 space-y-1.5 bg-slate-50/50 dark:bg-slate-900">
                        {onOpenLoginAccount && (
                          <button
                            type="button"
                            data-testid="settings-open-login-btn"
                            onClick={() => {
                              setShowAccountsMenu(false);
                              onOpenLoginAccount();
                            }}
                            className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs font-bold flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <LogIn className="w-4 h-4" />
                            <span>ورود به حساب کاربری</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={accounts.length >= maxAllowedAccounts}
                          onClick={() => {
                            setShowAccountsMenu(false);
                            onOpenRegisterAccount();
                          }}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-slate-950 text-white text-xs font-bold flex items-center gap-2 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>
                            {accounts.length >= maxAllowedAccounts
                              ? profile.isPremium
                                ? `سقف ${toPersianDigits(PREMIUM_MAX_ACCOUNTS)} حساب تکمیل است`
                                : `سقف ${toPersianDigits(FREE_MAX_ACCOUNTS)} حساب رایگان تکمیل است (پرمیوم: بزودی...)`
                              : 'افزودن / ثبت‌نام حساب جدید'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onToggleDark && (
                <div className="hidden sm:flex items-center">
                  <DayNightSwitch
                    isDark={isDark}
                    onToggle={onToggleDark}
                    size="sm"
                    testId="settings-header-day-night-toggle"
                  />
                </div>
              )}
              <button
                type="button"
                data-testid="settings-search-toggle-btn"
                onClick={() => setShowSettingsSearch((v) => !v)}
                aria-label="جستجو در تنظیمات"
                className="min-h-[38px] min-w-[38px] rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveFolder('qr');
                  setMobileFolderOpen(true);
                }}
                aria-label="کد QR حساب"
                className="min-h-[38px] min-w-[38px] rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <QrCode className="w-5 h-5" />
              </button>

              {/* ⋮ 4-item Overflow Dropdown */}
              <div className="relative z-50">
                <button
                  type="button"
                  data-testid="settings-overflow-menu-btn"
                  onClick={() => setShowOverflowMenu((v) => !v)}
                  aria-label="منوی بیشتر تنظیمات"
                  aria-expanded={showOverflowMenu}
                  className="min-h-[38px] min-w-[38px] rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {showOverflowMenu && (
                  <>
                    <div
                      aria-hidden="true"
                      onClick={() => setShowOverflowMenu(false)}
                      className="fixed inset-0 z-40"
                    />
                    <div
                      data-testid="settings-overflow-dropdown"
                      className="absolute left-0 top-10 z-50 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 text-slate-900 dark:text-slate-100"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowOverflowMenu(false);
                          setShowQuickIdentityModal(true);
                        }}
                        className="w-full px-4 py-2.5 text-right text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <User className="w-4 h-4 text-sky-600" />
                        <span>ویرایش نام و پروفایل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowOverflowMenu(false);
                          avatarFileInputRef.current?.click();
                        }}
                        className="w-full px-4 py-2.5 text-right text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Camera className="w-4 h-4 text-teal-600" />
                        <span>تنظیم تصویر پروفایل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowOverflowMenu(false);
                          setShowAccountsMenu(true);
                        }}
                        className="w-full px-4 py-2.5 text-right text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4 text-indigo-600" />
                        <span>تغییر یا افزودن حساب کاربری</span>
                      </button>
                      {onLogout && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowOverflowMenu(false);
                            setShowLogoutConfirm(true);
                          }}
                          className="w-full px-4 py-2.5 text-right text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 cursor-pointer border-t border-slate-100 dark:border-slate-800"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>خروج از حساب کاربری</span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Inline Settings Search */}
          {showSettingsSearch && (
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-300 absolute right-3.5 pointer-events-none" />
              <input
                type="search"
                autoFocus
                data-testid="settings-global-search-input"
                value={settingsSearchQuery}
                onChange={(e) => setSettingsSearchQuery(e.target.value)}
                placeholder="جستجو در بخش‌های تنظیمات (کیف پول، فایل‌ها، حریم خصوصی...)"
                className="w-full min-h-[40px] pr-10 pl-9 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
              {settingsSearchQuery && (
                <button
                  type="button"
                  onClick={() => setSettingsSearchQuery('')}
                  aria-label="پاک کردن جستجو"
                  className="absolute left-2.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Centered Profile Avatar + Name + Online */}
          <div className="flex flex-col items-center text-center pt-1 pb-2">
            <button
              type="button"
              data-testid="settings-avatar-open-lightbox-btn"
              onClick={() => {
                setAvatarLightboxIndex(0);
                setAvatarLightboxOpen(true);
              }}
              aria-label="مشاهده تصویر کامل پروفایل"
              className="rounded-full cursor-pointer hover:scale-[1.03] transition-transform focus:outline-none focus:ring-2 focus:ring-sky-400"
            >
              <Avatar
                initials={profile.avatarInitials}
                bgClass={activeAccount?.avatarBg || 'bg-teal-600'}
                imageUrl={profile.avatarUrl}
                size="xl"
                isOnline
              />
            </button>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <h3 className="text-lg font-extrabold text-white">{profile.name}</h3>
              {profile.isPremium && (
                <PremiumBadge icon={profile.premiumBadgeIcon} size="md" />
              )}
              {ownerAccessGranted && (
                <span className="px-2 py-0.5 rounded-full bg-sky-500/25 border border-sky-400/40 text-[10px] font-extrabold text-sky-200">
                  مالک برنامه
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-sky-300 mt-0.5">آنلاین</p>
          </div>
        </div>

        {/* Floating Blue Camera+ FAB */}
        <button
          type="button"
          data-testid="settings-avatar-camera-btn"
          onClick={() => avatarFileInputRef.current?.click()}
          aria-label="تغییر تصویر پروفایل"
          title="تنظیم تصویر جدید پروفایل"
          className="absolute left-5 sm:left-10 -bottom-6 w-12 h-12 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95 z-10 ring-4 ring-slate-100 dark:ring-slate-950"
        >
          <Camera className="w-5 h-5" />
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-7 pb-5 space-y-4">
        {/* Live Online Server Status Bar — Owner Only */}
        {ownerAccessGranted && (
          <section
            data-testid="settings-quick-server-bar"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  serverHealth.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Database className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  {serverHealth.ok
                    ? `سرور آنلاین متصل · ${toPersianDigits(serverHealth.latencyMs ?? 0)}ms`
                    : 'بررسی سرور آنلاین و دیتابیس'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {cloudConnected
                    ? `دیتابیس ابری متصل (${cloudAuthEmail || 'تاییدشده'})`
                    : 'ارتباط زنده وب‌سوکت و ذخیره‌سازی ابری فعال است'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="settings-open-updates-quick-btn"
                onClick={() => {
                  setActiveFolder('updates');
                  setMobileFolderOpen(true);
                }}
                className="min-h-[36px] px-3 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
              >
                وضعیت سرور و به‌روزرسانی
              </button>
            </div>
          </section>
        )}

        {/* Account Identity Grouped Section ("حساب کاربری") */}
        <section
          data-testid="settings-active-account-card"
          aria-label="حساب کاربری"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800"
        >
          <div className="px-4 py-2.5 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/40">
            <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">حساب کاربری</h3>
            <button
              type="button"
              onClick={() => setShowQuickIdentityModal(true)}
              className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              ویرایش اطلاعات
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowQuickIdentityModal(true)}
            className="w-full px-4 py-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <p dir="ltr" className="text-sm font-bold text-slate-900 dark:text-slate-100 text-right tabular-nums">
              {profile.phone}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              شماره موبایل ثبت‌شده (غیرقابل تغییر)
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowQuickIdentityModal(true)}
            className="w-full px-4 py-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <p dir="ltr" className="text-sm font-bold text-slate-900 dark:text-slate-100 text-right">
              {profile.username}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">نام کاربری</p>
          </button>

          <button
            type="button"
            onClick={() => setShowQuickIdentityModal(true)}
            className="w-full px-4 py-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {profile.bio || 'بیوگرافی کوتاه خود را بنویسید'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">بیوگرافی</p>
          </button>

          <div className="px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                data-testid="settings-identity-birthdate-row"
                onClick={() => setShowQuickIdentityModal(true)}
                className="flex-1 text-right hover:opacity-85 transition-opacity cursor-pointer min-w-0"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {(() => {
                      const info = formatBirthDateDisplay(profile.birthDateLabel);
                      return info?.label || 'تاریخ تولد خود را فعال کنید';
                    })()}
                  </p>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  تاریخ تولد و محاسبه خودکار سن · {getBirthDateVisibilityLabel(birthDateVisibility)}
                </p>
              </button>
            </div>
          </div>
        </section>

        {/* Clean 2-Column Workspace ("بخش‌های تنظیمات" + Detail Panel) */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4 items-start">
          {/* Grouped Messenger Settings List */}
          <div
            role="tablist"
            aria-label="پیام رسان و تنظیمات"
            data-testid="settings-row-list"
            className={`${
              mobileFolderOpen ? 'hidden lg:block' : 'block'
            } rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden`}
          >
            <div className="px-4 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                بخش‌های تنظیمات
              </span>
              <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                {toPersianDigits(visibleFolderTabs.length)} بخش
              </span>
            </div>

            {visibleFolderTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeFolder === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`settings-row-${tab.id}`}
                  onClick={() => {
                    setActiveFolder(tab.id);
                    setMobileFolderOpen(true);
                  }}
                  className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-right transition-colors cursor-pointer ${
                    active
                      ? 'lg:bg-slate-950 lg:text-white lg:dark:bg-white lg:dark:text-slate-950'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'lg:bg-white/15 lg:text-white lg:dark:bg-slate-900/10 lg:dark:text-slate-950 ' + tab.iconTone
                          : tab.iconTone
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs sm:text-sm font-bold truncate ${
                          active
                            ? 'text-slate-900 dark:text-slate-100 lg:text-white lg:dark:text-slate-950'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {tab.label}
                      </p>
                      <p
                        className={`text-[11px] truncate mt-0.5 tabular-nums ${
                          active
                            ? 'text-slate-500 dark:text-slate-400 lg:text-slate-300 lg:dark:text-slate-600'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {tab.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {typeof tab.badge === 'number' && tab.badge > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {toPersianDigits(tab.badge)}
                      </span>
                    )}
                    <ChevronLeft className="w-4 h-4 opacity-60" />
                  </div>
                </button>
              );
            })}

            {/* Vealo Desktop Apps Workspace Row */}
            {onOpenDesktopWorkspace && (
              <button
                type="button"
                data-testid="settings-desktop-workspace-btn"
                onClick={onOpenDesktopWorkspace}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right bg-gradient-to-l from-sky-500/10 via-indigo-500/5 to-transparent hover:from-sky-500/20 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Laptop className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      میز کار برنامه‌های کاربردی
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {ownerAccessGranted
                        ? 'ایجاد و مدیریت برنامه‌های دسکتاپ برای همه کاربران'
                        : 'اجرای ابزارها و برنامه‌های ساخته‌شده توسط مالک'}
                    </p>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-sky-500 shrink-0" />
              </button>
            )}

            {/* Global Notifications & In-App Updates Row */}
            {onOpenNotifications && (
              <button
                type="button"
                data-testid="settings-row-notifications-hub"
                onClick={onOpenNotifications}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      اطلاعیه‌ها و به‌روزرسانی‌های برنامه
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      اعلان‌های همگانی مالک و دریافت نسخه جدید
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {unreadBroadcastsCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {toPersianDigits(unreadBroadcastsCount)}
                    </span>
                  )}
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            )}

            {/* Live Support AI + Specialist Row */}
            {onOpenLiveSupport && (
              <button
                type="button"
                data-testid="settings-row-live-support"
                onClick={onOpenLiveSupport}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      پشتیبانی زنده و دستیار هوشمند
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      پاسخ‌گویی ۲۴ ساعته هوش مصنوعی و اتصال به کارشناس
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {supportWaitingCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {toPersianDigits(supportWaitingCount)}
                    </span>
                  )}
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            )}

            {/* Archive Lock PIN/Pattern Configuration Row */}
            {onOpenConfigureArchiveLock && (
              <button
                type="button"
                data-testid="settings-row-archive-lock"
                onClick={onOpenConfigureArchiveLock}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      قفل رمز و الگو برای بایگانی
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {archiveLockLabel}
                    </p>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            )}

            {/* Saved Messages Shortcut Row */}
            <button
              type="button"
              data-testid="settings-row-saved-messages"
              onClick={onOpenSavedMessages}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Bookmark className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    پیام‌های ذخیره‌شده
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    دسترسی سریع به یادداشت‌ها و فایل‌های شخصی در چت
                  </p>
                </div>
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Logout Row */}
            {onLogout && (
              <button
                type="button"
                data-testid="settings-row-logout"
                onClick={() => setShowLogoutConfirm(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-rose-50/70 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400 truncate">
                      خروج از حساب کاربری
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      خروج امن و قفل نشست فعلی
                    </p>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-rose-400 shrink-0" />
              </button>
            )}
          </div>

          {/* Detail Panel */}
          <div className={`${mobileFolderOpen ? 'block' : 'hidden lg:block'} space-y-4 min-w-0`}>
            {/* Mobile Back to Settings List Header */}
            <div className="lg:hidden flex items-center justify-between gap-2">
              <button
                type="button"
                data-testid="settings-mobile-back-btn"
                onClick={() => {
                  setMobileFolderOpen(false);
                  settingsScrollRef.current?.scrollTo({ top: 0 });
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>بازگشت به فهرست تنظیمات</span>
              </button>
              <span className="text-xs font-extrabold text-teal-700 dark:text-teal-300">
                {activeFolderMeta.label}
              </span>
            </div>

            {renderFolderPanel()}
          </div>
        </div>
      </div>

      {/* Quick Identity Edit Modal ("ویرایش اطلاعات حساب کاربری") */}
      {showQuickIdentityModal && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="settings-quick-identity-modal"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              if (handleSaveProfile(e)) {
                setShowQuickIdentityModal(false);
              }
            }}
            className="w-full max-w-md max-h-[86dvh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                ویرایش اطلاعات حساب کاربری
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickIdentityModal(false)}
                aria-label="بستن"
                className="min-h-[32px] min-w-[32px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3.5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام نمایشی
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شماره موبایل (غیرقابل تغییر)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  disabled
                  readOnly
                  data-testid="quick-identity-phone-input"
                  value={phone}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400 tabular-nums cursor-not-allowed"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  شماره موبایل ثبت‌شده قابل تغییر نیست.
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام کاربری (@)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  data-testid="quick-identity-username-input"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (profileSaveError) setProfileSaveError(null);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
                {profileSaveError && (
                  <p
                    role="alert"
                    data-testid="quick-identity-username-error"
                    className="mt-1 text-[11px] font-bold text-rose-600 dark:text-rose-400"
                  >
                    {profileSaveError}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  بیوگرافی
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-teal-600" />
                    <span>تاریخ تولد و محاسبه سن</span>
                  </label>
                  {birthDateDisplayInfo?.age !== null && birthDateDisplayInfo?.age !== undefined && (
                    <span
                      data-testid="quick-identity-computed-age"
                      className="px-2 py-0.5 rounded-lg bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200 text-[11px] font-black tabular-nums"
                    >
                      {toPersianDigits(birthDateDisplayInfo.age)} ساله
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label="روز تولد"
                    data-testid="quick-identity-birth-day"
                    value={parsedDraftBirth.day}
                    onChange={(e) => handleSelectJalaliBirthParts({ day: Number(e.target.value) })}
                    className="min-h-[38px] px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {toPersianDigits(d)}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="ماه تولد"
                    data-testid="quick-identity-birth-month"
                    value={parsedDraftBirth.month}
                    onChange={(e) => handleSelectJalaliBirthParts({ month: Number(e.target.value) })}
                    className="min-h-[38px] px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    {JALALI_MONTHS.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="سال تولد"
                    data-testid="quick-identity-birth-year"
                    value={parsedDraftBirth.year}
                    onChange={(e) => handleSelectJalaliBirthParts({ year: Number(e.target.value) })}
                    className="min-h-[38px] px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    {Array.from(
                      { length: CURRENT_JALALI_DATE.year - 1320 + 1 },
                      (_, i) => CURRENT_JALALI_DATE.year - i
                    ).map((y) => (
                      <option key={y} value={y}>
                        {toPersianDigits(y)}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  data-testid="quick-identity-birthdate-input"
                  value={birthDateLabel}
                  onChange={(e) => setBirthDateLabel(e.target.value)}
                  placeholder="مثلاً آذر ۰۱, ۱۳۷۶ (۲۹ ساله)"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              {savedNotice && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  تغییرات ذخیره شد.
                </p>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                data-testid="quick-identity-back-btn"
                onClick={() => setShowQuickIdentityModal(false)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>بازگشت</span>
              </button>
              <button
                type="submit"
                data-testid="quick-identity-save-btn"
                className="min-h-[42px] px-5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                ذخیره اطلاعات
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Logout Confirmation Dialog ("می‌خوای خارج بشی؟ -> خیر / بله") */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="logout-confirm-modal"
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <LogOut className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                می‌خوای از حساب کاربری خارج بشی؟
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                در صورت خروج، برای دسترسی مجدد به گفتگوها و تنظیمات باید دوباره وارد حساب خود شوید.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                data-testid="logout-cancel-btn"
                onClick={() => setShowLogoutConfirm(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-extrabold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                خیر
              </button>
              <button
                type="button"
                data-testid="logout-confirm-btn"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout?.();
                }}
                className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                بله
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 3-Column Jalali BirthDate Wheel Picker Modal */}
      <JalaliBirthDateWheelModal
        open={showJalaliWheelModal}
        initialLabel={birthDateLabel}
        onClose={() => setShowJalaliWheelModal(false)}
        onSave={(formatted) => {
          setBirthDateLabel(formatted);
          onUpdateProfile({
            ...profile,
            birthDateLabel: formatted,
            showBirthDate: true,
            birthDateVisibility:
              birthDateVisibility === 'nobody' ? 'everyone' : birthDateVisibility,
          });
          setShowJalaliWheelModal(false);
        }}
        onRemove={() => {
          setBirthDateLabel('');
          onUpdateProfile({
            ...profile,
            birthDateLabel: undefined,
            showBirthDate: false,
            birthDateVisibility: 'nobody',
          });
          setShowJalaliWheelModal(false);
        }}
      />

      {/* Upgraded Profile Avatar Lightbox (Zoom + Delete + Save) */}
      {avatarLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="settings-avatar-lightbox"
          onClick={() => {
            setAvatarZoom(1);
            setAvatarLightboxOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.16),#020617_70%)] backdrop-blur-2xl flex flex-col items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg flex flex-col items-center gap-4"
          >
            <div className="w-full rounded-2xl bg-slate-900/80 border border-white/15 backdrop-blur-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-white">
              <div className="min-w-0">
                <p className="text-sm font-extrabold truncate">{profile.name}</p>
                {avatarGallery.length > 0 && (
                  <p className="text-[11px] text-sky-300 tabular-nums">
                    تصویر {toPersianDigits(Math.min(avatarLightboxIndex + 1, avatarGallery.length))} از{' '}
                    {toPersianDigits(avatarGallery.length)}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(avatarGallery[avatarLightboxIndex] || profile.avatarUrl) && (
                  <div className="flex items-center gap-1 rounded-xl bg-white/10 border border-white/15 px-1.5 py-1">
                    <button
                      type="button"
                      data-testid="settings-avatar-zoom-out-btn"
                      onClick={() => setAvatarZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                      aria-label="کوچک‌نمایی"
                      className="w-7 h-7 rounded-lg hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarZoom(1)}
                      className="px-1.5 text-[11px] font-black text-sky-200 tabular-nums cursor-pointer"
                    >
                      {toPersianDigits(Math.round(avatarZoom * 100))}%
                    </button>
                    <button
                      type="button"
                      data-testid="settings-avatar-zoom-in-btn"
                      onClick={() => setAvatarZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                      aria-label="بزرگ‌نمایی"
                      className="w-7 h-7 rounded-lg hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {(avatarGallery[avatarLightboxIndex] || profile.avatarUrl) && (
                  <button
                    type="button"
                    data-testid="settings-avatar-delete-btn"
                    onClick={() => {
                      const target = avatarGallery[avatarLightboxIndex] || profile.avatarUrl;
                      handleRemoveProfilePhoto(target);
                      setAvatarZoom(1);
                      setAvatarLightboxIndex(0);
                      if (avatarGallery.length <= 1) {
                        setAvatarLightboxOpen(false);
                      }
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-200 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>پاک کردن</span>
                  </button>
                )}

                {(avatarGallery[avatarLightboxIndex] || profile.avatarUrl) && (
                  <a
                    href={avatarGallery[avatarLightboxIndex] || profile.avatarUrl}
                    download="rubichat-profile.webp"
                    aria-label="دانلود تصویر پروفایل"
                    className="min-h-[36px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ذخیره</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAvatarZoom(1);
                    setAvatarLightboxOpen(false);
                  }}
                  aria-label="بستن پیش‌نمایش پروفایل"
                  className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              onDoubleClick={() => setAvatarZoom((z) => (z > 1 ? 1 : 2))}
              className="relative w-full aspect-square max-h-[65dvh] rounded-3xl overflow-auto bg-slate-900 border border-white/15 flex items-center justify-center shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            >
              {avatarGallery[avatarLightboxIndex] || profile.avatarUrl ? (
                <img
                  src={avatarGallery[avatarLightboxIndex] || profile.avatarUrl}
                  alt={profile.name}
                  style={{ transform: `scale(${avatarZoom})` }}
                  className="w-full h-full object-contain transition-transform duration-200 origin-center"
                />
              ) : (
                <div
                  className={`w-36 h-36 rounded-full ${activeAccount?.avatarBg || 'bg-teal-600'} text-white text-4xl font-black flex items-center justify-center`}
                >
                  {profile.avatarInitials}
                </div>
              )}

              {avatarGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="تصویر قبلی"
                    onClick={() => {
                      setAvatarZoom(1);
                      setAvatarLightboxIndex((idx) =>
                        (idx - 1 + avatarGallery.length) % avatarGallery.length
                      );
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="تصویر بعدی"
                    onClick={() => {
                      setAvatarZoom(1);
                      setAvatarLightboxIndex((idx) => (idx + 1) % avatarGallery.length);
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
