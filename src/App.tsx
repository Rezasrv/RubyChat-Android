import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  Bell,
  BellRing,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Delete,
  Fingerprint,
  Image as ImageIcon,
  Lock,
  Mic,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AppAccount,
  AppTab,
  ArchiveLockConfig,
  BackupCodeEntry,
  CacheBucket,
  CacheMediaCategory,
  CallRecord,
  Chat,
  ChatAccessLevel,
  ChatFolder,
  ChatKind,
  DeviceGalleryItem,
  DirectoryUser,
  GlobalBroadcastItem,
  GroupMember,
  LinkPreviewData,
  Message,
  ModerationReport,
  OfflineQueuedMessage,
  OwnerMiniApp,
  PersonalFileCategory,
  PersonalFileItem,
  PollData,
  PrivacyAudienceScope,
  ReplyPreview,
  ReportReason,
  RubinoActivityEvent,
  RubinoCategory,
  RubinoPost,
  ScheduleRecurrence,
  SelfDeletedAccountRecord,
  StickerAnimation,
  StickerEffectId,
  Story,
  StoryAudienceScope,
  StoryFontId,
  StoryTopicCategory,
  SupportTicket,
  TerminatedAccountRecord,
  UserProfile,
  VitrinMediaItem,
  VodItem,
  WalletTransaction,
} from './types/rubika';
import {
  INITIAL_ACCOUNTS,
  INITIAL_CACHE_BUCKETS,
  INITIAL_CALLS,
  INITIAL_CHATS,
  INITIAL_DIRECTORY_USERS,
  INITIAL_PERSONAL_FILES,
  INITIAL_PROFILE,
  INITIAL_REPORTS,
  INITIAL_RUBINO_ACTIVITY,
  INITIAL_RUBINO_POSTS,
  INITIAL_STORIES,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_VITRIN_ITEMS,
  INITIAL_VOD_ITEMS,
  INITIAL_WALLET_BALANCE,
  SEED_USER_AUDIT_THREADS,
} from './data/seedData';
import {
  addMessageToChat,
  computeMessageExpireAtMs,
  createDirectoryContact,
  type CreateDirectoryContactInput,
  type CreateDirectoryContactResult,
  deleteMessagesBatchWithMode,
  deleteMessageWithMode,
  editMessageInChat,
  filterChats,
  getCurrentPersianTimeLabel,
  manageChatMember,
  markChatAsRead,
  markOutgoingMessagesAsReadByPeer,
  pinMessageInChat,
  pruneExpiredAutoDeleteMessages,
  toggleArchiveChat,
  toggleMuteChat,
  togglePinChat,
  toggleReactionOnMessage,
  toPersianDigits,
  updateChatDetails,
  updateChatMemberPermissions,
} from './utils/chatLogic';
import {
  deleteOwnerApp,
  getUnreadBroadcastsCount,
  markAppVersionInstalled,
  prependBroadcastItem,
  resolveEffectiveInstalledVersion,
  upsertOwnerApp,
} from './utils/ownerAppsLogic';
import { closePollInChat, voteOnPoll } from './utils/pollLogic';
import {
  blockAdminSuspiciousMemberOrMessage,
  broadcastToOfficialChannels,
  buildContactJoinNotification,
  buildUserAuditConversations,
  createModerationReport,
  enrollInOfficialChannels,
  isAppOwner,
  issueAccountDeletionSupportCode,
  isUserCurrentlyBanned,
  logoutSessionPreserveData,
  normalizeUsername,
  permanentlyTerminateAccount,
  resolveModerationReport,
  verifyAndSelfDeleteAccount,
} from './utils/moderationLogic';
import { appendSecurityEvent } from './utils/securityLogic';
import { extractFirstUrl, fetchRichLinkPreview, resolveLinkPreview } from './utils/linkPreviewLogic';
import {
  clearAllCacheBuckets,
  clearCacheByCategory,
  clearOldMediaCaches,
  clearPersonalFilesByCategory,
  clearSingleCacheBucket,
  deletePersonalFileById,
} from './utils/storageLogic';
import {
  DEFAULT_ARCHIVE_LOCK_CONFIG,
  verifyAppLockCredentials,
} from './utils/archiveLockLogic';
import {
  appendSupportMessage,
  escalateTicketToSpecialist,
  filterOwnerVisibleTickets,
  getOrCreateUserSupportTicket,
  markTicketReadByRole,
  setSupportTicketStatusBySpecialist,
} from './utils/supportLogic';
import { getUiFontCss } from './utils/fontLogic';
import { verifyDeviceBiometric } from './utils/biometricLogic';
import { realtimeClient } from './utils/realtimeClient';
import {
  applyRemotePostLike,
  applyRemoteStoryView,
  applyServerPresenceSnapshot,
  buildCanonicalDirectChatId,
  mergeIncomingChatMessage,
  mergeIncomingPosts,
  mergeIncomingStories,
  upsertIncomingReport,
  upsertIncomingSupportTicket,
} from './utils/realtimeSync';
import { uploadMediaDataUrlToServer } from './utils/mediaUpload';
import {
  addCommentToPost,
  formatCallDuration,
  markAllRubinoActivityRead,
  prependRubinoActivityEvent,
  toggleLikePost,
  toggleSavePost,
  type WalletOperationInput,
} from './utils/superAppLogic';
import {
  deliverDueScheduledMessages,
  deliverScheduledMessageNow,
  formatTimeLabelFromMs,
  setChatDraft,
} from './utils/messageEnhancementsLogic';
import {
  joinPublicChatBySlug,
  parseRubiChatQrPayload,
} from './utils/qrLogic';
import {
  createTimedStory,
  filterActiveStories,
  recordStoryView,
  STORY_TTL_MS,
  voteOnStoryPoll,
} from './utils/storyLogic';
import { extractHashtags, syncRubinoPostsToVitrin } from './utils/vitrinLogic';
import { normalizePremiumBadgeIcon } from './utils/premiumLogic';
import { sanitizeLegacyAccountStats } from './utils/rubinoProfileLogic';
import type { SupportAssistantMode } from './utils/supportAiFallback';
import {
  playMessageReceivedSound,
  playMessageSentSound,
  playVoiceSentSound,
} from './utils/soundEffects';
import {
  DEVICE_PERMISSION_ITEMS,
  hasUnrequestedPermissions,
  loadSavedDevicePermissions,
  requestRealDevicePermission,
  saveDevicePermissions,
  syncBrowserPermissionStatuses,
  type DevicePermissionKey,
  type DevicePermissionsState,
} from './utils/permissionsLogic';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  signInWithGooglePopup,
  signOutFirebase,
  testConnection,
} from './firebase';
import {
  createCloudModerationReport,
  createCloudRubinoPost,
  createCloudStory,
  deleteCloudStory,
  subscribePublicDirectory,
  syncUserProfileToFirestore,
  upsertCloudChatThread,
  upsertCloudSupportTicket,
  writeCloudChatMessage,
} from './utils/firestoreService';
import { NavRail } from './components/NavRail';
import { ChatListPane } from './components/ChatListPane';
import { ChatThreadPane, type GroupChannelInfoSection } from './components/ChatThreadPane';
import { AddStoryModal, StoryViewerModal } from './components/StoryViewerModal';
import { NewChatModal } from './components/NewChatModal';
import { ForwardModal } from './components/ForwardModal';
import { RubinoFeed } from './components/RubinoFeed';
import { ServicesHub } from './components/ServicesHub';
import { CallsView } from './components/CallsView';
import { ActiveCallOverlay } from './components/ActiveCallOverlay';
import { SettingsView } from './components/SettingsView';
import { GroupChannelInfoModal } from './components/GroupChannelInfoModal';
import { AuthAccountModal } from './components/AuthAccountModal';
import { RubinoGlobalSearchModal } from './components/RubinoUserCards';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ArchiveLockModal } from './components/ArchiveLockModal';
import { LiveSupportModal } from './components/LiveSupportModal';
import { AppIntroOverlay } from './components/AppIntroOverlay';
import { AchaemenidPresentationOverlay } from './components/AchaemenidPresentationOverlay';
import { OwnerDesktopWorkspaceModal } from './components/OwnerDesktopWorkspaceModal';
import { GlobalNotificationsModal } from './components/GlobalNotificationsModal';
import { DayNightSwitch } from './components/DayNightSwitch';

const OwnerDashboardModal = React.lazy(() =>
  import('./components/OwnerDashboardModal').then((m) => ({
    default: m.OwnerDashboardModal,
  }))
);

const STORAGE_KEY = 'rubichat_state_v3';

const DEFAULT_DEVICE_GALLERY: DeviceGalleryItem[] = [];

interface PersistedState {
  chats: Chat[];
  stories: Story[];
  posts: RubinoPost[];
  walletBalance: number;
  transactions: WalletTransaction[];
  vodItems: VodItem[];
  calls: CallRecord[];
  profile: UserProfile;
  accounts: AppAccount[];
  activeAccountId: string;
  directoryUsers: DirectoryUser[];
  reports: ModerationReport[];
  cacheBuckets: CacheBucket[];
  personalFiles?: PersonalFileItem[];
  vitrinItems?: VitrinMediaItem[];
  archiveLock?: ArchiveLockConfig;
  supportTickets?: SupportTicket[];
  blockedUsernames?: string[];
  isDark: boolean;
  isLoggedOut?: boolean;
  activeChatId: string | null;
  drafts?: Record<string, string>;
  deviceGalleryItems?: DeviceGalleryItem[];
  terminatedAccounts?: TerminatedAccountRecord[];
  selfDeletedAccounts?: SelfDeletedAccountRecord[];
  rubinoActivity?: RubinoActivityEvent[];
  offlineQueue?: OfflineQueuedMessage[];
}

function isAutostartBypassRequested(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

function safeWriteStorage(payload: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    try {
      const compactGallery = (payload.deviceGalleryItems ?? []).filter(
        (item) => !(item.url.startsWith('data:video/') && item.url.length > 150000)
      );
      const compactChats = payload.chats.map((c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.videoUrl && m.videoUrl.startsWith('data:video/') && m.videoUrl.length > 250000
            ? { ...m, videoUrl: undefined }
            : m
        ),
      }));
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...payload,
          deviceGalleryItems: compactGallery,
          chats: compactChats,
        })
      );
    } catch {
      // Ignore unrecoverable storage quota errors cleanly
    }
  }
}

function loadInitialState(): PersistedState {
  const autostart = isAutostartBypassRequested();
  const isLegacySeededChatId = (id: string) =>
    ['chat-sara', 'chat-group-dev', 'chat-channel-news', 'chat-niloofar', 'chat-channel-cinema'].includes(
      id
    );
  const isLegacySeededPostId = (id: string) => /^post-[1-5]$/.test(id);
  const isLegacySeededStoryId = (id: string) => /^(?:st-me|st-[1-4])$/.test(id);
  const isLegacySeededDirId = (id: string) =>
    /^dir-(?:[1-9]\d?|sara|niloofar|ali|mina|amir|maryam)$/.test(id);
  const isLegacySeededVitrinId = (id: string) =>
    /^vit-(?:[1-9]|10)$/.test(id) || /^vit-post-post-[1-5]$/.test(id);

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed && Array.isArray(parsed.chats) && parsed.profile) {
        const filteredAccounts = Array.isArray(parsed.accounts)
          ? parsed.accounts.filter((a) => a.id !== 'acc-main')
          : [];
        const rawAccountsList = filteredAccounts.length > 0 ? filteredAccounts : INITIAL_ACCOUNTS;
        const accountsList = rawAccountsList.map((a) => {
          const fixedPin =
            a.id === 'acc-owner' && a.twoFactorPin === '739412'
              ? { ...a, twoFactorPin: '7394' }
              : a;
          return sanitizeLegacyAccountStats(fixedPin);
        });
        const loggedOut = autostart ? false : Boolean(parsed.isLoggedOut);
        const resolvedActiveCandidate =
          parsed.activeAccountId && accountsList.some((a) => a.id === parsed.activeAccountId)
            ? parsed.activeAccountId
            : accountsList[0]?.id || INITIAL_ACCOUNTS[0].id;
        const activeId = loggedOut ? '' : resolvedActiveCandidate;
        const activeAcc = accountsList.find((a) => a.id === activeId);
        const sanitizedProfile: UserProfile = {
          ...INITIAL_PROFILE,
          ...parsed.profile,
          twoFactorPin:
            parsed.profile.twoFactorPin === '739412'
              ? '7394'
              : parsed.profile.twoFactorPin,
          isOwner: activeAcc
            ? isAppOwner({ ...activeAcc, isOwner: Boolean(activeAcc.isOwner) })
            : false,
          premiumBadgeIcon: normalizePremiumBadgeIcon(parsed.profile.premiumBadgeIcon),
          installedAppVersion: resolveEffectiveInstalledVersion(
            parsed.profile.installedAppVersion
          ),
          avatarUrl: parsed.profile.avatarUrl ?? activeAcc?.avatarUrl,
          rubinoAvatarUrl: parsed.profile.rubinoAvatarUrl ?? activeAcc?.rubinoAvatarUrl,
          rubinoAvatarGallery:
            parsed.profile.rubinoAvatarGallery ?? activeAcc?.rubinoAvatarGallery,
        };
        const selfDeletedList = Array.isArray(parsed.selfDeletedAccounts)
          ? parsed.selfDeletedAccounts
          : [];
        const selfDeletedUsernames = new Set(
          selfDeletedList.map((s) => normalizeUsername(s.username))
        );
        const cleanedChats = parsed.chats.filter((c) => !isLegacySeededChatId(c.id));
        const ensuredChats = cleanedChats.some((c) => c.id === 'chat-saved')
          ? cleanedChats
          : [INITIAL_CHATS[0], ...cleanedChats];
        const sanitizedStories = (parsed.stories ?? INITIAL_STORIES)
          .filter((st) => !isLegacySeededStoryId(st.id))
          .map((st) => ({
            ...st,
            audienceScope:
              st.audienceScope === 'followers' ? ('followers' as const) : ('all' as const),
          }));
        const sanitizedDirectoryUsers = (parsed.directoryUsers ?? INITIAL_DIRECTORY_USERS)
          .filter((u) => !isLegacySeededDirId(u.id))
          .map((u) => ({
            ...u,
            isDeletedByUser:
              Boolean(u.isDeletedByUser) ||
              selfDeletedUsernames.has(normalizeUsername(u.username)),
          }));
        const fallbackActiveChatId =
          ensuredChats.find((c) => c.id === parsed.activeChatId)?.id ??
          ensuredChats.find((c) => c.id === 'chat-saved')?.id ??
          ensuredChats[0]?.id ??
          null;

        return {
          chats: ensuredChats,
          stories: filterActiveStories(sanitizedStories),
          posts: (parsed.posts ?? INITIAL_RUBINO_POSTS).filter(
            (p) => !isLegacySeededPostId(p.id)
          ),
          walletBalance:
            typeof parsed.walletBalance === 'number'
              ? parsed.walletBalance
              : INITIAL_WALLET_BALANCE,
          transactions: (parsed.transactions ?? INITIAL_TRANSACTIONS).filter(
            (t) => !/^tx-[1-3]$/.test(t.id)
          ),
          vodItems: (parsed.vodItems ?? INITIAL_VOD_ITEMS).filter(
            (v) => !/^vod-[1-3]$/.test(v.id)
          ),
          calls: (parsed.calls ?? INITIAL_CALLS).filter((c) => !/^call-[1-3]$/.test(c.id)),
          profile: sanitizedProfile,
          accounts: accountsList,
          activeAccountId: activeId,
          directoryUsers: sanitizedDirectoryUsers,
          reports: (parsed.reports ?? INITIAL_REPORTS).filter(
            (r) => !r.id.startsWith('rep-seed-')
          ),
          cacheBuckets:
            Array.isArray(parsed.cacheBuckets) && parsed.cacheBuckets.length > 0
              ? parsed.cacheBuckets
              : INITIAL_CACHE_BUCKETS,
          personalFiles: Array.isArray(parsed.personalFiles)
            ? parsed.personalFiles.filter((f) => !/^pf-[1-7]$/.test(f.id))
            : INITIAL_PERSONAL_FILES,
          vitrinItems: Array.isArray(parsed.vitrinItems)
            ? parsed.vitrinItems.filter((item) => !isLegacySeededVitrinId(item.id))
            : INITIAL_VITRIN_ITEMS,
          archiveLock: parsed.archiveLock ?? DEFAULT_ARCHIVE_LOCK_CONFIG,
          supportTickets: Array.isArray(parsed.supportTickets)
            ? parsed.supportTickets.filter((t) => t.id !== 'sup-sara-1')
            : INITIAL_SUPPORT_TICKETS,
          blockedUsernames: Array.isArray(parsed.blockedUsernames)
            ? parsed.blockedUsernames
            : [],
          isDark: Boolean(parsed.isDark),
          isLoggedOut: loggedOut,
          activeChatId: loggedOut ? null : fallbackActiveChatId,
          drafts: (() => {
            try {
              const rawDrafts = localStorage.getItem('rubichat_drafts_v1');
              if (rawDrafts) return JSON.parse(rawDrafts) as Record<string, string>;
            } catch {
              // ignore
            }
            return parsed.drafts ?? {};
          })(),
          deviceGalleryItems: Array.isArray(parsed.deviceGalleryItems)
            ? parsed.deviceGalleryItems.filter(
                (item) =>
                  !item.id.startsWith('seed-img-') &&
                  !item.id.startsWith('seed-vid-') &&
                  !item.url.startsWith('blob:')
              )
            : DEFAULT_DEVICE_GALLERY,
          terminatedAccounts: Array.isArray(parsed.terminatedAccounts)
            ? parsed.terminatedAccounts
            : [],
          selfDeletedAccounts: selfDeletedList,
          rubinoActivity: Array.isArray(parsed.rubinoActivity)
            ? parsed.rubinoActivity.filter((a) => !a.id.startsWith('act-seed-'))
            : INITIAL_RUBINO_ACTIVITY,
          offlineQueue: Array.isArray(parsed.offlineQueue) ? parsed.offlineQueue : [],
        };
      }
    }
  } catch {
    // Fallback to initial seed state
  }
  // Fresh install: start logged out with registration screen first (unless ?autostart=1)
  return {
    chats: INITIAL_CHATS,
    stories: filterActiveStories(INITIAL_STORIES),
    posts: INITIAL_RUBINO_POSTS,
    walletBalance: INITIAL_WALLET_BALANCE,
    transactions: INITIAL_TRANSACTIONS,
    vodItems: INITIAL_VOD_ITEMS,
    calls: INITIAL_CALLS,
    profile: autostart
      ? {
          ...INITIAL_PROFILE,
          installedAppVersion: resolveEffectiveInstalledVersion(
            INITIAL_PROFILE.installedAppVersion
          ),
        }
      : {
          ...INITIAL_PROFILE,
          isOwner: false,
          installedAppVersion: resolveEffectiveInstalledVersion(
            INITIAL_PROFILE.installedAppVersion
          ),
        },
    accounts: INITIAL_ACCOUNTS,
    activeAccountId: autostart ? INITIAL_ACCOUNTS[0].id : '',
    directoryUsers: INITIAL_DIRECTORY_USERS,
    reports: INITIAL_REPORTS,
    cacheBuckets: INITIAL_CACHE_BUCKETS,
    personalFiles: INITIAL_PERSONAL_FILES,
    vitrinItems: INITIAL_VITRIN_ITEMS,
    archiveLock: DEFAULT_ARCHIVE_LOCK_CONFIG,
    supportTickets: INITIAL_SUPPORT_TICKETS,
    blockedUsernames: [],
    isDark: false,
    isLoggedOut: !autostart,
    activeChatId: autostart ? INITIAL_CHATS[0]?.id ?? null : null,
    drafts: {},
    deviceGalleryItems: DEFAULT_DEVICE_GALLERY,
    terminatedAccounts: [],
    selfDeletedAccounts: [],
    rubinoActivity: INITIAL_RUBINO_ACTIVITY,
    offlineQueue: [],
  };
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [chats, setChats] = useState<Chat[]>(initial.chats);
  const [stories, setStories] = useState<Story[]>(initial.stories);
  const [posts, setPosts] = useState<RubinoPost[]>(initial.posts);
  const [walletBalance, setWalletBalance] = useState<number>(initial.walletBalance);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(initial.transactions);
  const [vodItems, setVodItems] = useState<VodItem[]>(initial.vodItems);
  const [calls, setCalls] = useState<CallRecord[]>(initial.calls);
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [accounts, setAccounts] = useState<AppAccount[]>(initial.accounts);
  const [activeAccountId, setActiveAccountId] = useState<string>(initial.activeAccountId);
  const [directoryUsers, setDirectoryUsers] = useState<DirectoryUser[]>(initial.directoryUsers);
  const [reports, setReports] = useState<ModerationReport[]>(initial.reports);
  const [cacheBuckets, setCacheBuckets] = useState<CacheBucket[]>(initial.cacheBuckets);
  const [personalFiles, setPersonalFiles] = useState<PersonalFileItem[]>(
    initial.personalFiles ?? INITIAL_PERSONAL_FILES
  );
  const [vitrinItems, setVitrinItems] = useState<VitrinMediaItem[]>(
    initial.vitrinItems ?? INITIAL_VITRIN_ITEMS
  );
  const [archiveLock, setArchiveLock] = useState<ArchiveLockConfig>(
    initial.archiveLock ?? DEFAULT_ARCHIVE_LOCK_CONFIG
  );
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(
    initial.supportTickets ?? INITIAL_SUPPORT_TICKETS
  );
  const [blockedUsernames, setBlockedUsernames] = useState<string[]>(
    initial.blockedUsernames ?? []
  );
  const [isDark, setIsDark] = useState<boolean>(Boolean(initial.isDark));
  const [isLoggedOut, setIsLoggedOut] = useState<boolean>(Boolean(initial.isLoggedOut));

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [isDark]);
  const [introCompleted, setIntroCompleted] = useState<boolean>(() => isAutostartBypassRequested());
  const [presentationCompleted, setPresentationCompleted] = useState<boolean>(() =>
    isAutostartBypassRequested()
  );
  const [devicePermissions, setDevicePermissions] = useState<DevicePermissionsState>(() =>
    loadSavedDevicePermissions()
  );
  const [hasCompletedPermissionsOnboarding, setHasCompletedPermissionsOnboarding] = useState<boolean>(
    () => {
      try {
        return localStorage.getItem('rubichat_perm_onboarded_v1') === '1';
      } catch {
        return false;
      }
    }
  );
  const [permissionsRequestingAll, setPermissionsRequestingAll] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>(initial.drafts ?? {});
  const [deviceGalleryItems, setDeviceGalleryItems] = useState<DeviceGalleryItem[]>(
    initial.deviceGalleryItems ?? DEFAULT_DEVICE_GALLERY
  );
  const [terminatedAccounts, setTerminatedAccounts] = useState<TerminatedAccountRecord[]>(
    initial.terminatedAccounts ?? []
  );
  const [selfDeletedAccounts, setSelfDeletedAccounts] = useState<SelfDeletedAccountRecord[]>(
    initial.selfDeletedAccounts ?? []
  );
  const [pendingDeletionCode, setPendingDeletionCode] = useState<string | null>(null);
  const [rubinoActivity, setRubinoActivity] = useState<RubinoActivityEvent[]>(
    initial.rubinoActivity ?? INITIAL_RUBINO_ACTIVITY
  );
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedMessage[]>(
    initial.offlineQueue ?? []
  );

  const [activeTab, setActiveTab] = useState<AppTab>('chats');
  const [folder, setFolder] = useState<ChatFolder>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChatId, setActiveChatId] = useState<string | null>(initial.activeChatId);
  const [ownerInspectChatId, setOwnerInspectChatId] = useState<string | null>(null);
  const [ownerInspectTarget, setOwnerInspectTarget] = useState<{
    name: string;
    username: string;
    phone?: string;
  } | null>(null);
  const [selectedInspectThreadId, setSelectedInspectThreadId] = useState<string | null>(null);
  const [impersonatedFromOwnerId, setImpersonatedFromOwnerId] = useState<string | null>(null);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [typingChatId, setTypingChatId] = useState<string | null>(null);

  const [archiveLockModal, setArchiveLockModal] = useState<{
    open: boolean;
    mode: 'unlock' | 'configure';
  }>({ open: false, mode: 'unlock' });
  const [isArchiveUnlockedSession, setIsArchiveUnlockedSession] = useState(false);
  const [showLiveSupportModal, setShowLiveSupportModal] = useState(false);
  const [ownerApps, setOwnerApps] = useState<OwnerMiniApp[]>([]);
  const [broadcasts, setBroadcasts] = useState<GlobalBroadcastItem[]>([]);
  const [registeredPhones, setRegisteredPhones] = useState<string[]>(['09023542281']);
  const [latestAppVersion, setLatestAppVersion] = useState<string>('8.0.0');
  const [seenBroadcastIds, setSeenBroadcastIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rubichat_seen_broadcasts_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [desktopWorkspaceOpen, setDesktopWorkspaceOpen] = useState(false);
  const [notificationsBellOpen, setNotificationsBellOpen] = useState(false);

  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [showAddStoryModal, setShowAddStoryModal] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatInitialMode, setNewChatInitialMode] = useState<'directory' | 'group' | 'channel'>('directory');
  const [showRubinoSearch, setShowRubinoSearch] = useState(false);
  const [showOwnerDashboard, setShowOwnerDashboard] = useState(false);
  const [infoModalState, setInfoModalState] = useState<{
    chatId: string;
    section?: GroupChannelInfoSection;
  } | null>(null);
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    mode: 'login' | 'register' | 'verify_switch';
    targetAccount?: AppAccount | null;
  }>(() => ({
    open: Boolean(initial.isLoggedOut),
    mode: initial.isLoggedOut
      ? (() => {
          try {
            return localStorage.getItem(STORAGE_KEY) ? 'login' : 'register';
          } catch {
            return 'register';
          }
        })()
      : 'register',
  }));

  const [contactJoinBanner, setContactJoinBanner] = useState<string | null>(null);

  const [forwardPayload, setForwardPayload] = useState<{
    previewLabel: string;
    message?: Message;
    messages?: Message[];
    post?: RubinoPost;
  } | null>(null);
  const [activeCall, setActiveCall] = useState<{ chat: Chat; callType: 'voice' | 'video' } | null>(null);
  const [rubinoTargetHandle, setRubinoTargetHandle] = useState<string | null>(null);
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => Boolean(initial.profile.appLockEnabled));
  const [lockPinInput, setLockPinInput] = useState('');
  const [lockPatternInput, setLockPatternInput] = useState<number[]>([]);
  const [lockError, setLockError] = useState<string | null>(null);
  const [biometricUnlocking, setBiometricUnlocking] = useState(false);
  const [lockNowMs, setLockNowMs] = useState<number>(() => Date.now());
  const [copiedOwnerUsername, setCopiedOwnerUsername] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [cloudConnected, setCloudConnected] = useState<boolean>(false);

  const [callConnected, setCallConnected] = useState(false);
  const [callPeerOnline, setCallPeerOnline] = useState<boolean | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    callId: string;
    chatId: string;
    fromUsername: string;
    fromName: string;
    callType: 'voice' | 'video';
  } | null>(null);

  const chatsRef = useRef(chats);
  const directoryUsersRef = useRef(directoryUsers);
  const profileRef = useRef(profile);
  const activeAccountRef = useRef(activeAccountId);
  const activeChatIdRef = useRef(activeChatId);
  const offlineQueueRef = useRef(offlineQueue);
  const activeCallRef = useRef<{ chat: Chat; callType: 'voice' | 'video'; callId?: string } | null>(null);
  const typingClearTimerRef = useRef<number | null>(null);
  const typingEmitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  useEffect(() => {
    directoryUsersRef.current = directoryUsers;
  }, [directoryUsers]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    activeAccountRef.current = activeAccountId;
  }, [activeAccountId]);

  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  useEffect(() => {
    offlineQueueRef.current = offlineQueue;
  }, [offlineQueue]);

  useEffect(() => {
    try {
      localStorage.setItem('rubichat_seen_broadcasts_v1', JSON.stringify(seenBroadcastIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [seenBroadcastIds]);

  // Subscribe to Firebase Auth & verify Cloud Firestore connectivity
  useEffect(() => {
    void testConnection().then((ok) => setCloudConnected(ok));
    let unsubDirectory: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      if (unsubDirectory) {
        unsubDirectory();
        unsubDirectory = null;
      }
      if (fbUser && fbUser.emailVerified) {
        void syncUserProfileToFirestore(
          fbUser,
          profileRef.current,
          walletBalance,
          blockedUsernames
        ).catch(() => {});
        unsubDirectory = subscribePublicDirectory(fbUser, (cloudUsers) => {
          setDirectoryUsers((prev) => {
            const byHandle = new Map(prev.map((u) => [normalizeUsername(u.username), u]));
            for (const cu of cloudUsers) {
              const key = normalizeUsername(cu.username);
              if (!key) continue;
              const existing = byHandle.get(key);
              if (existing?.isDeletedByUser) continue;
              byHandle.set(key, existing ? { ...existing, ...cu, isFollowing: existing.isFollowing } : cu);
            }
            return Array.from(byHandle.values());
          });
        });
      }
    });
    return () => {
      unsubAuth();
      if (unsubDirectory) unsubDirectory();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connect real-time WebSocket engine and hydrate online server snapshot when authenticated
  useEffect(() => {
    if (isLoggedOut || !activeAccountId) {
      realtimeClient.disconnect();
      return;
    }
    realtimeClient.connect({
      userId: activeAccountId,
      username: profile.username,
      name: profile.name,
    });

    // Register current active profile in online directory DB
    void fetch('/api/directory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: {
          id: activeAccountId,
          name: profile.name,
          username: profile.username,
          phone: profile.phone,
          avatarInitials: profile.avatarInitials,
          avatarBg: activeAccount.avatarBg || 'bg-teal-600',
          avatarUrl: profile.avatarUrl,
          isOnline: true,
          isFollowing: false,
          followersCount: activeAccount.followersCount ?? 0,
          bio: profile.bio,
          birthDateLabel: profile.birthDateLabel,
          showBirthDate: profile.showBirthDate,
          birthDateVisibility: profile.birthDateVisibility ?? 'everyone',
          isPrivateRubino: profile.isPrivateRubino,
          disableIncomingMessages: profile.disableIncomingMessages,
          isPremium: Boolean(profile.isPremium),
        },
      }),
    }).catch(() => {});

    let cancelled = false;
    void fetch('/api/state/sync')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !data.ok) return;
        const onlineUsernames = Array.isArray(data.onlineUsernames)
          ? (data.onlineUsernames as string[])
          : [];
        const lastSeenByUsername =
          data.lastSeenByUsername && typeof data.lastSeenByUsername === 'object'
            ? (data.lastSeenByUsername as Record<string, string>)
            : {};
        if (Array.isArray(data.directoryUsers) && data.directoryUsers.length > 0) {
          setDirectoryUsers((prev) => {
            const selfDeletedSet = new Set(selfDeletedAccounts.map((s) => normalizeUsername(s.username)));
            const byHandle = new Map(prev.map((u) => [normalizeUsername(u.username), u]));
            for (const remote of data.directoryUsers as DirectoryUser[]) {
              const norm = normalizeUsername(remote.username);
              if (!norm || norm === normalizeUsername(profileRef.current.username)) continue;
              if (selfDeletedSet.has(norm) || remote.isDeletedByUser) continue;
              const existing = byHandle.get(norm);
              byHandle.set(norm, existing ? { ...existing, ...remote, isFollowing: existing.isFollowing } : remote);
            }
            return applyServerPresenceSnapshot(
              chatsRef.current,
              Array.from(byHandle.values()),
              onlineUsernames,
              lastSeenByUsername
            ).directoryUsers;
          });
        } else {
          setDirectoryUsers((prev) =>
            applyServerPresenceSnapshot(chatsRef.current, prev, onlineUsernames, lastSeenByUsername).directoryUsers
          );
        }
        setChats((prev) =>
          applyServerPresenceSnapshot(prev, directoryUsersRef.current, onlineUsernames, lastSeenByUsername).chats
        );
        if (Array.isArray(data.calls) && data.calls.length > 0) {
          setCalls((prev) => {
            const seen = new Set(prev.map((c) => c.id));
            const merged = [...prev];
            for (const c of data.calls as CallRecord[]) {
              if (c && typeof c.id === 'string' && !seen.has(c.id)) {
                seen.add(c.id);
                merged.push(c);
              }
            }
            return merged;
          });
        }
        if (data.chatMessages && typeof data.chatMessages === 'object') {
          setChats((prev) => {
            let next = prev;
            for (const [cid, msgs] of Object.entries(data.chatMessages as Record<string, Message[]>)) {
              if (!Array.isArray(msgs)) continue;
              for (const m of msgs) {
                next = mergeIncomingChatMessage(next, cid, m, profileRef.current.username);
              }
            }
            return next;
          });
        }
        if (Array.isArray(data.posts) && data.posts.length > 0) {
          setPosts((prev) => mergeIncomingPosts(prev, data.posts as RubinoPost[]));
        }
        if (Array.isArray(data.stories) && data.stories.length > 0) {
          const normalizedStories = (data.stories as Story[]).map((st) => {
            const isMine =
              st.authorId === activeAccountRef.current ||
              st.authorName === profileRef.current.name;
            return { ...st, isMe: isMine };
          });
          setStories((prev) => filterActiveStories(mergeIncomingStories(prev, normalizedStories)));
        }
        if (Array.isArray(data.supportTickets) && data.supportTickets.length > 0) {
          setSupportTickets((prev) => {
            let next = prev;
            for (const t of data.supportTickets as SupportTicket[]) {
              next = upsertIncomingSupportTicket(next, t);
            }
            return next;
          });
        }
        if (Array.isArray(data.reports) && data.reports.length > 0) {
          setReports((prev) => {
            let next = prev;
            for (const r of data.reports as ModerationReport[]) {
              next = upsertIncomingReport(next, r);
            }
            return next;
          });
        }
        if (Array.isArray(data.ownerApps)) {
          setOwnerApps(data.ownerApps as OwnerMiniApp[]);
        }
        if (Array.isArray(data.broadcasts)) {
          setBroadcasts(data.broadcasts as GlobalBroadcastItem[]);
        }
        if (Array.isArray(data.registeredPhones)) {
          setRegisteredPhones(data.registeredPhones as string[]);
        }
        if (typeof data.latestAppVersion === 'string' && data.latestAppVersion.trim()) {
          setLatestAppVersion(data.latestAppVersion.trim());
        }
      })
      .catch(() => {
        // Ignore offline hydration error; WebSocket reconnect handles live state
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedOut, activeAccountId, profile.username, profile.name]);

  useEffect(() => {
    const unsub = realtimeClient.subscribe((event) => {
      const type = typeof event.type === 'string' ? event.type : '';
      if (!type) return;

      if (type === 'server:init' || type === 'presence:snapshot') {
        const onlineUsernames = Array.isArray(event.onlineUsernames)
          ? (event.onlineUsernames as string[])
          : [];
        const lastSeenByUsername =
          event.lastSeenByUsername && typeof event.lastSeenByUsername === 'object'
            ? (event.lastSeenByUsername as Record<string, string>)
            : {};
        setChats((prev) =>
          applyServerPresenceSnapshot(prev, directoryUsersRef.current, onlineUsernames, lastSeenByUsername).chats
        );
        setDirectoryUsers((prev) =>
          applyServerPresenceSnapshot(chatsRef.current, prev, onlineUsernames, lastSeenByUsername).directoryUsers
        );

        if (type === 'server:init') {
          const remoteChatMsgs = event.chatMessages as Record<string, Message[]> | undefined;
          if (remoteChatMsgs && typeof remoteChatMsgs === 'object') {
            setChats((prev) => {
              let next = prev;
              for (const [cid, msgs] of Object.entries(remoteChatMsgs)) {
                if (!Array.isArray(msgs)) continue;
                for (const m of msgs) {
                  next = mergeIncomingChatMessage(next, cid, m, profileRef.current.username);
                }
              }
              return next;
            });
          }
          if (Array.isArray(event.posts) && event.posts.length > 0) {
            setPosts((prev) => mergeIncomingPosts(prev, event.posts as RubinoPost[]));
          }
          if (Array.isArray(event.stories) && event.stories.length > 0) {
            const normalizedStories = (event.stories as Story[]).map((st) => {
              const isMine =
                st.authorId === activeAccountRef.current ||
                st.authorName === profileRef.current.name;
              return { ...st, isMe: isMine };
            });
            setStories((prev) => {
              const merged = filterActiveStories(mergeIncomingStories(prev, normalizedStories));
              const own = merged.filter((s) => s.isMe);
              if (own.length <= 1) return merged;
              const newestOwn = own.reduce((a, b) =>
                (b.createdAtMs ?? 0) >= (a.createdAtMs ?? 0) ? b : a
              );
              return merged.filter((s) => !s.isMe || s.id === newestOwn.id);
            });
          }
          if (Array.isArray(event.directoryUsers) && event.directoryUsers.length > 0) {
            setDirectoryUsers((prev) => {
              const byHandle = new Map(prev.map((u) => [normalizeUsername(u.username), u]));
              for (const remote of event.directoryUsers as DirectoryUser[]) {
                const norm = normalizeUsername(remote.username);
                if (!norm || norm === normalizeUsername(profileRef.current.username)) continue;
                const existing = byHandle.get(norm);
                if (existing?.isDeletedByUser || remote.isDeletedByUser) continue;
                byHandle.set(norm, existing ? { ...existing, ...remote, isFollowing: existing.isFollowing } : remote);
              }
              return Array.from(byHandle.values());
            });
          }
          if (Array.isArray(event.calls) && event.calls.length > 0) {
            setCalls((prev) => {
              const seen = new Set(prev.map((c) => c.id));
              const merged = [...prev];
              for (const c of event.calls as CallRecord[]) {
                if (c && typeof c.id === 'string' && !seen.has(c.id)) {
                  seen.add(c.id);
                  merged.push(c);
                }
              }
              return merged;
            });
          }
          if (Array.isArray(event.supportTickets) && event.supportTickets.length > 0) {
            setSupportTickets((prev) => {
              let next = prev;
              for (const t of event.supportTickets as SupportTicket[]) {
                next = upsertIncomingSupportTicket(next, t);
              }
              return next;
            });
          }
          if (Array.isArray(event.reports) && event.reports.length > 0) {
            setReports((prev) => {
              let next = prev;
              for (const r of event.reports as ModerationReport[]) {
                next = upsertIncomingReport(next, r);
              }
              return next;
            });
          }
          if (Array.isArray(event.ownerApps)) {
            setOwnerApps(event.ownerApps as OwnerMiniApp[]);
          }
          if (Array.isArray(event.broadcasts)) {
            setBroadcasts(event.broadcasts as GlobalBroadcastItem[]);
          }
          if (Array.isArray(event.registeredPhones)) {
            setRegisteredPhones(event.registeredPhones as string[]);
          }
          if (typeof event.latestAppVersion === 'string' && event.latestAppVersion.trim()) {
            setLatestAppVersion(event.latestAppVersion.trim());
          }
        }
        return;
      }

      if (type === 'directory:upsert' && event.user) {
        const remote = event.user as DirectoryUser;
        const norm = normalizeUsername(remote.username);
        if (norm && norm !== normalizeUsername(profileRef.current.username)) {
          setDirectoryUsers((prev) => {
            const idx = prev.findIndex((u) => normalizeUsername(u.username) === norm);
            if (idx >= 0) {
              return prev.map((u, i) => (i === idx ? { ...u, ...remote, isFollowing: u.isFollowing } : u));
            }
            return [remote, ...prev];
          });
        }
        return;
      }

      if (type === 'call:record' && event.call) {
        const c = event.call as CallRecord;
        if (c && typeof c.id === 'string') {
          setCalls((prev) => (prev.some((x) => x.id === c.id) ? prev : [c, ...prev]));
        }
        return;
      }

      if (type === 'chat:typing') {
        const cid = typeof event.chatId === 'string' ? event.chatId : '';
        const senderHandle = typeof event.username === 'string' ? event.username.toLowerCase() : '';
        const myHandle = profileRef.current.username.trim().toLowerCase();
        if (!cid || senderHandle === myHandle) return;
        if (typingClearTimerRef.current) window.clearTimeout(typingClearTimerRef.current);
        if (event.isTyping) {
          setTypingChatId(cid);
          typingClearTimerRef.current = window.setTimeout(() => {
            setTypingChatId((curr) => (curr === cid ? null : curr));
          }, 3200);
        } else {
          setTypingChatId((curr) => (curr === cid ? null : curr));
        }
        return;
      }

      if (type === 'chat:message') {
        const cid = typeof event.chatId === 'string' ? event.chatId : '';
        const message = event.message as Message | undefined;
        const targetUsername =
          typeof event.targetUsername === 'string' ? event.targetUsername : undefined;
        if (!cid || !message) return;
        setTypingChatId((curr) => (curr === cid ? null : curr));
        const myHandle = profileRef.current.username.trim().toLowerCase().replace(/^@/, '');
        const senderHandle = (message.senderId ?? '').trim().toLowerCase().replace(/^@/, '');
        const fromOther = senderHandle !== myHandle && senderHandle !== activeAccountRef.current.toLowerCase();
        const targetChat =
          chatsRef.current.find((c) => c.id === cid) ??
          chatsRef.current.find(
            (c) =>
              c.kind === 'direct' &&
              senderHandle !== '' &&
              (c.peerUsername ?? '').trim().toLowerCase().replace(/^@/, '') === senderHandle
          );
        if (fromOther && !targetChat?.isMuted) {
          playMessageReceivedSound();
        }
        setChats((prev) =>
          mergeIncomingChatMessage(prev, cid, message, profileRef.current.username, {
            targetUsername,
            peerName: message.senderName,
          })
        );
        if (fromOther && cid === activeChatIdRef.current && targetChat?.kind === 'direct') {
          setChats((prev) => markChatAsRead(prev, cid));
          realtimeClient.send({
            type: 'chat:read',
            chatId: cid,
            readerUsername: profileRef.current.username,
            readAt: Date.now(),
          });
        }
        return;
      }

      if (type === 'chat:read') {
        const cid = typeof event.chatId === 'string' ? event.chatId : '';
        const reader = typeof event.readerUsername === 'string' ? event.readerUsername.trim().toLowerCase() : '';
        const myHandle = profileRef.current.username.trim().toLowerCase();
        if (cid && reader !== myHandle) {
          setChats((prev) => markOutgoingMessagesAsReadByPeer(prev, cid));
        }
        return;
      }

      if (type === 'chat:auto_delete') {
        const cid = typeof event.chatId === 'string' ? event.chatId : '';
        const timer = event.autoDeleteTimer as Chat['autoDeleteTimer'] | undefined;
        const customHours =
          typeof event.customAutoDeleteHours === 'number' ? event.customAutoDeleteHours : undefined;
        if (cid && timer) {
          setChats((prev) =>
            updateChatDetails(prev, cid, {
              autoDeleteTimer: timer,
              customAutoDeleteHours: customHours,
            })
          );
        }
        return;
      }

      if (type === 'chat:edit') {
        const cid = typeof event.chatId === 'string' ? event.chatId : '';
        const mid = typeof event.messageId === 'string' ? event.messageId : '';
        const text = typeof event.text === 'string' ? event.text : '';
        if (cid && mid && text) {
          setChats((prev) => editMessageInChat(prev, cid, mid, text, getCurrentPersianTimeLabel()));
        }
        return;
      }

      if (type === 'chat:delete') {
        const cid = typeof event.chatId === 'string' ? event.chatId : '';
        const mid = typeof event.messageId === 'string' ? event.messageId : '';
        if (cid && mid && event.mode === 'everyone') {
          setChats((prev) => deleteMessageWithMode(prev, cid, mid, 'everyone'));
        }
        return;
      }

      if (type === 'chat:reaction') {
        const cid = typeof event.chatId === 'string' ? event.chatId : '';
        const mid = typeof event.messageId === 'string' ? event.messageId : '';
        const emoji = typeof event.emoji === 'string' ? event.emoji : '';
        if (cid && mid && emoji) {
          setChats((prev) => toggleReactionOnMessage(prev, cid, mid, emoji));
        }
        return;
      }

      if (type === 'rubino:post_create' && event.post) {
        setPosts((prev) => mergeIncomingPosts(prev, [event.post as RubinoPost]));
        return;
      }

      if (type === 'rubino:post_delete' && typeof event.postId === 'string') {
        setPosts((prev) => prev.filter((p) => p.id !== event.postId));
        return;
      }

      if (type === 'rubino:post_like' && typeof event.postId === 'string' && event.actor) {
        const actor = event.actor as {
          id: string;
          name: string;
          username: string;
          avatarInitials: string;
          avatarBg: string;
          avatarUrl?: string;
        };
        setPosts((prev) =>
          applyRemotePostLike(prev, event.postId as string, actor, Boolean(event.liked))
        );
        return;
      }

      if (type === 'rubino:post_comment' && typeof event.postId === 'string' && event.comment) {
        const c = event.comment as {
          authorName: string;
          text: string;
          parentCommentId?: string;
          replyToAuthorName?: string;
          authorHandle?: string;
          avatarInitials?: string;
          avatarBg?: string;
        };
        setPosts((prev) =>
          addCommentToPost(prev, event.postId as string, c.authorName, c.text, {
            parentCommentId: c.parentCommentId,
            replyToAuthorName: c.replyToAuthorName,
            authorHandle: c.authorHandle,
            avatarInitials: c.avatarInitials,
            avatarBg: c.avatarBg,
          })
        );
        return;
      }

      if (type === 'story:create' && event.story) {
        const st = event.story as Story;
        const isMine =
          st.authorId === activeAccountRef.current ||
          st.authorName === profileRef.current.name;
        const normalized = { ...st, isMe: isMine };
        setStories((prev) => {
          const base = normalized.isMe ? prev.filter((s) => !s.isMe) : prev;
          return filterActiveStories(mergeIncomingStories(base, [normalized]));
        });
        return;
      }

      if (type === 'story:delete' && typeof event.storyId === 'string') {
        setStories((prev) => prev.filter((s) => s.id !== event.storyId));
        return;
      }

      if (type === 'story:view' && typeof event.storyId === 'string' && event.viewer) {
        const viewer = event.viewer as {
          id: string;
          name: string;
          username: string;
          avatarInitials: string;
          avatarBg: string;
          viewedAt?: string;
        };
        setStories((prev) => applyRemoteStoryView(prev, event.storyId as string, viewer));
        return;
      }

      if (
        type === 'story:vote' &&
        typeof event.storyId === 'string' &&
        typeof event.optionId === 'string' &&
        typeof event.voterId === 'string'
      ) {
        const { storyId, optionId, voterId } = event as {
          storyId: string;
          optionId: string;
          voterId: string;
        };
        setStories((prev) => voteOnStoryPoll(prev, storyId, optionId, voterId));
        return;
      }

      if (type === 'support:ticket_upsert' && event.ticket) {
        setSupportTickets((prev) => upsertIncomingSupportTicket(prev, event.ticket as SupportTicket));
        return;
      }

      if (type === 'moderation:report_upsert' && event.report) {
        setReports((prev) => upsertIncomingReport(prev, event.report as ModerationReport));
        return;
      }

      if (type === 'owner_app:upsert' && event.app) {
        setOwnerApps((prev) => upsertOwnerApp(prev, event.app as OwnerMiniApp));
        return;
      }

      if (type === 'owner_app:delete' && typeof event.appId === 'string') {
        setOwnerApps((prev) => deleteOwnerApp(prev, event.appId as string));
        return;
      }

      if (type === 'broadcast:create' && event.broadcast) {
        setBroadcasts((prev) => prependBroadcastItem(prev, event.broadcast as GlobalBroadcastItem));
        if (typeof event.latestAppVersion === 'string' && event.latestAppVersion.trim()) {
          setLatestAppVersion(event.latestAppVersion.trim());
        }
        return;
      }

      if (type === 'call:peer_status') {
        if (activeCallRef.current && event.callId === activeCallRef.current.callId) {
          setCallPeerOnline(Boolean(event.targetOnline));
        }
        return;
      }

      if (type === 'call:signal') {
        const signal = event.signal;
        const callId = typeof event.callId === 'string' ? event.callId : '';
        if (signal === 'offer') {
          setIncomingCall({
            callId,
            chatId: typeof event.chatId === 'string' ? event.chatId : '',
            fromUsername: typeof event.fromUsername === 'string' ? event.fromUsername : '',
            fromName: typeof event.fromName === 'string' ? event.fromName : 'تماس ورودی',
            callType: event.callType === 'video' ? 'video' : 'voice',
          });
        } else if (signal === 'accept' && activeCallRef.current?.callId === callId) {
          setCallPeerOnline(true);
          setCallConnected(true);
        } else if (
          (signal === 'reject' || signal === 'end') &&
          activeCallRef.current?.callId === callId
        ) {
          setCallConnected(false);
          setActiveCall(null);
        } else if (signal === 'end') {
          setIncomingCall((curr) => (curr?.callId === callId ? null : curr));
        }
      }
    });
    return unsub;
  }, []);

  const flushOfflineQueue = async () => {
    const queue = offlineQueueRef.current;
    if (!queue || queue.length === 0) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    const flushedIds = new Set<string>();
    for (const entry of queue) {
      const uploadedImageUrl = entry.message.imageUrl
        ? await uploadMediaDataUrlToServer(entry.message.imageUrl)
        : undefined;
      const uploadedVideoUrl = entry.message.videoUrl
        ? await uploadMediaDataUrlToServer(entry.message.videoUrl)
        : undefined;
      const uploadedAudioUrl = entry.message.audioUrl
        ? await uploadMediaDataUrlToServer(entry.message.audioUrl)
        : undefined;
      const uploadedFileUrl = entry.message.fileUrl
        ? await uploadMediaDataUrlToServer(entry.message.fileUrl)
        : undefined;
      const networkMsg: Message = {
        ...entry.message,
        status: 'delivered',
        imageUrl: uploadedImageUrl,
        videoUrl: uploadedVideoUrl,
        audioUrl: uploadedAudioUrl,
        fileUrl: uploadedFileUrl,
      };
      const queuedChat = chatsRef.current.find((c) => c.id === entry.chatId);
      realtimeClient.send({
        type: 'chat:message',
        chatId: entry.chatId,
        message: networkMsg,
        targetUsername: queuedChat?.kind === 'direct' ? queuedChat.peerUsername : undefined,
      });
      setChats((prev) =>
        prev.map((c) =>
          c.id !== entry.chatId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === entry.message.id
                    ? {
                        ...m,
                        status: m.status === 'read' ? 'read' : 'delivered',
                        imageUrl: uploadedImageUrl,
                        videoUrl: uploadedVideoUrl,
                        audioUrl: uploadedAudioUrl,
                        fileUrl: uploadedFileUrl,
                      }
                    : m
                ),
              }
        )
      );
      flushedIds.add(entry.id);
    }
    if (flushedIds.size > 0) {
      setOfflineQueue((prev) => prev.filter((item) => !flushedIds.has(item.id)));
    }
  };

  useEffect(() => {
    const onOnline = () => {
      void flushOfflineQueue();
    };
    window.addEventListener('online', onOnline);
    const unsubStatus = realtimeClient.subscribeStatus((st) => {
      if (st.connected) {
        void flushOfflineQueue();
      }
    });
    return () => {
      window.removeEventListener('online', onOnline);
      unsubStatus();
    };
  }, []);

  // Deliver due scheduled messages automatically (skip work when no scheduled messages exist)
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const hasScheduled = chatsRef.current.some((c) =>
        c.messages.some((m) => m.status === 'scheduled' && typeof m.scheduledAt === 'number')
      );
      if (!hasScheduled) return;
      const res = deliverDueScheduledMessages(chatsRef.current, Date.now());
      if (res.deliveredItems.length > 0) {
        setChats(res.chats);
      }
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, []);

  // Prune auto-delete messages every 30s
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setChats((prev) => pruneExpiredAutoDeleteMessages(prev, Date.now()));
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, []);

  // Automatically expire and purge stories older than 24h (or 48h for Premium option)
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const nowMs = Date.now();
      setStories((prev) => {
        const next = filterActiveStories(prev, nowMs);
        return next.length === prev.length ? prev : next;
      });
    }, 15_000);

    return () => window.clearInterval(intervalId);
  }, []);

  // Ensure unified appearance theme on <html>
  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  // Apply chosen Persian UI font globally across the app
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--app-font-family',
      getUiFontCss(profile.uiFont)
    );
  }, [profile.uiFont]);

  // Sync browser device permissions on launch
  useEffect(() => {
    void syncBrowserPermissionStatuses(loadSavedDevicePermissions()).then((synced) => {
      saveDevicePermissions(synced);
      setDevicePermissions(synced);
    });
  }, []);

  // Automatically promote real Rubino photo/video posts with >= 1000 views into Vitrin Explore
  useEffect(() => {
    const eligiblePosts = posts.filter(
      (p) => !['post-1', 'post-2', 'post-3', 'post-4', 'post-5'].includes(p.id)
    );
    setVitrinItems((prev) => syncRubinoPostsToVitrin(eligiblePosts, prev));
  }, [posts]);

  // Fast separate persistence for chat drafts (prevents keystroke JSON.stringify lag)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('rubichat_drafts_v1', JSON.stringify(drafts));
      } catch {
        // Ignore quota errors
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [drafts]);

  // Debounced idle persistence to localStorage + flush on page unload
  const latestPayloadRef = useRef<PersistedState | null>(null);

  useEffect(() => {
    const payload: PersistedState = {
      chats,
      stories,
      posts,
      walletBalance,
      transactions,
      vodItems,
      calls,
      profile,
      accounts,
      activeAccountId,
      directoryUsers,
      reports,
      cacheBuckets,
      personalFiles,
      vitrinItems,
      archiveLock,
      supportTickets,
      blockedUsernames,
      isDark,
      isLoggedOut,
      activeChatId,
      drafts: {},
      deviceGalleryItems,
      terminatedAccounts,
      selfDeletedAccounts,
      rubinoActivity,
      offlineQueue,
    };
    latestPayloadRef.current = payload;
    let idleId: number | null = null;
    const timer = window.setTimeout(() => {
      const writeStorage = () => {
        safeWriteStorage(payload);
      };
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        idleId = (
          window as unknown as {
            requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
          }
        ).requestIdleCallback(writeStorage, { timeout: 900 });
      } else {
        writeStorage();
      }
    }, 650);
    return () => {
      window.clearTimeout(timer);
      if (idleId !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        (
          window as unknown as { cancelIdleCallback: (id: number) => void }
        ).cancelIdleCallback(idleId);
      }
    };
  }, [
    chats,
    stories,
    posts,
    walletBalance,
    transactions,
    vodItems,
    calls,
    profile,
    accounts,
    activeAccountId,
    directoryUsers,
    reports,
    cacheBuckets,
    personalFiles,
    vitrinItems,
    archiveLock,
    supportTickets,
    blockedUsernames,
    isDark,
    isLoggedOut,
    activeChatId,
    deviceGalleryItems,
    terminatedAccounts,
    selfDeletedAccounts,
    rubinoActivity,
    offlineQueue,
  ]);

  const flushStateNow = (override: Partial<PersistedState> = {}) => {
    const base = latestPayloadRef.current ?? {
      chats,
      stories,
      posts,
      walletBalance,
      transactions,
      vodItems,
      calls,
      profile,
      accounts,
      activeAccountId,
      directoryUsers,
      reports,
      cacheBuckets,
      personalFiles,
      vitrinItems,
      archiveLock,
      supportTickets,
      blockedUsernames,
      isDark,
      isLoggedOut,
      activeChatId,
      drafts: {},
      deviceGalleryItems,
      terminatedAccounts,
      selfDeletedAccounts,
      rubinoActivity,
      offlineQueue,
    };
    const merged: PersistedState = { ...base, ...override };
    latestPayloadRef.current = merged;
    safeWriteStorage(merged);
  };

  useEffect(() => {
    const flushNow = () => {
      if (!latestPayloadRef.current) return;
      safeWriteStorage(latestPayloadRef.current);
    };
    window.addEventListener('beforeunload', flushNow);
    return () => window.removeEventListener('beforeunload', flushNow);
  }, []);

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) ?? accounts[0] ?? INITIAL_ACCOUNTS[0],
    [accounts, activeAccountId]
  );

  const isActiveAccountBanned = useMemo(
    () => isUserCurrentlyBanned(activeAccount),
    [activeAccount]
  );

  const filteredChats = useMemo(
    () => filterChats(chats, folder, searchQuery),
    [chats, folder, searchQuery]
  );

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) ?? null,
    [chats, activeChatId]
  );

  const infoModalChat = useMemo(
    () => (infoModalState ? chats.find((c) => c.id === infoModalState.chatId) ?? null : null),
    [chats, infoModalState]
  );

  const totalUnreadChats = useMemo(
    () => chats.filter((c) => !c.isArchived && c.unreadCount > 0).length,
    [chats]
  );

  const missedCallsCount = useMemo(
    () => calls.filter((c) => c.direction === 'missed').length,
    [calls]
  );

  const directChats = useMemo(
    () => chats.filter((c) => c.kind === 'direct'),
    [chats]
  );

  const ownerInspectThreads = useMemo(() => {
    if (!ownerInspectTarget) return [];
    return buildUserAuditConversations(ownerInspectTarget, chats, SEED_USER_AUDIT_THREADS);
  }, [ownerInspectTarget, chats]);

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    const prevUsernameNorm = profile.username.trim().replace(/^@/, '').toLowerCase();
    const resolvedVisibility =
      nextProfile.birthDateVisibility ??
      (nextProfile.showBirthDate === false ? 'nobody' : 'everyone');
    const syncedProfile: UserProfile = {
      ...nextProfile,
      birthDateVisibility: resolvedVisibility,
      showBirthDate: resolvedVisibility !== 'nobody',
    };
    setProfile(syncedProfile);
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === activeAccountId
          ? {
              ...acc,
              name: syncedProfile.name,
              username: syncedProfile.username,
              bio: syncedProfile.bio,
              birthDateLabel: syncedProfile.birthDateLabel,
              showBirthDate: syncedProfile.showBirthDate,
              birthDateVisibility: syncedProfile.birthDateVisibility,
              avatarInitials: syncedProfile.avatarInitials,
              avatarUrl: syncedProfile.avatarUrl,
              avatarGallery: syncedProfile.avatarGallery,
              rubinoAvatarUrl: syncedProfile.rubinoAvatarUrl,
              rubinoAvatarGallery: syncedProfile.rubinoAvatarGallery,
              twoFactorEnabled: syncedProfile.twoFactorEnabled,
              twoFactorPin: syncedProfile.twoFactorPin,
              twoFactorBackupCodes:
                syncedProfile.twoFactorBackupCodes ?? acc.twoFactorBackupCodes,
              isPrivateRubino: syncedProfile.isPrivateRubino,
              disableIncomingMessages: syncedProfile.disableIncomingMessages,
              isPremium: syncedProfile.isPremium,
              premiumPlan: syncedProfile.premiumPlan,
              premiumBadgeIcon: syncedProfile.premiumBadgeIcon,
              premiumExpiresAt: syncedProfile.premiumExpiresAt,
              premiumExpiresLabel: syncedProfile.premiumExpiresLabel,
            }
          : acc
      )
    );
    setDirectoryUsers((prev) =>
      prev.map((u) =>
        u.id === activeAccountId ||
        u.username.trim().replace(/^@/, '').toLowerCase() === prevUsernameNorm
          ? {
              ...u,
              name: syncedProfile.name,
              username: syncedProfile.username,
              bio: syncedProfile.bio,
              birthDateLabel: syncedProfile.birthDateLabel,
              showBirthDate: syncedProfile.showBirthDate,
              birthDateVisibility: syncedProfile.birthDateVisibility,
              avatarInitials: syncedProfile.avatarInitials,
              avatarUrl: syncedProfile.avatarUrl,
              avatarGallery: syncedProfile.avatarGallery,
            }
          : u
      )
    );
    if (
      prevUsernameNorm !==
      syncedProfile.username.trim().replace(/^@/, '').toLowerCase()
    ) {
      setPosts((prev) =>
        prev.map((post) =>
          post.authorHandle.trim().replace(/^@/, '').toLowerCase() === prevUsernameNorm
            ? {
                ...post,
                authorName: syncedProfile.name,
                authorHandle: syncedProfile.username,
                avatarInitials: syncedProfile.avatarInitials,
                avatarUrl: syncedProfile.avatarUrl,
              }
            : post
        )
      );
    }
  };

  const handleConsumeBackupCode = (accountId: string, nextCodes: BackupCodeEntry[]) => {
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accountId ? { ...acc, twoFactorBackupCodes: nextCodes } : acc
      )
    );
    if (accountId === activeAccountId) {
      setProfile((prev) => ({ ...prev, twoFactorBackupCodes: nextCodes }));
    }
  };

  const applyAccountSwitch = (targetAcc: AppAccount, updatedAccounts?: AppAccount[]) => {
    const targetVisibility =
      targetAcc.birthDateVisibility ??
      (targetAcc.showBirthDate === false ? 'nobody' : 'everyone');
    const nextProfileSnapshot: UserProfile = {
      ...profileRef.current,
      name: targetAcc.name,
      username: targetAcc.username,
      phone: targetAcc.phone,
      isOwner: Boolean(targetAcc.isOwner),
      bio: targetAcc.bio,
      birthDateLabel: targetAcc.birthDateLabel ?? profileRef.current.birthDateLabel,
      showBirthDate: targetVisibility !== 'nobody',
      birthDateVisibility: targetVisibility,
      avatarInitials: targetAcc.avatarInitials,
      avatarUrl: targetAcc.avatarUrl,
      avatarGallery: targetAcc.avatarGallery,
      rubinoAvatarUrl: targetAcc.rubinoAvatarUrl,
      rubinoAvatarGallery: targetAcc.rubinoAvatarGallery,
      twoFactorEnabled: targetAcc.twoFactorEnabled,
      twoFactorPin: targetAcc.twoFactorPin,
      twoFactorBackupCodes: targetAcc.twoFactorBackupCodes ?? profileRef.current.twoFactorBackupCodes,
      isPrivateRubino: targetAcc.isPrivateRubino,
      disableIncomingMessages: targetAcc.disableIncomingMessages,
      isPremium: Boolean(targetAcc.isPremium),
      premiumPlan: targetAcc.premiumPlan,
      premiumBadgeIcon: targetAcc.premiumBadgeIcon ?? 'blue_tick',
      premiumExpiresAt: targetAcc.premiumExpiresAt,
      premiumExpiresLabel: targetAcc.premiumExpiresLabel,
    };
    const nextChatId =
      activeChatId ??
      chatsRef.current.find((c) => c.id === 'chat-saved')?.id ??
      chatsRef.current[0]?.id ??
      null;

    setIsLoggedOut(false);
    setAuthModalState({ open: false, mode: 'login', targetAccount: undefined });
    setActiveAccountId(targetAcc.id);
    setPendingDeletionCode(null);
    setOwnerInspectChatId(null);
    setOwnerInspectTarget(null);
    setSelectedInspectThreadId(null);
    setActiveChatId(nextChatId);
    if (!targetAcc.isOwner) {
      setShowOwnerDashboard(false);
    }
    setProfile(nextProfileSnapshot);
    flushStateNow({
      isLoggedOut: false,
      activeAccountId: targetAcc.id,
      profile: nextProfileSnapshot,
      accounts: updatedAccounts ?? accounts,
      activeChatId: nextChatId,
    });
  };

  const handleRequestDevicePermission = async (key: DevicePermissionKey) => {
    const nextStatus = await requestRealDevicePermission(key);
    setDevicePermissions((prev) => {
      const next = { ...prev, [key]: nextStatus };
      saveDevicePermissions(next);
      return next;
    });
  };

  const handleConfirmAllPermissions = async () => {
    if (permissionsRequestingAll) return;
    setPermissionsRequestingAll(true);
    let workingState = { ...devicePermissions };
    for (const item of DEVICE_PERMISSION_ITEMS) {
      if (workingState[item.key] !== 'granted') {
        const nextStatus = await requestRealDevicePermission(item.key);
        workingState = { ...workingState, [item.key]: nextStatus };
        saveDevicePermissions(workingState);
        setDevicePermissions(workingState);
      }
    }
    try {
      localStorage.setItem('rubichat_perm_onboarded_v1', '1');
    } catch {
      // ignore
    }
    setHasCompletedPermissionsOnboarding(true);
    setPermissionsRequestingAll(false);
  };

  const handleConfirmLogout = () => {
    const res = logoutSessionPreserveData(accounts, activeAccountId);
    realtimeClient.disconnect();
    setAccounts(res.accounts);
    setActiveAccountId(res.activeAccountId);
    setIsLoggedOut(true);
    setIsArchiveUnlockedSession(false);
    setImpersonatedFromOwnerId(null);
    setOwnerInspectChatId(null);
    setOwnerInspectTarget(null);
    setSelectedInspectThreadId(null);
    setShowOwnerDashboard(false);
    setActiveChatId(null);
    setMobileThreadOpen(false);
    setActiveTab('chats');
    setAuthModalState({ open: true, mode: 'login' });
    flushStateNow({
      accounts: res.accounts,
      activeAccountId: '',
      isLoggedOut: true,
      activeChatId: null,
    });
  };

  const handleRequestDeletionSupportCode = (): { ok: boolean; code?: string; error?: string } => {
    if (activeAccount?.isOwner || profile.isOwner) {
      return {
        ok: false,
        error: 'حساب مالک اصلی برنامه قابل حذف خودکار نیست.',
      };
    }
    const code = issueAccountDeletionSupportCode();
    setPendingDeletionCode(code);
    const ticketDraft = getOrCreateUserSupportTicket(supportTickets, {
      id: activeAccountId,
      name: profile.name,
      username: profile.username,
      phone: profile.phone,
    });
    const nextTickets = appendSupportMessage(
      supportTickets,
      ticketDraft,
      {
        sender: 'agent',
        senderName: 'پشتیبانی رسمی و امنیت روبی‌چت',
        text: `کد تایید حذف دائمی حساب کاربری شما (${profile.username}): ${code}\nاین کد محرمانه است. تنها در صورتی که از حذف کامل حساب، اطلاعات و خروج دائمی مطمئن هستید آن را در بخش «حذف دائمی حساب» وارد نمایید.`,
      },
      {
        status: 'agent_replied',
        category: 'حذف دائمی حساب کاربری',
        incrementUserUnread: true,
      }
    );
    setSupportTickets(nextTickets);
    const updated = nextTickets.find((t) => t.id === ticketDraft.id);
    if (updated) {
      realtimeClient.send({ type: 'support:ticket_upsert', ticket: updated });
    }
    return { ok: true, code };
  };

  const handleVerifyAndSelfDeleteAccount = (
    enteredCode: string
  ): { ok: boolean; error?: string } => {
    const res = verifyAndSelfDeleteAccount({
      accounts,
      directoryUsers,
      chats,
      selfDeletedAccounts,
      activeAccountId,
      expectedSupportCode: pendingDeletionCode ?? '',
      enteredSupportCode: enteredCode,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    realtimeClient.disconnect();
    setPendingDeletionCode(null);
    setAccounts(res.accounts);
    setDirectoryUsers(res.directoryUsers);
    setChats(res.chats);
    setSelfDeletedAccounts(res.selfDeletedAccounts);
    setActiveAccountId('');
    setIsLoggedOut(true);
    setActiveChatId(null);
    setMobileThreadOpen(false);
    setActiveTab('chats');
    setAuthModalState({
      open: true,
      mode: res.accounts.length > 0 ? 'login' : 'register',
    });
    flushStateNow({
      accounts: res.accounts,
      directoryUsers: res.directoryUsers,
      chats: res.chats,
      selfDeletedAccounts: res.selfDeletedAccounts,
      activeAccountId: '',
      isLoggedOut: true,
      activeChatId: null,
    });
    return { ok: true };
  };

  const handleUpdateRubinoProfile = (patch: {
    name: string;
    bio: string;
    avatarUrl?: string;
    avatarGallery?: string[];
  }) => {
    const nextInitials =
      patch.name
        .trim()
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join('') || profile.avatarInitials;
    const nextProfile: UserProfile = {
      ...profile,
      name: patch.name,
      bio: patch.bio,
      rubinoAvatarUrl: patch.avatarUrl,
      rubinoAvatarGallery: patch.avatarGallery ?? profile.rubinoAvatarGallery,
      avatarInitials: nextInitials,
    };
    handleUpdateProfile(nextProfile);
    const myHandleNorm = profile.username.trim().replace(/^@/, '').toLowerCase();
    setPosts((prev) =>
      prev.map((post) => {
        const postHandleNorm = post.authorHandle.trim().replace(/^@/, '').toLowerCase();
        if (postHandleNorm === myHandleNorm) {
          return {
            ...post,
            authorName: patch.name,
            avatarInitials: nextInitials,
            avatarUrl: patch.avatarUrl,
          };
        }
        return post;
      })
    );
  };

  const handleAddDeviceGalleryItems = (items: DeviceGalleryItem[]) => {
    setDeviceGalleryItems((prev) => {
      const existingUrls = new Set(prev.map((p) => `${p.mediaType}:${p.url}`));
      const fresh = items.filter((item) => !existingUrls.has(`${item.mediaType}:${item.url}`));
      return [...fresh, ...prev];
    });
    items.forEach((item) => {
      if (item.url.startsWith('blob:') || item.url.startsWith('data:')) {
        void uploadMediaDataUrlToServer(item.url).then((serverUrl) => {
          if (!serverUrl || serverUrl === item.url) return;
          setDeviceGalleryItems((prev) =>
            prev.map((p) => (p.id === item.id || p.url === item.url ? { ...p, url: serverUrl } : p))
          );
        });
      }
    });
  };

  const handleRequestSwitchAccount = (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    if (target.twoFactorEnabled) {
      setAuthModalState({ open: true, mode: 'verify_switch', targetAccount: target });
    } else {
      applyAccountSwitch(target);
    }
  };

  const handleEnrollMemberInOfficial = (member: GroupMember) => {
    setChats((prev) => enrollInOfficialChannels(prev, member).chats);
  };

  const handleJoinOfficialOnInstall = () => {
    const currentMember: GroupMember = {
      id: activeAccount.id,
      name: profile.name,
      username: profile.username,
      phone: profile.phone,
      avatarInitials: profile.avatarInitials,
      avatarBg: activeAccount.avatarBg || 'bg-teal-600',
      role: 'member',
    };
    const res = enrollInOfficialChannels(chatsRef.current, currentMember);
    setChats(res.chats);
    if (res.joinedTitles.length > 0) {
      setContactJoinBanner(`پس از نصب برنامه، به صورت خودکار عضو ${res.joinedTitles.join(' و ')} شدید.`);
      window.setTimeout(() => setContactJoinBanner(null), 6000);
    }
    setProfile((prev) => ({
      ...prev,
      securityLog: appendSecurityEvent(prev.securityLog, {
        title: 'نصب نسخه اپلیکیشن و عضویت رسمی',
        detail: 'نسخه اپلیکیشن نصب شد و عضویت خودکار در کانال‌های رسمی روبی‌چت انجام گردید.',
        severity: 'success',
      }),
    }));
  };

  useEffect(() => {
    const onAppInstalled = () => {
      handleJoinOfficialOnInstall();
    };
    window.addEventListener('appinstalled', onAppInstalled);
    return () => window.removeEventListener('appinstalled', onAppInstalled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccountId, profile.name, profile.username]);

  const handleCompleteRegister = (newAcc: AppAccount, contactAlert?: string) => {
    const nextAccounts = [...accounts, newAcc];
    setAccounts(nextAccounts);
    applyAccountSwitch(newAcc, nextAccounts);
    handleEnrollMemberInOfficial({
      id: newAcc.id,
      name: newAcc.name,
      username: newAcc.username,
      phone: newAcc.phone,
      avatarInitials: newAcc.avatarInitials,
      avatarBg: newAcc.avatarBg,
      role: 'member',
    });
    const newDirUser: DirectoryUser = {
      id: newAcc.id,
      name: newAcc.name,
      username: newAcc.username,
      phone: newAcc.phone,
      avatarInitials: newAcc.avatarInitials,
      avatarBg: newAcc.avatarBg,
      avatarUrl: newAcc.avatarUrl,
      avatarGallery: newAcc.avatarGallery,
      birthDateLabel: newAcc.birthDateLabel,
      showBirthDate: newAcc.showBirthDate,
      birthDateVisibility: newAcc.birthDateVisibility ?? 'everyone',
      isOnline: true,
      isFollowing: false,
      followersCount: 0,
      bio: newAcc.bio,
      isPrivateRubino: newAcc.isPrivateRubino,
      disableIncomingMessages: newAcc.disableIncomingMessages,
    };
    setDirectoryUsers((prev) => [newDirUser, ...prev]);
    setRegisteredPhones((prev) => Array.from(new Set([...prev, newAcc.phone])));
    void fetch('/api/accounts/register-phone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: newAcc.phone }),
    })
      .finally(() => {
        void fetch('/api/directory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user: newDirUser }),
        }).catch(() => {});
      })
      .catch(() => {});
    const resolvedJoinAlert =
      contactAlert ??
      buildContactJoinNotification(
        { name: newAcc.name, phone: newAcc.phone, username: newAcc.username },
        directoryUsers
      ).body;
    if (profile.contactJoinAlerts && resolvedJoinAlert) {
      setContactJoinBanner(resolvedJoinAlert);
      window.setTimeout(() => setContactJoinBanner(null), 6000);
    }
  };

  const handleSelectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setMobileThreadOpen(true);
    setOwnerInspectChatId((curr) => (curr === chatId ? curr : null));
    const currentChat = chats.find((c) => c.id === chatId);
    setChats((prev) =>
      markChatAsRead(prev, chatId).map((c) => {
        if (c.id !== chatId || c.kind !== 'channel') return c;
        const hadUnread = prev.find((p) => p.id === chatId)?.unreadCount ?? 0;
        if (hadUnread <= 0) return c;
        return {
          ...c,
          messages: c.messages.map((m) =>
            typeof m.viewsCount === 'number' ? { ...m, viewsCount: m.viewsCount + 1 } : m
          ),
        };
      })
    );
    if (currentChat && currentChat.kind === 'direct') {
      realtimeClient.send({
        type: 'chat:read',
        chatId,
        readerUsername: profile.username,
        readAt: Date.now(),
      });
    }
  };

  const handleSendMessage = (
    chatId: string,
    payload: {
      kind: 'text' | 'image' | 'video' | 'voice' | 'file' | 'gif' | 'sticker' | 'poll';
      text: string;
      imageUrl?: string;
      imageFilterLabel?: string;
      videoUrl?: string;
      videoPosterUrl?: string;
      videoDurationSec?: number;
      voiceDurationSec?: number;
      audioUrl?: string;
      voiceTranscript?: string;
      voiceTranslatedText?: string;
      fileName?: string;
      fileSizeLabel?: string;
      fileUrl?: string;
      fileMimeType?: string;
      gifTitle?: string;
      gifSubtitle?: string;
      gifEmoji?: string;
      gifGradient?: string;
      gifImageUrl?: string;
      stickerId?: string;
      stickerTitle?: string;
      stickerAnimation?: StickerAnimation;
      stickerEffect?: StickerEffectId;
      bubbleEffect?: StickerEffectId;
      poll?: PollData;
      linkPreview?: LinkPreviewData;
      replyTo?: ReplyPreview;
      scheduledAt?: number;
      scheduledLabel?: string;
      scheduleRecurrence?: ScheduleRecurrence;
    }
  ) => {
    if (isActiveAccountBanned) return;

    const sanitizedText = payload.text;

    const isScheduled =
      typeof payload.scheduledAt === 'number' && payload.scheduledAt > Date.now();
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    const firstUrl = payload.kind === 'text' ? extractFirstUrl(sanitizedText) : null;
    const resolvedPreview =
      payload.linkPreview ??
      (firstUrl ? resolveLinkPreview(firstUrl) ?? undefined : undefined);

    const targetChat = chats.find((c) => c.id === chatId);
    const nowMs = Date.now();
    const expireAtMs = isScheduled
      ? undefined
      : computeMessageExpireAtMs(
          targetChat?.autoDeleteTimer,
          targetChat?.customAutoDeleteHours,
          nowMs
        );

    const msgId = `m-${nowMs}`;
    const msg: Message = {
      id: msgId,
      senderId: profile.username || activeAccount.id,
      senderName: profile.name,
      isMe: true,
      kind: payload.kind,
      text: sanitizedText,
      imageUrl: payload.imageUrl,
      imageFilterLabel: payload.imageFilterLabel,
      videoUrl: payload.videoUrl,
      videoPosterUrl: payload.videoPosterUrl,
      videoDurationSec: payload.videoDurationSec,
      voiceDurationSec: payload.voiceDurationSec,
      audioUrl: payload.audioUrl,
      voiceTranscript: payload.voiceTranscript,
      voiceTranslatedText: payload.voiceTranslatedText,
      fileName: payload.fileName,
      fileSizeLabel: payload.fileSizeLabel,
      fileUrl: payload.fileUrl,
      fileMimeType: payload.fileMimeType,
      gifTitle: payload.gifTitle,
      gifSubtitle: payload.gifSubtitle,
      gifEmoji: payload.gifEmoji,
      gifGradient: payload.gifGradient,
      gifImageUrl: payload.gifImageUrl,
      stickerId: payload.stickerId,
      stickerTitle: payload.stickerTitle,
      stickerAnimation: payload.stickerAnimation,
      stickerEffect: payload.stickerEffect,
      bubbleEffect: payload.bubbleEffect,
      poll: payload.poll,
      linkPreview: resolvedPreview,
      replyTo: payload.replyTo,
      timestamp:
        isScheduled && payload.scheduledAt
          ? formatTimeLabelFromMs(payload.scheduledAt)
          : getCurrentPersianTimeLabel(),
      createdAtMs: nowMs,
      expireAtMs,
      status: isScheduled ? 'scheduled' : isOffline ? 'sent' : 'delivered',
      scheduledAt: isScheduled ? payload.scheduledAt : undefined,
      scheduledLabel: isScheduled ? payload.scheduledLabel : undefined,
      scheduleRecurrence: isScheduled ? payload.scheduleRecurrence : undefined,
    };

    setChats((prev) => addMessageToChat(prev, chatId, msg, { incrementUnread: false, moveToTop: true }));

    if (payload.kind === 'file' && payload.fileName) {
      const ext = payload.fileName.split('.').pop()?.toUpperCase() || 'FILE';
      setPersonalFiles((prev) => [
        {
          id: `pf-${nowMs}`,
          name: payload.fileName!,
          category: payload.fileMimeType?.startsWith('audio/')
            ? 'audio'
            : payload.fileMimeType?.startsWith('video/')
              ? 'video'
              : 'document',
          sizeMb: 1.5,
          createdAtMs: nowMs,
          dateLabel: 'امروز',
          sourceChatTitle: targetChat?.title ?? 'گفتگو',
          extension: ext,
          previewUrl: payload.fileUrl,
        },
        ...prev,
      ]);
    }

    if (!isScheduled) {
      if (payload.kind === 'voice') {
        playVoiceSentSound();
      } else {
        playMessageSentSound();
      }
    }

    // Stop typing indicator immediately upon send
    realtimeClient.send({
      type: 'chat:typing',
      chatId,
      username: profile.username,
      name: profile.name,
      isTyping: false,
    });

    if (!isScheduled && isOffline) {
      setOfflineQueue((prev) => [
        ...prev,
        { id: msgId, chatId, message: msg, queuedAtMs: nowMs },
      ]);
      return;
    }

    // Publish real-time online message & Cloud Firestore sync (uploading binary media to /api/media first)
    if (!isScheduled) {
      void (async () => {
        const uploadedImageUrl = msg.imageUrl
          ? await uploadMediaDataUrlToServer(msg.imageUrl)
          : undefined;
        const uploadedVideoUrl = msg.videoUrl
          ? await uploadMediaDataUrlToServer(msg.videoUrl)
          : undefined;
        const uploadedAudioUrl = msg.audioUrl
          ? await uploadMediaDataUrlToServer(msg.audioUrl)
          : undefined;
        const uploadedFileUrl = msg.fileUrl
          ? await uploadMediaDataUrlToServer(msg.fileUrl)
          : undefined;
        const networkMsg: Message = {
          ...msg,
          imageUrl: uploadedImageUrl,
          videoUrl: uploadedVideoUrl,
          audioUrl: uploadedAudioUrl,
          fileUrl: uploadedFileUrl,
        };
        if (
          uploadedImageUrl !== msg.imageUrl ||
          uploadedVideoUrl !== msg.videoUrl ||
          uploadedAudioUrl !== msg.audioUrl ||
          uploadedFileUrl !== msg.fileUrl
        ) {
          setChats((prev) =>
            prev.map((c) =>
              c.id !== chatId
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === msgId
                        ? {
                            ...m,
                            imageUrl: uploadedImageUrl,
                            videoUrl: uploadedVideoUrl,
                            audioUrl: uploadedAudioUrl,
                            fileUrl: uploadedFileUrl,
                          }
                        : m
                    ),
                  }
            )
          );
        }
        const activeSendChat = chatsRef.current.find((c) => c.id === chatId);
        realtimeClient.send({
          type: 'chat:message',
          chatId,
          message: networkMsg,
          targetUsername: activeSendChat?.kind === 'direct' ? activeSendChat.peerUsername : undefined,
        });
        if (firebaseUser?.emailVerified && activeSendChat) {
          const isPublicChat =
            activeSendChat.kind === 'channel' ||
            (activeSendChat.kind === 'group' && activeSendChat.accessLevel !== 'private');
          const allowedUids = [firebaseUser.uid];
          void upsertCloudChatThread(activeSendChat, firebaseUser.uid, allowedUids).catch(() => {});
          void writeCloudChatMessage(
            chatId,
            networkMsg,
            firebaseUser.uid,
            allowedUids,
            isPublicChat
          ).catch(() => {});
        }
      })();
    }

    // Upgrade link preview asynchronously via /api/link-preview if URL was sent without pre-fetched metadata
    if (firstUrl && !payload.linkPreview) {
      void fetchRichLinkPreview(firstUrl).then((richPreview) => {
        if (!richPreview) return;
        setChats((prev) =>
          prev.map((c) =>
            c.id !== chatId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === msgId ? { ...m, linkPreview: richPreview } : m
                  ),
                }
          )
        );
      });
    }
  };

  const handleAddChannelComment = (
    chatId: string,
    messageId: string,
    text: string,
    replyMeta?: { parentCommentId?: string; replyToAuthorName?: string }
  ) => {
    const clean = text.trim();
    if (!clean) return;
    const newComment = {
      id: `chc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      authorName: profile.name,
      authorHandle: profile.username,
      avatarInitials: profile.avatarInitials,
      avatarBg: activeAccount.avatarBg || 'bg-teal-600',
      text: clean,
      createdAt: getCurrentPersianTimeLabel(),
      parentCommentId: replyMeta?.parentCommentId,
      replyToAuthorName: replyMeta?.replyToAuthorName,
    };
    setChats((prev) =>
      prev.map((c) =>
        c.id !== chatId
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId
                  ? { ...m, comments: [...(m.comments ?? []), newComment] }
                  : m
              ),
            }
      )
    );
  };

  const handleFolderChange = (nextFolder: ChatFolder) => {
    if (nextFolder === 'archived' && archiveLock.enabled && !isArchiveUnlockedSession) {
      setArchiveLockModal({ open: true, mode: 'unlock' });
      return;
    }
    setFolder(nextFolder);
  };

  const handleDeleteChat = (chatId: string) => {
    setChats((prev) => prev.filter((c) => c.id !== chatId));
    if (activeChatId === chatId) {
      const remaining = chats.filter((c) => c.id !== chatId);
      setActiveChatId(remaining[0]?.id ?? null);
      setMobileThreadOpen(false);
    }
  };

  const handleLeaveGroupOrChannel = (chatId: string) => {
    handleDeleteChat(chatId);
    setInfoModalState(null);
  };

  const handleClearChatHistory = (chatId: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId ? { ...c, messages: [], unreadCount: 0, pinnedMessageId: undefined } : c
      )
    );
  };

  const handleToggleBlockChatPeer = (chat: Chat) => {
    const handle = (chat.peerUsername ?? chat.title).toLowerCase();
    setBlockedUsernames((prev) =>
      prev.includes(handle) ? prev.filter((u) => u !== handle) : [...prev, handle]
    );
  };

  const handleSendScheduledNow = (chatId: string, messageId: string) => {
    setChats((prev) =>
      deliverScheduledMessageNow(prev, chatId, messageId, getCurrentPersianTimeLabel())
    );
  };

  const handleVotePoll = (chatId: string, messageId: string, optionId: string) => {
    setChats((prev) => voteOnPoll(prev, chatId, messageId, optionId, activeAccount.id));
  };

  const handleTogglePollClose = (chatId: string, messageId: string) => {
    setChats((prev) => closePollInChat(prev, chatId, messageId));
  };

  const handleOpenStory = (storyId: string) => {
    setActiveStoryId(storyId);
    const viewer = {
      id: activeAccount.id,
      name: profile.name,
      username: profile.username,
      avatarInitials: profile.avatarInitials,
      avatarBg: activeAccount.avatarBg || 'bg-slate-900',
    };
    setStories((prev) => recordStoryView(prev, storyId, viewer));
    realtimeClient.send({ type: 'story:view', storyId, viewer });
  };

  const handleReplyToStory = (story: Story, replyText: string) => {
    const targetChat = chats.find((c) => c.id === story.authorId) ?? chats[1] ?? chats[0];
    if (!targetChat) return;
    handleSendMessage(targetChat.id, {
      kind: 'text',
      text: `پاسخ به استوری: ${replyText}`,
    });
  };

  const handleCreateStory = (
    caption: string,
    imageUrl?: string,
    mediaPayload?: {
      mediaType?: 'image' | 'video' | 'text';
      videoUrl?: string;
      filterId?: Story['filterId'];
      poll?: PollData;
      category?: Exclude<StoryTopicCategory, 'همه'>;
      audienceScope?: StoryAudienceScope;
      textBgColor?: string;
      textFontId?: StoryFontId;
      textColor?: string;
      textAlign?: 'right' | 'center';
    }
  ) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const ttlMs = STORY_TTL_MS;
    const storyId = `st-${Date.now()}`;
    const resolvedMediaType = mediaPayload?.mediaType ?? 'image';
    const newStory = createTimedStory(
      {
        id: storyId,
        authorId: activeAccount.id,
        authorName: profile.name,
        avatarInitials: profile.avatarInitials,
        avatarBg: activeAccount.avatarBg || 'bg-slate-900',
        imageUrl: resolvedMediaType === 'text' ? undefined : imageUrl,
        mediaType: resolvedMediaType,
        videoUrl: resolvedMediaType === 'video' ? mediaPayload?.videoUrl : undefined,
        filterId: mediaPayload?.filterId,
        poll: mediaPayload?.poll,
        category: mediaPayload?.category ?? 'کافه و روزمره',
        audienceScope: mediaPayload?.audienceScope ?? 'all',
        textBgColor: mediaPayload?.textBgColor,
        textFontId: mediaPayload?.textFontId,
        textColor: mediaPayload?.textColor,
        textAlign: mediaPayload?.textAlign,
        gradientBg:
          imageUrl || mediaPayload?.videoUrl || mediaPayload?.textBgColor
            ? undefined
            : 'from-slate-900 via-slate-800 to-zinc-900',
        caption,
        postedAt: 'هم‌اکنون',
        viewed: false,
        isMe: true,
      },
      Date.now(),
      ttlMs
    );
    setStories((prev) => [newStory, ...prev.filter((s) => !s.isMe)]);
    void (async () => {
      const uploadedImg = newStory.imageUrl
        ? await uploadMediaDataUrlToServer(newStory.imageUrl)
        : undefined;
      const uploadedVid = newStory.videoUrl
        ? await uploadMediaDataUrlToServer(newStory.videoUrl)
        : undefined;
      const netStory: Story = {
        ...newStory,
        isMe: false,
        imageUrl: uploadedImg,
        videoUrl: uploadedVid,
      };
      realtimeClient.send({ type: 'story:create', story: netStory });
      if (firebaseUser?.emailVerified) {
        void createCloudStory(netStory, firebaseUser.uid).catch(() => {});
      }
    })();
  };

  const handleDeleteStory = (storyId: string) => {
    setStories((prev) => prev.filter((s) => s.id !== storyId));
    setActiveStoryId((curr) => (curr === storyId ? null : curr));
    realtimeClient.send({ type: 'story:delete', storyId });
    if (firebaseUser?.emailVerified) {
      void deleteCloudStory(storyId).catch(() => {});
    }
  };

  const handleCreateChat = (payload: {
    title: string;
    kind: Exclude<ChatKind, 'saved'>;
    accessLevel?: ChatAccessLevel;
    memberIds?: string[];
    handle?: string;
    inviteLink?: string;
    avatarUrl?: string;
    avatarGallery?: string[];
    description?: string;
    firstMessage?: string;
  }) => {
    const initials = payload.title
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('');
    const newChatId = `chat-${Date.now()}`;
    const bgChoices = ['bg-teal-600', 'bg-sky-600', 'bg-indigo-600', 'bg-rose-600', 'bg-amber-600'];
    const bg = bgChoices[chats.length % bgChoices.length];

    const messages: Message[] = payload.firstMessage
      ? [
          {
            id: `m-init-${Date.now()}`,
            senderId: 'me',
            senderName: profile.name,
            isMe: true,
            kind: 'text',
            text: payload.firstMessage,
            timestamp: getCurrentPersianTimeLabel(),
            status: 'sent',
          },
        ]
      : [];

    const ownerMember: GroupMember = {
      id: activeAccount.id,
      name: profile.name,
      username: profile.username,
      phone: profile.phone,
      avatarInitials: profile.avatarInitials,
      avatarBg: activeAccount.avatarBg,
      role: 'owner',
    };

    const selectedMembers: GroupMember[] =
      payload.kind === 'group' && Array.isArray(payload.memberIds)
        ? payload.memberIds
            .map((id) => directoryUsers.find((u) => u.id === id))
            .filter((u): u is DirectoryUser => u !== undefined)
            .filter((u) => u.id !== ownerMember.id)
            .map((u) => ({
              id: u.id,
              name: u.name,
              username: u.username,
              phone: u.phone,
              avatarInitials: u.avatarInitials,
              avatarBg: u.avatarBg,
              role: 'member' as const,
            }))
        : [];

    const initialMembers = [ownerMember, ...selectedMembers];
    const resolvedAccessLevel: ChatAccessLevel | undefined =
      payload.kind === 'group' ? (payload.accessLevel ?? 'public') : undefined;

    const created: Chat = {
      id: newChatId,
      title: payload.title,
      kind: payload.kind,
      accessLevel: resolvedAccessLevel,
      bubbleTheme: 'teal',
      handle: payload.handle,
      inviteLink:
        payload.inviteLink ??
        (payload.kind !== 'direct' ? `rubichat.ir/join/${Date.now().toString().slice(-5)}` : undefined),
      avatarUrl: payload.avatarUrl,
      avatarGallery: payload.avatarGallery,
      description:
        payload.description ??
        (payload.kind === 'group'
          ? resolvedAccessLevel === 'private'
            ? 'گروه خصوصی — عضویت فقط با دعوت مدیران'
            : 'گروه عمومی — قابل عضویت با لینک دعوت'
          : undefined),
      avatarInitials: initials || 'گف',
      avatarBg: bg,
      isOnline: payload.kind === 'direct',
      lastSeenText: payload.kind === 'direct' ? 'آنلاین' : undefined,
      membersCount: payload.kind === 'direct' ? undefined : initialMembers.length,
      members: payload.kind === 'direct' ? undefined : initialMembers,
      removedMembers: payload.kind === 'direct' ? undefined : [],
      dailyViews:
        payload.kind === 'direct'
          ? undefined
          : [
              { day: 'شنبه', views: 12 },
              { day: 'یکشنبه', views: 24 },
              { day: 'دوشنبه', views: 18 },
              { day: 'امروز', views: 45 },
            ],
      isPinned: false,
      isMuted: false,
      unreadCount: 0,
      messages,
    };

    setChats((prev) => [created, ...prev]);

    if (payload.avatarUrl && payload.avatarUrl.startsWith('data:')) {
      void uploadMediaDataUrlToServer(payload.avatarUrl).then((uploadedUrl) => {
        if (!uploadedUrl || uploadedUrl === payload.avatarUrl) return;
        setChats((prev) =>
          prev.map((c) =>
            c.id === newChatId
              ? { ...c, avatarUrl: uploadedUrl, avatarGallery: [uploadedUrl] }
              : c
          )
        );
      });
    }
    setFolder('all');
    setActiveChatId(newChatId);
    setMobileThreadOpen(true);
  };

  const handleStartDirectWithUser = (user: DirectoryUser): { ok: boolean; error?: string } => {
    if (user.isDeletedByUser) {
      return {
        ok: false,
        error: 'این کاربر حساب کاربری خود را به‌طور کامل حذف کرده است.',
      };
    }
    if (user.disableIncomingMessages) {
      return {
        ok: false,
        error: `«${user.name}» دریافت پیام مستقیم را در تنظیمات حریم خصوصی خود غیرفعال کرده است.`,
      };
    }

    const existing = chats.find(
      (c) =>
        c.kind === 'direct' &&
        (c.peerUsername?.toLowerCase() === user.username.toLowerCase() || c.title === user.name)
    );

    if (existing) {
      setActiveTab('chats');
      setActiveChatId(existing.id);
      setMobileThreadOpen(true);
      setChats((prev) => markChatAsRead(prev, existing.id));
      return { ok: true };
    }

    const newChatId =
      buildCanonicalDirectChatId(profile.username, user.username) || `chat-dm-${user.id}`;
    const newChat: Chat = {
      id: newChatId,
      title: user.name,
      kind: 'direct',
      peerUsername: user.username,
      peerPhone: user.phone,
      birthDateLabel: user.birthDateLabel,
      showBirthDate: user.showBirthDate,
      birthDateVisibility: user.birthDateVisibility,
      avatarInitials: user.avatarInitials,
      avatarBg: user.avatarBg,
      avatarGallery: user.avatarGallery ?? (user.avatarUrl ? [user.avatarUrl] : undefined),
      isOnline: user.isOnline,
      lastSeenText: user.isOnline ? 'آنلاین' : 'آخرین بازدید اخیراً',
      isPinned: false,
      isMuted: false,
      unreadCount: 0,
      messages: [],
    };
    setChats((prev) => [newChat, ...prev]);
    setActiveTab('chats');
    setFolder('all');
    setActiveChatId(newChatId);
    setMobileThreadOpen(true);
    return { ok: true };
  };

  const handleToggleFollowUser = (userId: string) => {
    setDirectoryUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId || u.isDeletedByUser) return u;
        const nextFollow = !u.isFollowing;
        return {
          ...u,
          isFollowing: nextFollow,
          followersCount: Math.max(0, u.followersCount + (nextFollow ? 1 : -1)),
        };
      })
    );
  };

  const handleAddContact = (
    input: CreateDirectoryContactInput
  ): CreateDirectoryContactResult => {
    const res = createDirectoryContact(directoryUsers, input);
    if (res.ok && res.user) {
      setDirectoryUsers((prev) => [res.user!, ...prev]);
    }
    return res;
  };

  const handleReportMessage = (
    chat: Chat,
    message: Message,
    reason: ReportReason,
    details?: string
  ) => {
    setReports((prev) => {
      const next = createModerationReport(prev, {
        targetType: 'message',
        targetId: message.id,
        chatId: chat.id,
        chatTitle: chat.title,
        reportedUserName: message.senderName,
        reportedUsername: chat.peerUsername ?? `@${message.senderId}`,
        contentPreview: message.text || message.gifTitle || 'پیام رسانه‌ای',
        reason,
        details,
        reporterName: profile.name,
        reporterUsername: profile.username,
      });
      if (next[0]) {
        realtimeClient.send({ type: 'moderation:report_upsert', report: next[0] });
        if (firebaseUser?.emailVerified) {
          void createCloudModerationReport(next[0], firebaseUser.uid).catch(() => {});
        }
      }
      return next;
    });
  };

  const handleReportPost = (post: RubinoPost, reason: ReportReason, details?: string) => {
    setReports((prev) => {
      const next = createModerationReport(prev, {
        targetType: 'post',
        targetId: post.id,
        chatTitle: 'فید روبینو',
        reportedUserName: post.authorName,
        reportedUsername: post.authorHandle,
        contentPreview: post.caption,
        reason,
        details,
        reporterName: profile.name,
        reporterUsername: profile.username,
      });
      if (next[0]) {
        realtimeClient.send({ type: 'moderation:report_upsert', report: next[0] });
      }
      return next;
    });
  };

  const handleReportChat = (chat: Chat, reason: ReportReason, details?: string) => {
    setReports((prev) => {
      const next = createModerationReport(prev, {
        targetType:
          chat.kind === 'channel'
            ? 'channel'
            : chat.kind === 'group'
              ? 'group'
              : 'message',
        targetId: chat.id,
        chatId: chat.id,
        chatTitle: chat.title,
        reportedUserName: chat.title,
        reportedUsername: chat.peerUsername ?? chat.handle ?? `@${chat.id}`,
        contentPreview:
          chat.description ??
          (chat.kind === 'direct'
            ? `گزارش کاربر یا گفتگوی مستقیم با ${chat.title}`
            : `گزارش محتوای مشکوک در ${chat.title}`),
        reason,
        details,
        reporterName: profile.name,
        reporterUsername: profile.username,
      });
      if (next[0]) {
        realtimeClient.send({ type: 'moderation:report_upsert', report: next[0] });
      }
      return next;
    });
  };

  const handleOwnerBroadcastOfficial = (text: string): { ok: boolean; channelsCount: number } => {
    const res = broadcastToOfficialChannels(chats, profile.name, text);
    if (res.deliveredCount === 0) {
      return { ok: false, channelsCount: 0 };
    }
    setChats(res.chats);
    handleUpdateProfile({
      ...profile,
      securityLog: appendSecurityEvent(profile.securityLog, {
        title: 'ارسال اطلاعیه رسمی مالک',
        detail: `اطلاعیه در ${res.deliveredCount} کانال رسمی روبی‌چت منتشر شد.`,
        severity: 'info',
      }),
    });
    return { ok: true, channelsCount: res.deliveredCount };
  };

  const handleLockAppNow = () => {
    setLockPinInput('');
    setLockPatternInput([]);
    setLockError(null);
    handleUpdateProfile({
      ...profile,
      appLockEnabled: true,
      appLockPin: profile.appLockPin || '1234',
      securityLog: appendSecurityEvent(profile.securityLog, {
        title: 'قفل فوری برنامه فعال شد',
        detail: 'صفحه قفل گذرواژه برای حفاظت از گفتگوها فعال گردید.',
        severity: 'info',
      }),
    });
    setIsAppLocked(true);
  };

  const handleUnlockApp = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = verifyAppLockCredentials(profile, {
      pin: lockPinInput,
      pattern: lockPatternInput,
    });
    if (ok) {
      setIsAppLocked(false);
      setLockPinInput('');
      setLockPatternInput([]);
      setLockError(null);
    } else {
      setLockError(
        (profile.appLockMode ?? 'pin') === 'pattern'
          ? 'الگوی رسم‌شده مطابقت ندارد.'
          : 'کد قفل واردشده نادرست است.'
      );
    }
  };

  const handleResolveReport = (reportId: string, action: 'ban_24h' | 'dismiss') => {
    setReports((prevReports) => {
      const res = resolveModerationReport(prevReports, directoryUsers, accounts, reportId, action);
      setDirectoryUsers(res.directoryUsers);
      setAccounts(res.accounts);
      return res.reports;
    });
  };

  const handleInstantBlockMember = (
    chatId: string,
    payload: {
      name: string;
      username?: string;
      messageId?: string;
      reason?: string;
    }
  ) => {
    const res = blockAdminSuspiciousMemberOrMessage({
      chats,
      reports,
      chatId,
      targetName: payload.name,
      targetUsername: payload.username,
      messageId: payload.messageId,
      reason: payload.reason,
      reporterName: profile.name,
    });
    setChats(res.chats);
    setReports(res.reports);
  };

  const handleBiometricUnlock = async () => {
    if (biometricUnlocking) return;
    setBiometricUnlocking(true);
    setLockError(null);
    const res = await verifyDeviceBiometric({
      credentialId: profile.webauthnCredentialId,
    });
    setBiometricUnlocking(false);
    if (res.ok && verifyAppLockCredentials(profile, { biometricVerified: true })) {
      setIsAppLocked(false);
      setLockPinInput('');
      setLockPatternInput([]);
    } else {
      setLockError(res.error ?? 'تایید بیومتریک ناموفق بود. با رمز عددی یا الگو وارد شوید.');
    }
  };

  const biometricAutoAttemptedRef = useRef(false);
  useEffect(() => {
    if (!isAppLocked) {
      biometricAutoAttemptedRef.current = false;
      return;
    }
    setLockNowMs(Date.now());
    const clockTimer = window.setInterval(() => setLockNowMs(Date.now()), 15_000);
    if (
      (profile.appLockMode ?? 'pin') === 'biometric' &&
      profile.webauthnCredentialId &&
      !biometricAutoAttemptedRef.current
    ) {
      biometricAutoAttemptedRef.current = true;
      void handleBiometricUnlock();
    }
    return () => window.clearInterval(clockTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAppLocked, profile.appLockMode, profile.webauthnCredentialId]);

  const handleOwnerOpenUserChat = (target: {
    username: string;
    phone?: string;
    name?: string;
  }) => {
    const targetHandle = normalizeUsername(target.username);
    const cleanPhone = target.phone?.replace(/\s+/g, '') ?? '';

    const dirMatch = directoryUsers.find(
      (u) =>
        u.username.toLowerCase() === targetHandle ||
        (cleanPhone !== '' && u.phone.replace(/\s+/g, '') === cleanPhone)
    );
    const accMatch = accounts.find(
      (a) =>
        a.username.toLowerCase() === targetHandle ||
        (cleanPhone !== '' && a.phone.replace(/\s+/g, '') === cleanPhone)
    );
    const termMatch = terminatedAccounts.find(
      (t) =>
        t.username.toLowerCase() === targetHandle ||
        (cleanPhone !== '' && t.phone.replace(/\s+/g, '') === cleanPhone)
    );

    const resolvedName =
      dirMatch?.name ?? accMatch?.name ?? termMatch?.name ?? target.name ?? targetHandle;
    const resolvedPhone =
      dirMatch?.phone ?? accMatch?.phone ?? termMatch?.phone ?? target.phone;

    const inspectInfo = {
      name: resolvedName,
      username: targetHandle,
      phone: resolvedPhone,
    };
    const builtThreads = buildUserAuditConversations(
      inspectInfo,
      chats,
      SEED_USER_AUDIT_THREADS
    );
    setOwnerInspectTarget(inspectInfo);
    setSelectedInspectThreadId(builtThreads[0]?.id ?? null);

    const existing = chats.find(
      (c) =>
        c.kind === 'direct' &&
        (c.peerUsername?.toLowerCase() === targetHandle ||
          (cleanPhone !== '' && c.peerPhone?.replace(/\s+/g, '') === cleanPhone) ||
          (target.name && c.title === target.name))
    );

    if (existing) {
      setActiveTab('chats');
      setFolder('all');
      setActiveChatId(existing.id);
      setOwnerInspectChatId(existing.id);
      setMobileThreadOpen(true);
      setChats((prev) => markChatAsRead(prev, existing.id));
      return;
    }

    const newChatId = `chat-owner-dm-${Date.now()}`;
    const isPermBanned = Boolean(dirMatch?.isPermanentlyBanned || termMatch);

    const newChat: Chat = {
      id: newChatId,
      title: resolvedName,
      kind: 'direct',
      peerUsername: targetHandle,
      peerPhone: resolvedPhone,
      avatarInitials:
        dirMatch?.avatarInitials ?? accMatch?.avatarInitials ?? (resolvedName.slice(0, 2) || 'ک'),
      avatarBg: dirMatch?.avatarBg ?? accMatch?.avatarBg ?? 'bg-sky-600',
      isOnline: isPermBanned ? false : Boolean(dirMatch?.isOnline ?? true),
      lastSeenText: isPermBanned
        ? 'حساب پاک‌شده (متخلف)'
        : dirMatch?.isOnline
          ? 'آنلاین'
          : 'آخرین بازدید اخیراً',
      isPinned: false,
      isMuted: false,
      unreadCount: 0,
      isPermanentlyBanned: isPermBanned,
      banReasonText: dirMatch?.banReasonText ?? termMatch?.reason,
      messages: [],
    };

    setChats((prev) => [newChat, ...prev]);
    setActiveTab('chats');
    setFolder('all');
    setActiveChatId(newChatId);
    setOwnerInspectChatId(newChatId);
    setMobileThreadOpen(true);
  };

  const handleOwnerTerminateAccount = (
    target: { username: string; phone?: string; name?: string },
    reason?: string
  ): { ok: boolean; error?: string } => {
    const res = permanentlyTerminateAccount({
      accounts,
      directoryUsers,
      chats,
      reports,
      terminatedAccounts,
      activeAccountId,
      target,
      reason,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setAccounts(res.accounts);
    setDirectoryUsers(res.directoryUsers);
    setChats(res.chats);
    setReports(res.reports);
    setTerminatedAccounts(res.terminatedAccounts);
    return { ok: true };
  };

  const handleOwnerImpersonateUser = (target: {
    username: string;
    phone?: string;
    name?: string;
  }) => {
    const targetHandle = normalizeUsername(target.username);
    const cleanPhone = target.phone?.replace(/\s+/g, '') ?? '';

    const dirMatch = directoryUsers.find(
      (u) =>
        u.username.toLowerCase() === targetHandle ||
        (cleanPhone !== '' && u.phone.replace(/\s+/g, '') === cleanPhone)
    );
    let accMatch = accounts.find(
      (a) =>
        a.username.toLowerCase() === targetHandle ||
        (cleanPhone !== '' && a.phone.replace(/\s+/g, '') === cleanPhone)
    );

    if (!accMatch) {
      const resolvedName = dirMatch?.name ?? target.name ?? targetHandle;
      accMatch = {
        id: `acc-imp-${Date.now()}`,
        name: resolvedName,
        username: targetHandle,
        phone: dirMatch?.phone ?? target.phone ?? '09120000000',
        password: 'impersonated_session',
        twoFactorEnabled: false,
        twoFactorPin: '1234',
        bio: dirMatch?.bio ?? '',
        avatarInitials: dirMatch?.avatarInitials ?? (resolvedName.slice(0, 2) || 'ک'),
        avatarBg: dirMatch?.avatarBg ?? 'bg-sky-600',
        followersCount: dirMatch?.followersCount ?? 0,
        followingCount: 12,
        isPrivateRubino: Boolean(dirMatch?.isPrivateRubino),
        disableIncomingMessages: Boolean(dirMatch?.disableIncomingMessages),
        isPremium: dirMatch?.isPremium,
        premiumBadgeIcon: dirMatch?.premiumBadgeIcon,
      };
      setAccounts((prev) => [...prev, accMatch!]);
    }

    // Materialize the target user's private DMs (پیوی‌ها) into active chat list so owner sees all PVs
    const userThreads = buildUserAuditConversations(
      { name: accMatch.name, username: accMatch.username, phone: accMatch.phone },
      chats,
      SEED_USER_AUDIT_THREADS
    );

    let firstImpChatId: string | null = null;
    if (userThreads.length > 0) {
      setChats((prev) => {
        const existingHandles = new Set(
          prev
            .filter((c) => c.kind === 'direct')
            .map((c) => (c.peerUsername ?? '').toLowerCase())
        );
        const createdChats: Chat[] = [];
        for (const t of userThreads) {
          const h = t.peerUsername.toLowerCase();
          if (existingHandles.has(h)) continue;
          const chatId = `imp-dm-${t.id}`;
          if (!firstImpChatId) firstImpChatId = chatId;
          createdChats.push({
            id: chatId,
            title: t.peerName,
            kind: 'direct',
            peerUsername: t.peerUsername,
            peerPhone: t.peerPhone,
            avatarInitials: t.peerAvatarInitials,
            avatarBg: t.peerAvatarBg,
            isOnline: true,
            lastSeenText: 'گفتگوی خصوصی کاربر',
            isPinned: false,
            isMuted: false,
            unreadCount: t.unreadCount,
            messages: t.messages.map((m) => ({
              id: m.id,
              senderId: m.isTargetUser ? 'me' : h,
              senderName: m.senderName,
              isMe: m.isTargetUser,
              kind: 'text',
              text: m.text,
              timestamp: m.timestamp,
              status: 'read',
            })),
          });
        }
        return createdChats.length > 0 ? [...createdChats, ...prev] : prev;
      });
    }

    if (!impersonatedFromOwnerId) {
      setImpersonatedFromOwnerId(activeAccountId);
    }
    applyAccountSwitch(accMatch);
    setShowOwnerDashboard(false);
    setActiveTab('chats');
    setFolder('personal');
    if (firstImpChatId) {
      setActiveChatId(firstImpChatId);
    }
    setMobileThreadOpen(false);
  };

  const handleExitImpersonation = () => {
    if (!impersonatedFromOwnerId) return;
    const ownerAcc =
      accounts.find((a) => a.id === impersonatedFromOwnerId) ??
      accounts.find((a) => a.isOwner) ??
      accounts[0];
    setImpersonatedFromOwnerId(null);
    if (ownerAcc) {
      applyAccountSwitch(ownerAcc);
    }
  };

  const handleSendSupportUserMessage = async (
    ticket: SupportTicket,
    text: string,
    mode: SupportAssistantMode | 'specialist' = 'specialist'
  ) => {
    // Only specialist tickets go to Manager / Owner Inbox, WS, and Firestore.
    if (mode !== 'specialist') {
      return;
    }

    const wasAlreadyInQueue =
      ticket.status === 'waiting_agent' || ticket.status === 'agent_replied';

    let nextTickets = appendSupportMessage(
      supportTickets,
      ticket,
      {
        sender: 'user',
        senderName: profile.name,
        text,
        escalated: true,
      },
      {
        status: ticket.status === 'agent_replied' ? 'agent_replied' : 'waiting_agent',
        category: 'پشتیبانی زنده (کارشناس)',
        incrementOwnerUnread: true,
      }
    );

    if (!wasAlreadyInQueue) {
      nextTickets = appendSupportMessage(
        nextTickets,
        ticket,
        {
          sender: 'ai',
          senderName: 'سیستم پشتیبانی روبی‌چت',
          text: `${profile.name} عزیز، پیام شما مستقیم به صف کارشناس پشتیبانی و مدیر ارسال شد. لطفاً منتظر پاسخ کارشناس بمانید.`,
          escalated: true,
        },
        { status: 'waiting_agent' }
      );
    }

    setSupportTickets(nextTickets);
    const latestTicket = nextTickets.find((t) => t.id === ticket.id);
    if (latestTicket) {
      realtimeClient.send({ type: 'support:ticket_upsert', ticket: latestTicket });
      if (firebaseUser?.emailVerified) {
        void upsertCloudSupportTicket(latestTicket, firebaseUser.uid).catch(() => {});
      }
    }
  };

  const handleEscalateSupport = (ticketId: string) => {
    setSupportTickets((prev) => {
      const next = escalateTicketToSpecialist(prev, ticketId, profile.name);
      const updated = next.find((t) => t.id === ticketId);
      if (updated) {
        realtimeClient.send({ type: 'support:ticket_upsert', ticket: updated });
      }
      return next;
    });
  };

  const handleCloseSupportTicketByUser = (ticketId: string) => {
    setSupportTickets((prev) => {
      const next = prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: 'resolved' as const,
              updatedAt: getCurrentPersianTimeLabel(),
              unreadByUser: 0,
            }
          : t
      );
      const updated = next.find((t) => t.id === ticketId);
      if (updated) {
        realtimeClient.send({ type: 'support:ticket_upsert', ticket: updated });
      }
      return next;
    });
  };

  const handleOwnerSupportReply = (
    ticketId: string,
    text: string,
    markResolved = false
  ) => {
    const target = supportTickets.find((t) => t.id === ticketId);
    if (!target) return;
    setSupportTickets((prev) => {
      const next = appendSupportMessage(
        prev,
        target,
        {
          sender: 'agent',
          senderName: 'کارشناس پشتیبانی',
          text,
        },
        {
          status: markResolved ? 'resolved' : 'agent_replied',
          incrementUserUnread: true,
        }
      );
      const updated = next.find((t) => t.id === ticketId);
      if (updated) {
        realtimeClient.send({ type: 'support:ticket_upsert', ticket: updated });
      }
      return next;
    });
  };

  const handleOwnerUpdateTicketStatus = (
    ticketId: string,
    nextStatus: 'resolved' | 'agent_replied'
  ) => {
    setSupportTickets((prev) => {
      const next = setSupportTicketStatusBySpecialist(prev, ticketId, nextStatus);
      const updated = next.find((t) => t.id === ticketId);
      if (updated) {
        realtimeClient.send({ type: 'support:ticket_upsert', ticket: updated });
      }
      return next;
    });
  };

  const handleForwardTarget = (targetChatId: string) => {
    if (!forwardPayload || isActiveAccountBanned) return;

    const toForwardedMessage = (sourceMsg: Message, idx = 0): Message => ({
      id: `m-fwd-${Date.now()}-${idx}`,
      senderId: 'me',
      senderName: profile.name,
      isMe: true,
      kind: sourceMsg.kind === 'gif'
        ? 'gif'
        : sourceMsg.kind === 'sticker'
          ? 'sticker'
          : sourceMsg.kind === 'image'
            ? 'image'
            : sourceMsg.kind === 'video'
              ? 'video'
              : sourceMsg.kind === 'file'
                ? 'file'
                : sourceMsg.kind === 'voice'
                  ? 'voice'
                  : 'text',
      imageUrl: sourceMsg.imageUrl,
      videoUrl: sourceMsg.videoUrl,
      videoPosterUrl: sourceMsg.videoPosterUrl,
      videoDurationSec: sourceMsg.videoDurationSec,
      audioUrl: sourceMsg.audioUrl,
      voiceDurationSec: sourceMsg.voiceDurationSec,
      fileName: sourceMsg.fileName,
      fileSizeLabel: sourceMsg.fileSizeLabel,
      fileUrl: sourceMsg.fileUrl,
      fileMimeType: sourceMsg.fileMimeType,
      gifTitle: sourceMsg.gifTitle,
      gifSubtitle: sourceMsg.gifSubtitle,
      gifEmoji: sourceMsg.gifEmoji,
      gifGradient: sourceMsg.gifGradient,
      gifImageUrl: sourceMsg.gifImageUrl,
      stickerId: sourceMsg.stickerId,
      stickerTitle: sourceMsg.stickerTitle,
      stickerAnimation: sourceMsg.stickerAnimation,
      stickerEffect: sourceMsg.stickerEffect,
      text: sourceMsg.text || forwardPayload.previewLabel,
      timestamp: getCurrentPersianTimeLabel(),
      status: 'delivered',
      isForwarded: true,
    });

    if (forwardPayload.messages && forwardPayload.messages.length > 0) {
      const forwardedBatch = forwardPayload.messages.map((m, idx) => toForwardedMessage(m, idx));
      setChats((prev) => {
        let next = prev;
        for (const msg of forwardedBatch) {
          next = addMessageToChat(next, targetChatId, msg);
        }
        return next;
      });
    } else {
      const msg: Message = forwardPayload.post
        ? {
            id: `m-fwd-${Date.now()}`,
            senderId: 'me',
            senderName: profile.name,
            isMe: true,
            kind: 'post_share',
            text: forwardPayload.post.caption,
            sharedPostAuthor: forwardPayload.post.authorName,
            sharedPostCaption: forwardPayload.post.caption,
            timestamp: getCurrentPersianTimeLabel(),
            status: 'delivered',
            isForwarded: true,
          }
        : forwardPayload.message
          ? toForwardedMessage(forwardPayload.message, 0)
          : {
              id: `m-fwd-${Date.now()}`,
              senderId: 'me',
              senderName: profile.name,
              isMe: true,
              kind: 'text',
              text: forwardPayload.previewLabel,
              timestamp: getCurrentPersianTimeLabel(),
              status: 'delivered',
              isForwarded: true,
            };

      setChats((prev) => addMessageToChat(prev, targetChatId, msg));
    }

    setActiveTab('chats');
    setActiveChatId(targetChatId);
    setMobileThreadOpen(true);
  };

  const handleTogglePinChatWithLimit = (chatId: string) => {
    setChats((prev) => togglePinChat(prev, chatId));
  };

  const handleExecuteWalletOp = (_input: WalletOperationInput) => {
    return {
      ok: false,
      error: 'کیف پول هوشمند روبی‌پی به‌زودی فعال می‌شود.',
    };
  };

  const handleStartOnlineCall = (chat: Chat, callType: 'voice' | 'video') => {
    if (chat.isDeletedByUser || chat.isPermanentlyBanned) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const callId = `call_${Date.now()}`;
    setCallConnected(false);
    setCallPeerOnline(null);
    setActiveCall({ chat, callType, callId } as { chat: Chat; callType: 'voice' | 'video' });
    realtimeClient.send({
      type: 'call:signal',
      signal: 'offer',
      callId,
      chatId: chat.id,
      targetUsername: chat.peerUsername ?? '',
      fromUsername: profile.username,
      fromName: profile.name,
      callType,
    });
  };

  const handleEndCall = (durationSec: number) => {
    if (!activeCall) return;
    const callWithId = activeCall as { chat: Chat; callType: 'voice' | 'video'; callId?: string };
    if (callWithId.callId) {
      realtimeClient.send({
        type: 'call:signal',
        signal: 'end',
        callId: callWithId.callId,
        targetUsername: activeCall.chat.peerUsername ?? '',
      });
    }
    const newCall: CallRecord = {
      id: `call-${Date.now()}`,
      chatId: activeCall.chat.id,
      contactName: activeCall.chat.title,
      avatarInitials: activeCall.chat.avatarInitials,
      avatarBg: activeCall.chat.avatarBg,
      callType: activeCall.callType,
      direction: 'outgoing',
      durationText: durationSec > 0 ? formatCallDuration(durationSec) : 'لغو شد',
      timeText: `امروز · ${getCurrentPersianTimeLabel()}`,
    };
    setCalls((prev) => [newCall, ...prev]);
    void fetch('/api/calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ call: newCall }),
    }).catch(() => {});
    setCallConnected(false);
    setCallPeerOnline(null);
    setActiveCall(null);
  };

  const clearBrowserCacheEntries = async (category?: CacheMediaCategory) => {
    try {
      if (typeof window === 'undefined' || !('caches' in window)) return;
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((k) => !category || k.toLowerCase().includes(category))
          .map((k) => window.caches.delete(k))
      );
    } catch {
      // Ignore Cache API errors in restricted contexts
    }
  };

  const handleClearCacheCategory = (category: CacheMediaCategory) => {
    const res = clearCacheByCategory(cacheBuckets, category);
    setCacheBuckets(res.buckets);
    void clearBrowserCacheEntries(category);
    return { freedMb: res.freedMb, freedFiles: res.freedFiles };
  };

  const handleClearSingleBucket = (bucketId: string) => {
    const res = clearSingleCacheBucket(cacheBuckets, bucketId);
    setCacheBuckets(res.buckets);
    return { freedMb: res.freedMb, freedFiles: res.freedFiles };
  };

  const handleClearOldMediaCaches = () => {
    const res = clearOldMediaCaches(cacheBuckets, 30);
    setCacheBuckets(res.buckets);
    return {
      freedMb: res.freedMb,
      freedFiles: res.freedFiles,
      cleanedCount: res.cleanedCount,
    };
  };

  const handleClearAllCaches = () => {
    const res = clearAllCacheBuckets(cacheBuckets);
    setCacheBuckets(res.buckets);
    void clearBrowserCacheEntries();
    return { freedMb: res.freedMb, freedFiles: res.freedFiles };
  };

  const handleScanQrPayload = (rawPayload: string): { ok: boolean; message: string } => {
    const parsed = parseRubiChatQrPayload(rawPayload);
    if (parsed.type === 'invalid') {
      return { ok: false, message: parsed.error };
    }

    if (parsed.type === 'user') {
      const targetUser = directoryUsers.find(
        (u) => u.username.toLowerCase() === parsed.username.toLowerCase()
      );
      if (!targetUser) {
        return {
          ok: false,
          message: `کاربری با شناسه ${parsed.username} در شبکه روبی‌چت یافت نشد.`,
        };
      }
      const res = handleStartDirectWithUser(targetUser);
      if (!res.ok) {
        return { ok: false, message: res.error ?? 'امکان شروع گفتگو با این کاربر وجود ندارد.' };
      }
      return {
        ok: true,
        message: `گفتگو با ${targetUser.name} (${targetUser.username}) باز شد.`,
      };
    }

    const currentMember: GroupMember = {
      id: activeAccount.id,
      name: profile.name,
      username: profile.username,
      phone: profile.phone,
      avatarInitials: profile.avatarInitials,
      avatarBg: activeAccount.avatarBg,
      role: 'member',
    };

    const joinRes = joinPublicChatBySlug(chats, parsed.slug, currentMember);
    if (!joinRes.ok || !joinRes.targetChat) {
      return {
        ok: false,
        message: joinRes.error ?? 'امکان عضویت از طریق این کد QR وجود ندارد.',
      };
    }

    setChats(joinRes.chats);
    setActiveTab('chats');
    setFolder('all');
    setActiveChatId(joinRes.targetChat.id);
    setMobileThreadOpen(true);

    return {
      ok: true,
      message: joinRes.joinedNew
        ? `عضویت در «${joinRes.targetChat.title}» با موفقیت انجام شد.`
        : `گفتگوی «${joinRes.targetChat.title}» باز شد.`,
    };
  };

  const supportWaitingCount = useMemo(
    () =>
      filterOwnerVisibleTickets(supportTickets).filter(
        (t) => t.status === 'waiting_agent' || t.unreadByOwner > 0
      ).length,
    [supportTickets]
  );

  const isOwnerViewer = useMemo(
    () =>
      isAppOwner({
        username: profile.username,
        phone: profile.phone,
        isOwner: Boolean(profile.isOwner || activeAccount.isOwner),
      }),
    [profile.username, profile.phone, profile.isOwner, activeAccount.isOwner]
  );

  const unreadBroadcastsCount = useMemo(
    () => getUnreadBroadcastsCount(broadcasts, seenBroadcastIds),
    [broadcasts, seenBroadcastIds]
  );

  const showMobileHeader = !(activeTab === 'chats' && mobileThreadOpen);
  const fontScaleClass =
    profile.fontSize === 'small'
      ? 'text-[13px]'
      : profile.fontSize === 'large'
        ? 'text-[16px]'
        : 'text-[14px]';

  const templateRootClass =
    profile.templateStyle === 'obsidian_8k'
      ? 'bg-slate-950 text-slate-100'
      : profile.templateStyle === 'silk_light'
        ? 'bg-gradient-to-br from-rose-50/40 via-slate-50 to-sky-50/40 dark:from-slate-950 dark:to-slate-900 text-slate-900 dark:text-slate-100'
        : profile.templateStyle === 'minimal_pro'
          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100'
          : profile.templateStyle === 'classic'
            ? 'bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100'
            : 'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100';

  if (isLoggedOut) {
    return (
      <MotionConfig reducedMotion="user">
        <div
          data-accent={profile.accentTheme}
          data-template={profile.templateStyle ?? 'glass_pro'}
          data-ui-font={profile.uiFont ?? 'vazirmatn'}
          className={`h-dvh w-screen overflow-hidden flex items-center justify-center ${templateRootClass} ${fontScaleClass}`}
        >
          <AppIntroOverlay
            open={!introCompleted}
            onFinish={() => setIntroCompleted(true)}
          />
          <AchaemenidPresentationOverlay
            open={introCompleted && !presentationCompleted}
            onFinish={() => setPresentationCompleted(true)}
          />
          <AuthAccountModal
            open
            mode={authModalState.mode}
            accounts={accounts}
            directoryUsers={directoryUsers}
            terminatedAccounts={terminatedAccounts}
            selfDeletedAccounts={selfDeletedAccounts}
            serverPhones={registeredPhones}
            isPremiumActive={Boolean(profile.isPremium)}
            authTemplateId={profile.authTemplateId ?? 'aurora_live'}
            targetAccount={authModalState.targetAccount}
            canDismiss={false}
            onClose={() => {}}
            onChangeAuthTemplate={(tpl) =>
              handleUpdateProfile({ ...profile, authTemplateId: tpl })
            }
            onConsumeBackupCode={handleConsumeBackupCode}
            onCompleteRegister={handleCompleteRegister}
            onCompleteSwitch={(accountId, updatedBackupCodes) => {
              const acc = accounts.find((a) => a.id === accountId);
              if (acc) {
                applyAccountSwitch(
                  updatedBackupCodes ? { ...acc, twoFactorBackupCodes: updatedBackupCodes } : acc
                );
              }
            }}
          />
          <OfflineIndicator queuedCount={offlineQueue.length} />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div
      data-accent={profile.accentTheme}
      data-template={profile.templateStyle ?? 'glass_pro'}
      data-ui-font={profile.uiFont ?? 'vazirmatn'}
      className={`h-dvh w-screen overflow-hidden flex flex-col lg:flex-row ${templateRootClass} ${fontScaleClass}`}
    >
      <AppIntroOverlay
        open={!introCompleted}
        onFinish={() => setIntroCompleted(true)}
      />
      <AchaemenidPresentationOverlay
        open={introCompleted && !presentationCompleted}
        onFinish={() => setPresentationCompleted(true)}
      />
      {/* Persistent Owner Impersonation Banner */}
      {impersonatedFromOwnerId && (
        <div
          data-testid="owner-impersonation-banner"
          className="fixed top-2 left-1/2 -translate-x-1/2 z-[65] max-w-xl w-[calc(100%-1rem)] rounded-2xl bg-slate-950 text-white px-4 py-2.5 shadow-2xl border border-white/15 flex items-center justify-between gap-2.5"
        >
          <p className="text-xs font-extrabold truncate">
            در حال مشاهده حساب و پیوی‌های «{profile.name}» ({profile.username})
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="owner-copy-username-btn"
              aria-label="Copy Username"
              onClick={() => {
                let copied = false;
                if (typeof document !== 'undefined') {
                  try {
                    const ta = document.createElement('textarea');
                    ta.value = profile.username;
                    ta.setAttribute('readonly', '');
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    copied = document.execCommand('copy');
                    document.body.removeChild(ta);
                  } catch {
                    // ignore fallback error
                  }
                }
                if (!copied && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                  void navigator.clipboard.writeText(profile.username).catch(() => {
                    // ignore clipboard permission denial cleanly
                  });
                }
                setCopiedOwnerUsername(true);
                window.setTimeout(() => setCopiedOwnerUsername(false), 1800);
              }}
              className="min-h-[32px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {copiedOwnerUsername ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی آیدی</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="owner-exit-impersonation-btn"
              onClick={handleExitImpersonation}
              className="min-h-[32px] px-3 rounded-xl bg-white text-slate-950 text-[11px] font-extrabold hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              بازگشت به حساب مالک
            </button>
          </div>
        </div>
      )}

      {/* Live Incoming Call Banner */}
      {incomingCall && (
        <div
          role="dialog"
          aria-label="تماس ورودی آنلاین"
          data-testid="incoming-call-banner"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[75] w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-slate-950 text-white p-3.5 shadow-2xl border border-white/15 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold truncate">
              {incomingCall.callType === 'video' ? 'تماس تصویری ورودی' : 'تماس صوتی ورودی'} از {incomingCall.fromName}
            </p>
            <p className="text-[11px] text-slate-300 truncate" dir="ltr">
              {incomingCall.fromUsername}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                realtimeClient.send({
                  type: 'call:signal',
                  signal: 'accept',
                  callId: incomingCall.callId,
                  targetUsername: incomingCall.fromUsername,
                });
                const peerChat =
                  chats.find((c) => c.id === incomingCall.chatId) ??
                  chats.find(
                    (c) => c.peerUsername?.toLowerCase() === incomingCall.fromUsername.toLowerCase()
                  ) ?? {
                    id: incomingCall.chatId || `chat-call-${Date.now()}`,
                    title: incomingCall.fromName,
                    kind: 'direct' as const,
                    peerUsername: incomingCall.fromUsername,
                    avatarInitials: incomingCall.fromName.slice(0, 2) || 'ک',
                    avatarBg: 'bg-slate-900',
                    isOnline: true,
                    isPinned: false,
                    isMuted: false,
                    unreadCount: 0,
                    messages: [],
                  };
                setCallConnected(true);
                setCallPeerOnline(true);
                setActiveCall({
                  chat: peerChat,
                  callType: incomingCall.callType,
                  callId: incomingCall.callId,
                } as { chat: Chat; callType: 'voice' | 'video' });
                setIncomingCall(null);
              }}
              className="min-h-[34px] px-3 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              پاسخ
            </button>
            <button
              type="button"
              onClick={() => {
                realtimeClient.send({
                  type: 'call:signal',
                  signal: 'reject',
                  callId: incomingCall.callId,
                  targetUsername: incomingCall.fromUsername,
                });
                setIncomingCall(null);
              }}
              className="min-h-[34px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
            >
              رد
            </button>
          </div>
        </div>
      )}

      {/* Contact Join Notification Banner */}
      {contactJoinBanner && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-20 left-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-slate-950 text-white px-4 py-3 shadow-2xl border border-white/15 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BellRing className="w-5 h-5 text-white shrink-0" />
            <p className="text-xs font-bold leading-relaxed">{contactJoinBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setContactJoinBanner(null)}
            aria-label="بستن اعلان پیوستن مخاطب"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Top App Bar */}
      {showMobileHeader && (
        <header className="lg:hidden h-[52px] shrink-0 px-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-slate-950 dark:bg-white flex items-center justify-center text-white dark:text-slate-950 font-extrabold text-sm shrink-0">
              ر
            </div>
            <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
              روبی‌چت
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <DayNightSwitch
              isDark={isDark}
              onToggle={() => setIsDark((v) => !v)}
              size="sm"
              testId="mobile-day-night-toggle"
            />
            <button
              type="button"
              data-testid="mobile-global-notifications-bell-btn"
              onClick={() => setNotificationsBellOpen(true)}
              aria-label="اطلاعیه‌ها و به‌روزرسانی‌های برنامه"
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadBroadcastsCount > 0 && (
                <span className="absolute top-1.5 left-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadBroadcastsCount > 9 ? '+۹' : toPersianDigits(unreadBroadcastsCount)}
                </span>
              )}
            </button>
          </div>
        </header>
      )}

      {/* Navigation Rail */}
      <NavRail
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'chats') setMobileThreadOpen(false);
        }}
        totalUnreadChats={totalUnreadChats}
        missedCallsCount={missedCallsCount}
        unreadBroadcastsCount={unreadBroadcastsCount}
        onOpenNotifications={() => setNotificationsBellOpen(true)}
        hideMobileBottomBar={activeTab === 'chats' && mobileThreadOpen}
        isDark={isDark}
        onToggleDark={() => setIsDark((v) => !v)}
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {/* Mandatory First-Entry Permissions Onboarding Modal */}
        {!isLoggedOut &&
          !isAppLocked &&
          introCompleted &&
          presentationCompleted &&
          !isAutostartBypassRequested() &&
          !hasCompletedPermissionsOnboarding &&
          hasUnrequestedPermissions(devicePermissions) && (
            <div
              role="dialog"
              aria-modal="true"
              data-testid="permissions-onboarding-modal"
              className="fixed inset-0 z-[72] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4"
            >
              <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
                <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold truncate">
                        تایید دسترسی‌های ضروری روبی‌چت
                      </h2>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        برای دریافت اعلان پیام‌ها، ارسال ویس و تماس آنلاین مجوزها را تایید کنید
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-2.5 max-h-[55vh] overflow-y-auto">
                  {DEVICE_PERMISSION_ITEMS.map((item) => {
                    const status = devicePermissions[item.key];
                    const isGranted = status === 'granted';
                    const Icon =
                      item.key === 'notifications'
                        ? Bell
                        : item.key === 'microphone'
                          ? Mic
                          : item.key === 'camera'
                            ? Camera
                            : ImageIcon;
                    return (
                      <div
                        key={item.key}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        {isGranted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-extrabold shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>تایید شد</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`onboarding-perm-${item.key}`}
                            onClick={() => void handleRequestDevicePermission(item.key)}
                            className="min-h-[34px] px-3 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
                          >
                            فعال‌سازی
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="px-4 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
                  <button
                    type="button"
                    data-testid="permissions-confirm-all-btn"
                    disabled={permissionsRequestingAll}
                    onClick={() => void handleConfirmAllPermissions()}
                    className="w-full min-h-[44px] rounded-2xl bg-slate-950 hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {permissionsRequestingAll
                        ? 'در حال ثبت و فعال‌سازی دسترسی‌ها...'
                        : 'تایید و فعال‌سازی همه دسترسی‌ها'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* Main Workspace */}
        <main className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
        {activeTab === 'chats' && (
          <div className="flex-1 flex min-w-0 min-h-0">
            <div
              className={`${
                mobileThreadOpen ? 'hidden lg:flex' : 'flex'
              } w-full lg:w-auto h-full min-h-0`}
            >
              <ChatListPane
                chats={filteredChats}
                allChats={chats}
                directoryUsers={directoryUsers}
                activeChatId={activeChatId}
                folder={folder}
                enabledFolders={profile.enabledFolders}
                searchQuery={searchQuery}
                blockedUsernames={blockedUsernames}
                archiveLockEnabled={archiveLock.enabled}
                onFolderChange={handleFolderChange}
                onSearchChange={setSearchQuery}
                onSelectChat={handleSelectChat}
                onOpenNewChat={() => {
                  setNewChatInitialMode('directory');
                  setShowNewChatModal(true);
                }}
                onToggleFollowUser={handleToggleFollowUser}
                onMessageDirectoryUser={handleStartDirectWithUser}
                onToggleArchiveChat={(chatId) => setChats((prev) => toggleArchiveChat(prev, chatId))}
                onDeleteChat={handleDeleteChat}
                onClearChatHistory={handleClearChatHistory}
                onToggleBlockChatPeer={handleToggleBlockChatPeer}
                onTogglePinChat={handleTogglePinChatWithLimit}
                onToggleMuteChat={(chatId) => setChats((prev) => toggleMuteChat(prev, chatId))}
                drafts={drafts}
                isDark={isDark}
                onToggleDark={() => setIsDark((v) => !v)}
              />
            </div>

            <div
              className={`${
                mobileThreadOpen ? 'flex' : 'hidden lg:flex'
              } flex-1 min-w-0 h-full min-h-0`}
            >
              <ChatThreadPane
                chat={activeChat}
                currentUserId={activeAccount.id}
                currentUserUsername={profile.username}
                isTyping={typingChatId !== null && typingChatId === activeChat?.id}
                isBanned={isActiveAccountBanned}
                isPremium={Boolean(profile.isPremium)}
                myBadgeIcon={profile.premiumBadgeIcon}
                autoTranslateEnabled={Boolean(profile.autoTranslateMessages)}
                chatWallpaper={profile.chatWallpaper}
                chatThreadTemplate={profile.chatThreadTemplate ?? 'aurora_glass'}
                liveShimmer8kEnabled={profile.liveShimmer8kEnabled ?? true}
                draftText={activeChat ? drafts[activeChat.id] ?? '' : ''}
                deviceGalleryItems={deviceGalleryItems}
                ownerInspectMode={ownerInspectChatId !== null && activeChat?.id === ownerInspectChatId}
                ownerInspectTarget={ownerInspectTarget}
                ownerInspectThreads={ownerInspectThreads}
                selectedInspectThreadId={selectedInspectThreadId}
                onSelectInspectThread={(tid) => setSelectedInspectThreadId(tid)}
                onTerminateInspectedUser={(target) => handleOwnerTerminateAccount(target)}
                onExitOwnerInspect={() => {
                  setOwnerInspectChatId(null);
                  setOwnerInspectTarget(null);
                  setSelectedInspectThreadId(null);
                }}
                onOwnerTerminateChatUser={(targetChat) => {
                  handleOwnerTerminateAccount({
                    username: targetChat.peerUsername ?? targetChat.title,
                    phone: targetChat.peerPhone,
                    name: targetChat.title,
                  });
                }}
                onAddDeviceGalleryItems={handleAddDeviceGalleryItems}
                onDraftChange={(chatId, nextText) => {
                  setDrafts((prev) => setChatDraft(prev, chatId, nextText));
                  const typing = nextText.trim().length > 0;
                  realtimeClient.send({
                    type: 'chat:typing',
                    chatId,
                    username: profile.username,
                    name: profile.name,
                    isTyping: typing,
                  });
                  if (typingEmitTimerRef.current) window.clearTimeout(typingEmitTimerRef.current);
                  if (typing) {
                    typingEmitTimerRef.current = window.setTimeout(() => {
                      realtimeClient.send({
                        type: 'chat:typing',
                        chatId,
                        username: profile.username,
                        name: profile.name,
                        isTyping: false,
                      });
                    }, 2200);
                  }
                }}
                onChangeThreadTemplate={(tpl) =>
                  handleUpdateProfile({ ...profile, chatThreadTemplate: tpl })
                }
                onChangeBubbleTheme={(chatId, themeId) =>
                  setChats((prev) => updateChatDetails(prev, chatId, { bubbleTheme: themeId }))
                }
                onBackMobile={() => setMobileThreadOpen(false)}
                onSendMessage={handleSendMessage}
                onAddChannelComment={handleAddChannelComment}
                onVotePoll={handleVotePoll}
                onTogglePollClose={handleTogglePollClose}
                onSendScheduledNow={handleSendScheduledNow}
                onEditMessage={(chatId, messageId, newText) => {
                  setChats((prev) =>
                    editMessageInChat(prev, chatId, messageId, newText, getCurrentPersianTimeLabel())
                  );
                  realtimeClient.send({ type: 'chat:edit', chatId, messageId, text: newText });
                }}
                onToggleReaction={(chatId, messageId, emoji) => {
                  setChats((prev) => toggleReactionOnMessage(prev, chatId, messageId, emoji));
                  realtimeClient.send({ type: 'chat:reaction', chatId, messageId, emoji });
                }}
                onDeleteMessage={(chatId, messageId, mode) => {
                  setChats((prev) => deleteMessageWithMode(prev, chatId, messageId, mode));
                  if (mode === 'everyone') {
                    realtimeClient.send({ type: 'chat:delete', chatId, messageId, mode });
                  }
                }}
                onBatchDeleteMessages={(chatId, messageIds, mode) => {
                  setChats((prev) => deleteMessagesBatchWithMode(prev, chatId, messageIds, mode));
                  if (mode === 'everyone') {
                    for (const messageId of messageIds) {
                      realtimeClient.send({ type: 'chat:delete', chatId, messageId, mode });
                    }
                  }
                }}
                onPinMessage={(chatId, messageId) =>
                  setChats((prev) => pinMessageInChat(prev, chatId, messageId))
                }
                onForwardMessage={(msg) =>
                  setForwardPayload({
                    previewLabel: msg.text || msg.gifTitle || 'پیام رسانه‌ای',
                    message: msg,
                  })
                }
                onBatchForwardMessages={(messages) => {
                  if (messages.length === 0) return;
                  setForwardPayload({
                    previewLabel:
                      messages.length === 1
                        ? messages[0].text || messages[0].gifTitle || 'پیام رسانه‌ای'
                        : `${messages.length.toLocaleString('fa-IR')} پیام انتخاب‌شده`,
                    messages,
                  });
                }}
                onReportMessage={handleReportMessage}
                onReportChat={handleReportChat}
                antiPhishingEnabled={profile.antiPhishingEnabled !== false}
                onOpenGroupChannelInfo={(chat, section) =>
                  setInfoModalState({ chatId: chat.id, section: section ?? 'overview' })
                }
                onTogglePinChat={handleTogglePinChatWithLimit}
                onToggleMuteChat={(chatId) => setChats((prev) => toggleMuteChat(prev, chatId))}
                onToggleArchiveChat={(chatId) => setChats((prev) => toggleArchiveChat(prev, chatId))}
                onStartCall={handleStartOnlineCall}
              />
            </div>
          </div>
        )}

        {activeTab === 'rubino' && (
          <RubinoFeed
            posts={posts}
            stories={stories}
            rubinoActivity={rubinoActivity}
            profile={profile}
            activeAccount={activeAccount}
            directoryUsers={directoryUsers}
            chats={chats}
            deviceGalleryItems={deviceGalleryItems}
            externalViewedHandle={rubinoTargetHandle}
            onClearExternalViewedHandle={() => setRubinoTargetHandle(null)}
            isBanned={isActiveAccountBanned}
            onOpenStory={handleOpenStory}
            onOpenAddStory={() => setShowAddStoryModal(true)}
            onMarkActivityRead={() =>
              setRubinoActivity((prev) => markAllRubinoActivityRead(prev))
            }
            onToggleLike={(postId) => {
              const target = posts.find((p) => p.id === postId);
              const actor = {
                id: activeAccount.id,
                name: profile.name,
                username: profile.username,
                avatarInitials: profile.avatarInitials,
                avatarBg: activeAccount.avatarBg || 'bg-slate-900',
                avatarUrl: profile.rubinoAvatarUrl ?? profile.avatarUrl,
              };
              const willLike = target ? !target.likedByMe : true;
              setPosts((prev) => toggleLikePost(prev, postId, actor));
              realtimeClient.send({
                type: 'rubino:post_like',
                postId,
                liked: willLike,
                actor,
              });
              if (target && !target.likedByMe) {
                setRubinoActivity((prev) =>
                  prependRubinoActivityEvent(prev, {
                    actorName: profile.name,
                    actorHandle: profile.username,
                    actorInitials: profile.avatarInitials,
                    actorBg: activeAccount.avatarBg || 'bg-slate-900',
                    type: 'like',
                    postId: target.id,
                    postCaption: target.caption.slice(0, 60),
                    postImageUrl: target.imageUrl,
                  })
                );
              }
            }}
            onToggleSave={(postId) => setPosts((prev) => toggleSavePost(prev, postId))}
            onAddComment={(postId, text, replyMeta) => {
              const target = posts.find((p) => p.id === postId);
              setPosts((prev) =>
                addCommentToPost(prev, postId, profile.name, text, {
                  parentCommentId: replyMeta?.parentCommentId,
                  replyToAuthorName: replyMeta?.replyToAuthorName,
                  authorHandle: profile.username,
                  avatarInitials: profile.avatarInitials,
                  avatarBg: activeAccount.avatarBg || 'bg-teal-600',
                })
              );
              if (text.trim()) {
                const commentPayload = {
                  id: `rc-${Date.now()}`,
                  authorName: profile.name,
                  authorHandle: profile.username,
                  avatarInitials: profile.avatarInitials,
                  avatarBg: activeAccount.avatarBg || 'bg-teal-600',
                  text: text.trim(),
                  createdAt: 'هم‌اکنون',
                  parentCommentId: replyMeta?.parentCommentId,
                  replyToAuthorName: replyMeta?.replyToAuthorName,
                };
                realtimeClient.send({ type: 'rubino:post_comment', postId, comment: commentPayload });
              }
              if (target && text.trim()) {
                setRubinoActivity((prev) =>
                  prependRubinoActivityEvent(prev, {
                    actorName: profile.name,
                    actorHandle: profile.username,
                    actorInitials: profile.avatarInitials,
                    actorBg: activeAccount.avatarBg || 'bg-teal-600',
                    type: 'comment',
                    postId: target.id,
                    postCaption: target.caption.slice(0, 60),
                    postImageUrl: target.imageUrl,
                    commentText: text.trim().slice(0, 80),
                  })
                );
              }
            }}
            onSharePostToChat={(post) =>
              setForwardPayload({
                previewLabel: `پست روبینو: ${post.caption}`,
                post,
              })
            }
            onAddDeviceGalleryItems={handleAddDeviceGalleryItems}
            onCreatePost={(payload: {
              category?: Exclude<RubinoCategory, 'همه'>;
              location?: string;
              caption: string;
              hashtags?: string[];
              imageUrl: string;
              mediaType?: 'image' | 'video';
              videoUrl?: string;
              visibilityScope?: PrivacyAudienceScope;
            }) => {
              if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
              const mergedTags =
                payload.hashtags && payload.hashtags.length > 0
                  ? payload.hashtags
                  : extractHashtags(payload.caption);
              const postId = `post-${Date.now()}`;
              const newPost: RubinoPost = {
                id: postId,
                authorName: profile.name,
                authorHandle: profile.username,
                avatarInitials: profile.avatarInitials,
                avatarBg: activeAccount.avatarBg || 'bg-teal-600',
                avatarUrl: profile.rubinoAvatarUrl ?? profile.avatarUrl,
                category: payload.category ?? 'عکاسی',
                location: payload.location ?? '',
                imageUrl: payload.imageUrl,
                mediaType: payload.mediaType ?? 'image',
                videoUrl: payload.videoUrl,
                caption: payload.caption,
                hashtags: mergedTags,
                visibilityScope: payload.visibilityScope ?? 'everyone',
                likesCount: 1,
                likedByMe: true,
                savedByMe: false,
                createdAt: 'هم‌اکنون',
                comments: [],
              };
              setPosts((prev) => [newPost, ...prev]);
              void (async () => {
                const uploadedImg = await uploadMediaDataUrlToServer(newPost.imageUrl);
                const uploadedVid = newPost.videoUrl
                  ? await uploadMediaDataUrlToServer(newPost.videoUrl)
                  : undefined;
                const netPost: RubinoPost = {
                  ...newPost,
                  likedByMe: false,
                  imageUrl: uploadedImg,
                  videoUrl: uploadedVid,
                };
                realtimeClient.send({ type: 'rubino:post_create', post: netPost });
                if (firebaseUser?.emailVerified) {
                  void createCloudRubinoPost(netPost, firebaseUser.uid).catch(() => {});
                }
              })();
            }}
            onDeletePost={(postId) => {
              setPosts((prev) => prev.filter((p) => p.id !== postId));
              void fetch(`/api/rubino/posts/${encodeURIComponent(postId)}`, {
                method: 'DELETE',
              }).catch(() => {});
              realtimeClient.send({ type: 'rubino:post_delete', postId });
            }}
            onToggleFollowUser={handleToggleFollowUser}
            onMessageDirectoryUser={handleStartDirectWithUser}
            onUpdatePrivacy={(patch) =>
              handleUpdateProfile({
                ...profile,
                ...patch,
              })
            }
            onUpdateRubinoProfile={handleUpdateRubinoProfile}
            onReportPost={handleReportPost}
          />
        )}

        {activeTab === 'services' && (
          <ServicesHub
            vitrinItems={vitrinItems}
            onLikeVitrinItem={(itemId) =>
              setVitrinItems((prev) =>
                prev.map((item) =>
                  item.id === itemId ? { ...item, likesCount: item.likesCount + 1 } : item
                )
              )
            }
            onOpenAuthorProfile={(handle) => {
              setRubinoTargetHandle(handle);
              setActiveTab('rubino');
            }}
            onPublishToVitrin={(item) => {
              const newItem: VitrinMediaItem = {
                id: `vit-${Date.now()}`,
                title: item.title,
                authorName: profile.name,
                authorHandle: profile.username,
                category: item.category,
                mediaType: item.mediaType,
                thumbnailUrl: item.thumbnailUrl,
                videoUrl: item.videoUrl,
                viewsCount: 1200,
                likesCount: 1,
                commentsCount: 0,
                caption: item.caption || item.title,
                hashtags: item.hashtags,
                createdAt: 'هم‌اکنون',
              };
              setVitrinItems((prev) => [newItem, ...prev]);
            }}
          />
        )}

        {activeTab === 'calls' && (
          <CallsView
            calls={calls}
            directChats={directChats}
            onStartCall={handleStartOnlineCall}
            onOpenRubinoSearch={() => setShowRubinoSearch(true)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            profile={profile}
            accounts={accounts}
            activeAccountId={activeAccountId}
            chats={chats}
            directoryUsers={directoryUsers}
            reports={reports}
            terminatedAccounts={terminatedAccounts}
            cacheBuckets={cacheBuckets}
            personalFiles={personalFiles}
            walletBalance={walletBalance}
            walletTransactions={transactions}
            archiveLock={archiveLock}
            supportWaitingCount={supportWaitingCount}
            onUpdateProfile={handleUpdateProfile}
            onOpenRegisterAccount={() =>
              setAuthModalState({ open: true, mode: 'register' })
            }
            onOpenLoginAccount={() =>
              setAuthModalState({ open: true, mode: 'login' })
            }
            onRequestSwitchAccount={handleRequestSwitchAccount}
            onResolveReport={handleResolveReport}
            onOwnerOpenUserChat={handleOwnerOpenUserChat}
            onOwnerImpersonateUser={handleOwnerImpersonateUser}
            onOwnerTerminateAccount={handleOwnerTerminateAccount}
            onWalletOp={handleExecuteWalletOp}
            onDeletePersonalFile={(fileId) =>
              setPersonalFiles((prev) => deletePersonalFileById(prev, fileId).files)
            }
            onClearPersonalFilesCategory={(category: PersonalFileCategory | 'all') =>
              setPersonalFiles((prev) => clearPersonalFilesByCategory(prev, category).files)
            }
            onOpenConfigureArchiveLock={() =>
              setArchiveLockModal({ open: true, mode: 'configure' })
            }
            onOpenLiveSupport={() => setShowLiveSupportModal(true)}
            onOpenSavedMessages={() => {
              setActiveTab('chats');
              setActiveChatId('chat-saved');
              setMobileThreadOpen(true);
            }}
            onScanQrPayload={handleScanQrPayload}
            onClearCacheCategory={handleClearCacheCategory}
            onClearSingleBucket={handleClearSingleBucket}
            onClearOldMediaCaches={handleClearOldMediaCaches}
            onClearAllCaches={handleClearAllCaches}
            onLockAppNow={handleLockAppNow}
            onOwnerBroadcastOfficial={handleOwnerBroadcastOfficial}
            onOpenOwnerDashboard={() => setShowOwnerDashboard(true)}
            devicePermissions={devicePermissions}
            onRequestPermission={handleRequestDevicePermission}
            blockedUsernames={blockedUsernames}
            onUnblockUsername={(handle) =>
              setBlockedUsernames((prev) => prev.filter((u) => u !== handle))
            }
            onLogout={handleConfirmLogout}
            pendingDeletionCodeIssued={Boolean(pendingDeletionCode)}
            onRequestDeletionSupportCode={handleRequestDeletionSupportCode}
            onVerifyAndSelfDeleteAccount={handleVerifyAndSelfDeleteAccount}
            onOpenDesktopWorkspace={() => setDesktopWorkspaceOpen(true)}
            onOpenNotifications={() => setNotificationsBellOpen(true)}
            unreadBroadcastsCount={unreadBroadcastsCount}
            cloudConnected={cloudConnected}
            cloudAuthEmail={firebaseUser?.email ?? null}
            onConnectGoogleCloud={async () => {
              const user = await signInWithGooglePopup();
              setFirebaseUser(user);
              if (user.emailVerified) {
                await syncUserProfileToFirestore(user, profile, walletBalance, blockedUsernames);
              }
            }}
            onDisconnectGoogleCloud={async () => {
              await signOutFirebase();
              setFirebaseUser(null);
            }}
            isDark={isDark}
            onToggleDark={() => setIsDark((v) => !v)}
          />
        )}
      </main>
      </div>

      {/* Modals & Overlays */}
      <StoryViewerModal
        stories={stories}
        activeStoryId={activeStoryId}
        directoryUsers={directoryUsers}
        currentVoterId={activeAccountId}
        onClose={() => setActiveStoryId(null)}
        onSelectStory={handleOpenStory}
        onReplyToStory={handleReplyToStory}
        onDeleteStory={handleDeleteStory}
        onVoteStoryPoll={(storyId, optionId) => {
          setStories((prev) => voteOnStoryPoll(prev, storyId, optionId, activeAccountId));
          realtimeClient.send({
            type: 'story:vote',
            storyId,
            optionId,
            voterId: activeAccountId,
          });
        }}
      />

      <AddStoryModal
        open={showAddStoryModal}
        storyDurationHours={24}
        authorName={profile.name}
        avatarInitials={profile.avatarInitials}
        avatarBg={activeAccount.avatarBg}
        avatarUrl={profile.rubinoAvatarUrl ?? profile.avatarUrl}
        deviceGalleryItems={deviceGalleryItems}
        onAddDeviceGalleryItems={handleAddDeviceGalleryItems}
        onClose={() => setShowAddStoryModal(false)}
        onCreateStory={handleCreateStory}
      />

      <RubinoGlobalSearchModal
        open={showRubinoSearch}
        directoryUsers={directoryUsers}
        onClose={() => setShowRubinoSearch(false)}
        onToggleFollow={handleToggleFollowUser}
        onMessageUser={handleStartDirectWithUser}
        onOpenUserProfile={(handle) => {
          setRubinoTargetHandle(handle);
          setActiveTab('rubino');
        }}
      />

      <NewChatModal
        open={showNewChatModal}
        initialMode={newChatInitialMode}
        directoryUsers={directoryUsers}
        existingChats={chats}
        accounts={accounts}
        onClose={() => {
          setShowNewChatModal(false);
          setNewChatInitialMode('directory');
        }}
        onStartDirectWithUser={handleStartDirectWithUser}
        onToggleFollowUser={handleToggleFollowUser}
        onAddContact={handleAddContact}
        onCreateChat={handleCreateChat}
      />

      <GroupChannelInfoModal
        open={infoModalChat !== null}
        chat={infoModalChat}
        initialSection={infoModalState?.section ?? 'overview'}
        directoryUsers={directoryUsers}
        onClose={() => setInfoModalState(null)}
        onUpdateDetails={(chatId, patch) => {
          setChats((prev) => updateChatDetails(prev, chatId, patch));
          if (patch.autoDeleteTimer !== undefined || patch.customAutoDeleteHours !== undefined) {
            realtimeClient.send({
              type: 'chat:auto_delete',
              chatId,
              autoDeleteTimer: patch.autoDeleteTimer,
              customAutoDeleteHours: patch.customAutoDeleteHours,
            });
          }
        }}
        onManageMember={(chatId, action, member) =>
          setChats((prev) => manageChatMember(prev, chatId, action, member))
        }
        onUpdateMemberPermissions={(chatId, memberId, permissions) =>
          setChats((prev) => updateChatMemberPermissions(prev, chatId, memberId, permissions))
        }
        onInstantBlockMember={handleInstantBlockMember}
        onReportChat={handleReportChat}
        onOpenRubinoProfile={(handleOrName) => {
          setInfoModalState(null);
          setRubinoTargetHandle(handleOrName);
          setActiveTab('rubino');
          setMobileThreadOpen(false);
        }}
        onToggleMuteChat={(chatId) => setChats((prev) => toggleMuteChat(prev, chatId))}
        onStartCall={(chat, callType) => {
          setInfoModalState(null);
          handleStartOnlineCall(chat, callType);
        }}
        onToggleBlockChatPeer={handleToggleBlockChatPeer}
        isPeerBlocked={Boolean(
          infoModalChat &&
            blockedUsernames.includes((infoModalChat.peerUsername ?? infoModalChat.title).toLowerCase())
        )}
        onDeleteChat={(chatId) => {
          setInfoModalState(null);
          handleDeleteChat(chatId);
        }}
        onLeaveGroupOrChannel={handleLeaveGroupOrChannel}
      />

      <AuthAccountModal
        open={authModalState.open || isLoggedOut}
        mode={authModalState.mode}
        accounts={accounts}
        directoryUsers={directoryUsers}
        terminatedAccounts={terminatedAccounts}
        selfDeletedAccounts={selfDeletedAccounts}
        serverPhones={registeredPhones}
        isPremiumActive={Boolean(profile.isPremium)}
        authTemplateId={profile.authTemplateId ?? 'aurora_live'}
        targetAccount={authModalState.targetAccount}
        canDismiss={!isLoggedOut}
        onClose={() => {
          if (!isLoggedOut) {
            setAuthModalState({ open: false, mode: 'register' });
          }
        }}
        onChangeAuthTemplate={(tpl) =>
          handleUpdateProfile({ ...profile, authTemplateId: tpl })
        }
        onConsumeBackupCode={handleConsumeBackupCode}
        onCompleteRegister={handleCompleteRegister}
        onCompleteSwitch={(accountId, updatedBackupCodes) => {
          const acc = accounts.find((a) => a.id === accountId);
          if (acc) {
            applyAccountSwitch(
              updatedBackupCodes ? { ...acc, twoFactorBackupCodes: updatedBackupCodes } : acc
            );
          }
        }}
      />

      <ForwardModal
        open={forwardPayload !== null}
        chats={chats}
        previewLabel={forwardPayload?.previewLabel ?? ''}
        selectedCount={forwardPayload?.messages?.length ?? 1}
        onClose={() => setForwardPayload(null)}
        onSelectTargetChat={handleForwardTarget}
      />

      <ActiveCallOverlay
        call={activeCall ? { ...activeCall, localUsername: profile.username } : null}
        connected={callConnected}
        peerOnline={callPeerOnline}
        onEndCall={handleEndCall}
      />

      {isAppLocked && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="app-passcode-lock-overlay"
          className="fixed inset-0 z-[70] flex items-start sm:items-center justify-center bg-[#040712]/95 backdrop-blur-2xl px-3 py-3 sm:p-4 overflow-y-auto"
        >
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full bg-sky-500/12 blur-3xl" />
            <div className="absolute -bottom-24 right-1/4 w-[380px] h-[380px] rounded-full bg-indigo-500/10 blur-3xl" />
            <div className="absolute bottom-0 inset-x-0 h-48 bg-gradient-to-t from-black/65 to-transparent" />
          </div>

          <form
            onSubmit={handleUnlockApp}
            className="relative my-auto w-full max-w-sm rounded-[30px] bg-gradient-to-b from-slate-900/95 via-slate-900/90 to-slate-950/95 border border-sky-300/20 p-4 sm:p-6 shadow-[0_28px_85px_rgba(0,0,0,0.8),0_0_55px_rgba(56,189,248,0.12)] backdrop-blur-xl space-y-3 sm:space-y-3.5 text-center text-white"
          >
            {/* Top Luminous Glint */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-sky-300/70 to-transparent"
            />

            {/* Live Persian Clock & Date Vault Header */}
            <div className="space-y-0.5 pt-0.5">
              <p
                data-testid="app-lock-live-clock"
                dir="ltr"
                className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-white"
              >
                {new Intl.DateTimeFormat('fa-IR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                }).format(lockNowMs)}
              </p>
              <p className="text-[11px] font-bold text-sky-200/75">
                {new Intl.DateTimeFormat('fa-IR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                }).format(lockNowMs)}
              </p>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-sky-300 via-cyan-200 to-white text-slate-950 flex items-center justify-center shadow-[0_0_26px_rgba(56,189,248,0.4)]">
                {(profile.appLockMode ?? 'pin') === 'biometric' ? (
                  <Fingerprint className="w-6 h-6 sm:w-7 sm:h-7" />
                ) : (
                  <Lock className="w-6 h-6 sm:w-7 sm:h-7" />
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-slate-100">
                <span>{profile.name}</span>
                <span className="text-sky-300" dir="ltr">
                  {profile.username}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-white">گاوصندوق امنیتی روبی‌چت</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {(profile.appLockMode ?? 'pin') === 'pattern'
                  ? 'الگوی قفل ۳×۳ را به ترتیب انتخاب کنید (حداقل ۴ نقطه)'
                  : (profile.appLockMode ?? 'pin') === 'biometric'
                    ? 'با اثر انگشت یا صفحه‌کلید رمز عددی قفل را باز کنید'
                    : 'رمز قفل خود را با صفحه‌کلید لمسی یا کیبورد وارد کنید'}
              </p>
            </div>

            {lockError && (
              <p role="alert" className="text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl py-1.5 px-3">
                {lockError}
              </p>
            )}

            {(profile.appLockMode ?? 'pin') === 'pattern' ? (
              <div className="space-y-2">
                <div
                  data-testid="app-lock-pattern-grid"
                  className="grid grid-cols-3 gap-2.5 max-w-[216px] mx-auto p-3 rounded-2xl bg-slate-950/80 border border-sky-400/20"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((node) => {
                    const orderIdx = lockPatternInput.indexOf(node);
                    const selected = orderIdx >= 0;
                    return (
                      <button
                        key={node}
                        type="button"
                        onClick={() => {
                          if (selected) return;
                          const next = [...lockPatternInput, node];
                          setLockPatternInput(next);
                          setLockError(null);
                          if (verifyAppLockCredentials(profile, { pattern: next })) {
                            setIsAppLocked(false);
                            setLockPatternInput([]);
                            setLockPinInput('');
                          }
                        }}
                        className={`h-12 rounded-2xl border font-black text-xs cursor-pointer transition-all ${
                          selected
                            ? 'bg-sky-300 border-sky-200 text-slate-950 scale-95 shadow-[0_0_20px_rgba(56,189,248,0.5)]'
                            : 'bg-white/5 border-white/15 text-slate-400 hover:bg-white/10'
                        }`}
                      >
                        {selected ? orderIdx + 1 : '•'}
                      </button>
                    );
                  })}
                </div>
                {lockPatternInput.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setLockPatternInput([])}
                    className="text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer"
                  >
                    پاک کردن الگو
                  </button>
                )}
              </div>
            ) : (
              <>
                {(profile.appLockMode ?? 'pin') === 'biometric' && (
                  <button
                    type="button"
                    data-testid="app-lock-biometric-btn"
                    disabled={biometricUnlocking}
                    onClick={() => void handleBiometricUnlock()}
                    className="w-full min-h-[40px] rounded-2xl bg-sky-400/12 hover:bg-sky-400/20 disabled:opacity-60 border border-sky-300/30 text-sky-100 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Fingerprint className="w-4 h-4 text-sky-300" />
                    <span>
                      {biometricUnlocking
                        ? 'در حال بررسی حسگر بیومتریک...'
                        : 'تایید اثر انگشت / بیومتریک'}
                    </span>
                  </button>
                )}

                {/* Masked PIN Indicator Dots */}
                <div className="flex items-center justify-center gap-2.5 py-0.5" dir="ltr">
                  {[0, 1, 2, 3, 4, 5].map((idx) => {
                    const filled = idx < lockPinInput.length;
                    return (
                      <span
                        key={idx}
                        className={`w-2.5 h-2.5 rounded-full border transition-all ${
                          filled
                            ? 'bg-sky-300 border-sky-200 scale-110 shadow-[0_0_10px_rgba(56,189,248,0.65)]'
                            : 'bg-transparent border-white/25'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Keyboard/Test Accessible PIN Field */}
                <input
                  type="password"
                  dir="ltr"
                  autoFocus={(profile.appLockMode ?? 'pin') === 'pin'}
                  data-testid="app-lock-pin-input"
                  value={lockPinInput}
                  onChange={(e) => {
                    setLockPinInput(e.target.value);
                    setLockError(null);
                  }}
                  placeholder="رمز قفل برنامه..."
                  className="w-full min-h-[40px] px-4 rounded-xl border border-white/15 bg-slate-950/75 text-center text-sm font-extrabold tracking-widest text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />

                {/* Interactive Tactile 0-9 Numeric Keypad */}
                <div
                  data-testid="app-lock-keypad"
                  dir="ltr"
                  className="grid grid-cols-3 gap-1.5 max-w-[244px] mx-auto"
                >
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => {
                        setLockError(null);
                        setLockPinInput((prev) => (prev.length < 12 ? `${prev}${digit}` : prev));
                      }}
                      className="h-10 rounded-2xl bg-white/[0.07] hover:bg-sky-400/20 border border-white/10 text-sm font-extrabold tabular-nums text-white cursor-pointer transition-colors"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="پاک کردن کل رمز"
                    onClick={() => {
                      setLockPinInput('');
                      setLockError(null);
                    }}
                    className="h-10 rounded-2xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-300 cursor-pointer"
                  >
                    پاک
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLockError(null);
                      setLockPinInput((prev) => (prev.length < 12 ? `${prev}0` : prev));
                    }}
                    className="h-10 rounded-2xl bg-white/[0.07] hover:bg-sky-400/20 border border-white/10 text-sm font-extrabold tabular-nums text-white cursor-pointer transition-colors"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    aria-label="حذف یک رقم"
                    onClick={() => {
                      setLockError(null);
                      setLockPinInput((prev) => prev.slice(0, -1));
                    }}
                    className="h-10 rounded-2xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            <button
              type="submit"
              data-testid="app-lock-unlock-btn"
              className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-sky-300 via-cyan-200 to-white hover:brightness-105 text-slate-950 text-sm font-black flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_28px_rgba(56,189,248,0.28)]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>باز کردن قفل روبی‌چت</span>
            </button>
          </form>
        </div>
      )}

      <React.Suspense fallback={null}>
        <OwnerDashboardModal
          open={showOwnerDashboard}
          reports={reports}
          chats={chats}
          posts={posts}
          stories={stories}
          directoryUsers={directoryUsers}
          terminatedAccounts={terminatedAccounts}
          onClose={() => setShowOwnerDashboard(false)}
          onResolveReport={handleResolveReport}
          onOwnerOpenUserChat={(target) => {
            setShowOwnerDashboard(false);
            handleOwnerOpenUserChat(target);
          }}
          onJumpToRubinoPost={() => {
            setShowOwnerDashboard(false);
            setActiveTab('rubino');
          }}
          onJumpToChat={(chatId) => {
            setShowOwnerDashboard(false);
            handleSelectChat(chatId);
            setActiveTab('chats');
          }}
          onImpersonateUser={handleOwnerImpersonateUser}
          onOwnerTerminateAccount={handleOwnerTerminateAccount}
          onOpenSupportConsole={() => {
            setShowOwnerDashboard(false);
            setShowLiveSupportModal(true);
          }}
          supportWaitingCount={supportWaitingCount}
        />
      </React.Suspense>

      <ArchiveLockModal
        isOpen={archiveLockModal.open}
        mode={archiveLockModal.mode}
        config={archiveLock}
        archivedChats={chats.filter((c) => c.isArchived)}
        onClose={() => setArchiveLockModal((prev) => ({ ...prev, open: false }))}
        onUnlockSuccess={() => {
          setIsArchiveUnlockedSession(true);
        }}
        onSaveConfig={(nextConfig) => {
          setArchiveLock(nextConfig);
          setIsArchiveUnlockedSession(false);
        }}
        onOpenArchivedChat={(chatId) => {
          setArchiveLockModal((prev) => ({ ...prev, open: false }));
          handleSelectChat(chatId);
          setActiveTab('chats');
        }}
        onUnarchiveChat={(chatId) => setChats((prev) => toggleArchiveChat(prev, chatId))}
      />

      <LiveSupportModal
        isOpen={showLiveSupportModal}
        onClose={() => setShowLiveSupportModal(false)}
        currentProfile={profile}
        currentAccountId={activeAccountId}
        tickets={supportTickets}
        directoryUsers={directoryUsers}
        rubinoPosts={posts}
        onSendUserMessage={handleSendSupportUserMessage}
        onEscalateToSpecialist={handleEscalateSupport}
        onCloseTicketByUser={handleCloseSupportTicketByUser}
        onOwnerReply={handleOwnerSupportReply}
        onOwnerUpdateTicketStatus={handleOwnerUpdateTicketStatus}
        onOpenDirectWithUser={(user) => {
          handleStartDirectWithUser(user);
          setActiveTab('chats');
        }}
        onMarkTicketRead={(ticketId, role) =>
          setSupportTickets((prev) => markTicketReadByRole(prev, ticketId, role))
        }
      />

      <OwnerDesktopWorkspaceModal
        open={desktopWorkspaceOpen}
        onClose={() => setDesktopWorkspaceOpen(false)}
        isOwner={isOwnerViewer}
        ownerApps={ownerApps}
        currentUserName={profile.name}
        onUpsertApp={async (app) => {
          setOwnerApps((prev) => upsertOwnerApp(prev, app));
          try {
            await fetch('/api/owner-apps', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-rubichat-owner': profile.username,
                'x-rubichat-owner-phone': profile.phone,
              },
              body: JSON.stringify({ app }),
            });
          } catch {
            // Realtime WS fallback
          }
          realtimeClient.send({ type: 'owner_app:upsert', app });
        }}
        onDeleteApp={async (appId) => {
          setOwnerApps((prev) => deleteOwnerApp(prev, appId));
          try {
            await fetch(`/api/owner-apps/${encodeURIComponent(appId)}`, {
              method: 'DELETE',
              headers: {
                'x-rubichat-owner': profile.username,
                'x-rubichat-owner-phone': profile.phone,
              },
            });
          } catch {
            // Realtime WS fallback
          }
          realtimeClient.send({ type: 'owner_app:delete', appId });
        }}
      />

      <GlobalNotificationsModal
        open={notificationsBellOpen}
        onClose={() => setNotificationsBellOpen(false)}
        isOwner={isOwnerViewer}
        broadcasts={broadcasts}
        installedVersion={resolveEffectiveInstalledVersion(profile.installedAppVersion)}
        latestAppVersion={latestAppVersion}
        seenBroadcastIds={seenBroadcastIds}
        ownerName={profile.name}
        ownerHandle={profile.username}
        onMarkAllSeen={(ids) =>
          setSeenBroadcastIds((prev) => Array.from(new Set([...prev, ...ids])))
        }
        onPublishBroadcast={async (item) => {
          setBroadcasts((prev) => prependBroadcastItem(prev, item));
          if (item.kind === 'app_update' && item.version) {
            setLatestAppVersion(item.version);
          }
          try {
            await fetch('/api/broadcasts', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-rubichat-owner': profile.username,
                'x-rubichat-owner-phone': profile.phone,
              },
              body: JSON.stringify({ broadcast: item }),
            });
          } catch {
            // Realtime WS fallback
          }
          realtimeClient.send({ type: 'broadcast:create', broadcast: item });
        }}
        onApplyAppUpdate={(nextVersion) => {
          markAppVersionInstalled(nextVersion);
          handleUpdateProfile({
            ...profile,
            installedAppVersion: nextVersion,
          });
          setSeenBroadcastIds((prev) =>
            Array.from(new Set([...prev, ...broadcasts.map((b) => b.id)]))
          );
        }}
      />

      <OfflineIndicator queuedCount={offlineQueue.length} />
    </div>
    </MotionConfig>
  );
}
