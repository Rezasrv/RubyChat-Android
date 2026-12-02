export type AppTab = 'chats' | 'rubino' | 'services' | 'calls' | 'settings';

export type ChatFolder = 'all' | 'personal' | 'groups' | 'channels' | 'unread' | 'archived';

export type ChatKind = 'direct' | 'group' | 'channel' | 'saved';

export type MessageKind =
  | 'text'
  | 'image'
  | 'video'
  | 'voice'
  | 'file'
  | 'post_share'
  | 'gif'
  | 'sticker'
  | 'poll';

export type StickerAnimation = 'float' | 'bounce' | 'wiggle' | 'pulse' | 'spin';

export type StickerEffectId = 'none' | 'fire' | 'diamond' | 'aurora' | 'sparkle' | 'neon';

export type StickerCategory = 'all' | 'rubicat' | 'party' | 'mood' | 'premium';

export interface StickerItem {
  id: string;
  pack: string;
  category: Exclude<StickerCategory, 'all'>;
  title: string;
  animation: StickerAnimation;
  effect?: StickerEffectId;
  bgGradient: string;
  isPremium?: boolean;
}

export type GroupRole = 'owner' | 'admin' | 'member';

export interface ChannelGroupAdminPermissions {
  editInfo: boolean;
  sendMessages: boolean;
  editOthersMessages: boolean;
  deleteOthersMessages: boolean;
  inviteViaLink: boolean;
  addUsers: boolean;
  viewMembers: boolean;
  viewAdmins: boolean;
  pinMessages: boolean;
  addAdmins: boolean;
}

export interface GroupMember {
  id: string;
  name: string;
  username: string;
  phone: string;
  avatarInitials: string;
  avatarBg: string;
  role: GroupRole;
  adminPermissions?: ChannelGroupAdminPermissions;
}

export interface DailyViewStat {
  day: string;
  views: number;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ReplyPreview {
  messageId: string;
  senderName: string;
  snippet: string;
}

export interface LinkPreviewData {
  url: string;
  domain: string;
  siteName: string;
  title: string;
  description: string;
  imageUrl?: string;
  accentGradient?: string;
}

export interface PollOption {
  id: string;
  text: string;
  voterIds: string[];
}

export interface PollData {
  id: string;
  question: string;
  options: PollOption[];
  allowMultiple: boolean;
  isAnonymous?: boolean;
  isClosed?: boolean;
  createdBy: string;
}

export type ScheduleRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  isMe: boolean;
  kind: MessageKind;
  text: string;
  imageUrl?: string;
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
  sharedPostAuthor?: string;
  sharedPostCaption?: string;
  gifTitle?: string;
  gifSubtitle?: string;
  gifGradient?: string;
  gifEmoji?: string;
  gifImageUrl?: string;
  stickerId?: string;
  stickerTitle?: string;
  stickerAnimation?: StickerAnimation;
  stickerEffect?: StickerEffectId;
  bubbleEffect?: StickerEffectId;
  imageFilterLabel?: string;
  poll?: PollData;
  linkPreview?: LinkPreviewData;
  timestamp: string;
  createdAtMs?: number;
  expireAtMs?: number;
  status: 'sent' | 'delivered' | 'read' | 'scheduled';
  isEdited?: boolean;
  editedAtLabel?: string;
  scheduledAt?: number;
  scheduledLabel?: string;
  scheduleRecurrence?: ScheduleRecurrence;
  replyTo?: ReplyPreview;
  reactions?: MessageReaction[];
  comments?: RubinoComment[];
  isForwarded?: boolean;
  viewsCount?: number;
}

export interface OfflineQueuedMessage {
  id: string;
  chatId: string;
  message: Message;
  queuedAtMs: number;
}

export type ChatAccessLevel = 'public' | 'private';

export type ChatBubbleThemeId =
  | 'teal'
  | 'sky'
  | 'indigo'
  | 'rose'
  | 'amber'
  | 'emerald';

export type ChatThreadTemplateId =
  | 'classic_clean'
  | 'aurora_glass'
  | 'transparent_crystal'
  | 'persian_mosaic'
  | 'velvet_night'
  | 'pearl_silk';

export type CommunityTemplateId =
  | 'classic'
  | 'news_portal'
  | 'royal_gold'
  | 'emerald_glass'
  | 'neon_club';

export interface Chat {
  id: string;
  title: string;
  kind: ChatKind;
  accessLevel?: ChatAccessLevel;
  bubbleTheme?: ChatBubbleThemeId;
  communityTemplate?: CommunityTemplateId;
  peerUsername?: string;
  peerPhone?: string;
  handle?: string; // e.g. @tech_news_ir for channels
  inviteLink?: string; // e.g. rubichat.ir/join/devs_ir
  description?: string;
  avatarInitials: string;
  avatarBg: string;
  avatarUrl?: string;
  avatarGallery?: string[];
  coverGallery?: string[];
  isOnline?: boolean;
  isVerified?: boolean;
  lastSeenText?: string;
  membersCount?: number;
  members?: GroupMember[];
  removedMembers?: GroupMember[];
  dailyViews?: DailyViewStat[];
  allReactionsEnabled?: boolean;
  enabledReactions?: string[];
  signMessages?: boolean;
  isPinned: boolean;
  isMuted: boolean;
  isArchived?: boolean;
  isOfficial?: boolean;
  autoDeleteTimer?: 'off' | '1d' | '1w' | '1m' | 'custom';
  customAutoDeleteHours?: number;
  birthDateLabel?: string;
  showBirthDate?: boolean;
  birthDateVisibility?: BirthDateVisibility;
  slowModeSec?: number;
  lockMediaForMembers?: boolean;
  requireJoinApproval?: boolean;
  isPermanentlyBanned?: boolean;
  isDeletedByUser?: boolean;
  banReasonText?: string;
  unreadCount: number;
  pinnedMessageId?: string;
  draft?: string;
  messages: Message[];
}

export type StoryAudienceScope = 'all' | 'followers';

export type StoryTopicCategory =
  | 'همه'
  | 'طبیعت ایران'
  | 'کافه و روزمره'
  | 'تکنولوژی'
  | 'هنر و عکاسی';

export interface StoryViewerEntry {
  id: string;
  name: string;
  username: string;
  avatarInitials: string;
  avatarBg: string;
  viewedAt: string;
}

export interface Story {
  id: string;
  authorId: string;
  authorName: string;
  avatarInitials: string;
  avatarBg: string;
  mediaType?: 'image' | 'video' | 'text';
  imageUrl?: string;
  videoUrl?: string;
  gradientBg?: string;
  caption: string;
  category?: Exclude<StoryTopicCategory, 'همه'>;
  audienceScope?: StoryAudienceScope;
  textBgColor?: string;
  textFontId?: StoryFontId;
  textColor?: string;
  textAlign?: 'right' | 'center' | 'left';
  filterId?: string;
  poll?: PollData;
  postedAt: string;
  createdAtMs?: number;
  expiresAtMs?: number;
  viewed: boolean;
  isMe?: boolean;
  viewCount?: number;
  viewers?: StoryViewerEntry[];
}

export interface RubinoLikeUser {
  id: string;
  name: string;
  username: string;
  avatarInitials: string;
  avatarBg: string;
  avatarUrl?: string;
  likedAt?: string;
}

export interface RubinoComment {
  id: string;
  authorName: string;
  authorHandle?: string;
  avatarInitials?: string;
  avatarBg?: string;
  text: string;
  createdAt: string;
  parentCommentId?: string;
  replyToAuthorName?: string;
}

export type RubinoCategory = 'همه' | 'طبیعت ایران' | 'آشپزی و کافه' | 'عکاسی' | 'تکنولوژی';

export type VitrinCategory = 'برترین‌ها' | 'اخبار مهم' | 'فروشگاه' | 'فیلم و سریال';

export interface VitrinMediaItem {
  id: string;
  title: string;
  authorName: string;
  authorHandle: string;
  category: VitrinCategory;
  mediaType: 'video' | 'image';
  isCarousel?: boolean;
  thumbnailUrl: string;
  videoUrl?: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  caption: string;
  hashtags?: string[];
  overlayCaption?: string;
  createdAt: string;
}

export interface RubinoPost {
  id: string;
  authorName: string;
  authorHandle: string;
  avatarInitials: string;
  avatarBg: string;
  avatarUrl?: string;
  isVerified?: boolean;
  category: Exclude<RubinoCategory, 'همه'>;
  vitrinCategory?: VitrinCategory;
  location: string;
  mediaType?: 'image' | 'video';
  imageUrl: string;
  videoUrl?: string;
  caption: string;
  hashtags?: string[];
  viewsCount?: number;
  likesCount: number;
  likedByMe: boolean;
  likedByUsers?: RubinoLikeUser[];
  savedByMe: boolean;
  visibilityScope?: PrivacyAudienceScope;
  createdAt: string;
  comments: RubinoComment[];
}

export interface RubinoActivityEvent {
  id: string;
  type: 'like' | 'comment';
  actorName: string;
  actorHandle: string;
  actorInitials: string;
  actorBg: string;
  postId: string;
  postCaption: string;
  postImageUrl: string;
  commentText?: string;
  createdAt: string;
  isRead?: boolean;
}

export interface WalletTransaction {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  createdAt: string;
  category: 'topup' | 'mobile' | 'bill' | 'transfer' | 'premium';
}

export interface VodItem {
  id: string;
  title: string;
  genre: string;
  year: string;
  duration: string;
  rating: string;
  synopsis: string;
  posterUrl: string;
  inWatchlist: boolean;
}

export interface CallRecord {
  id: string;
  chatId: string;
  contactName: string;
  avatarInitials: string;
  avatarBg: string;
  callType: 'voice' | 'video';
  direction: 'incoming' | 'outgoing' | 'missed';
  durationText: string;
  timeText: string;
}

export type AccentTheme = 'teal' | 'sky' | 'indigo' | 'amber' | 'rose' | 'emerald' | 'violet';
export type UiFontId = 'vazirmatn' | 'lalezar' | 'gulzar';
export type AppTemplateStyle = 'classic' | 'glass_pro' | 'minimal_pro' | 'obsidian_8k' | 'silk_light';
export type AppLanguage = 'fa' | 'en' | 'ku' | 'az';
export type ChatWallpaper =
  | 'clean'
  | 'dots'
  | 'waves'
  | `color:${string}`
  | `image:${string}`;

export type PremiumPlanId = 'monthly' | 'quarterly' | 'annual';
export type PremiumBadgeIcon = 'blue_tick' | 'emerald_tick';

export interface SubscriptionRecord {
  id: string;
  action: 'activate' | 'renew' | 'cancel' | 'badge_change';
  planId?: PremiumPlanId;
  planTitle: string;
  amountToman: number;
  dateLabel: string;
  timeLabel: string;
  expiresDateLabel?: string;
  expiresTimeLabel?: string;
  badgeIcon?: PremiumBadgeIcon;
}

export interface DeviceGalleryItem {
  id: string;
  mediaType: 'image' | 'video';
  title: string;
  url: string;
  posterUrl?: string;
  durationSec?: number;
  resolutionLabel: string;
  addedAt: string;
}

export type PrivacyAudienceScope = 'everyone' | 'contacts' | 'nobody';
export type BirthDateVisibility = PrivacyAudienceScope;
export type AutoDeleteTimerOption = 'off' | '24h' | '7d';

export type NotificationSoundId = 'default' | 'chime' | 'soft_pop' | 'aurora_bell' | 'silent';
export type VibrationPatternId = 'off' | 'short' | 'double' | 'long' | 'pulse';
export type ChatCategoryNotificationKey = 'direct' | 'group' | 'channel';

export interface CategoryNotificationPref {
  sound: NotificationSoundId;
  vibration: VibrationPatternId;
}

export type CategoryNotificationPreferences = Record<
  ChatCategoryNotificationKey,
  CategoryNotificationPref
>;

export interface BackupCodeEntry {
  code: string;
  used: boolean;
  usedAt?: string;
}

export type AuthModalTemplateId = 'aurora_live' | 'pearl_crystal' | 'cosmic_obsidian';

export interface TerminatedAccountRecord {
  id: string;
  name: string;
  username: string;
  phone: string;
  password: string;
  reason: string;
  terminatedAt: string;
}

export interface SelfDeletedAccountRecord {
  id: string;
  username: string;
  phone: string;
  name: string;
  deletedAt: string;
}

export interface ActiveDeviceSession {
  id: string;
  deviceName: string;
  platform: string;
  location: string;
  lastActive: string;
  isCurrent?: boolean;
}

export interface SecurityActivityEntry {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'success' | 'warning';
}

export interface UserProfile {
  name: string;
  username: string;
  phone: string;
  bio: string;
  birthDateLabel?: string;
  showBirthDate?: boolean;
  birthDateVisibility?: BirthDateVisibility;
  avatarInitials: string;
  avatarUrl?: string;
  avatarGallery?: string[];
  rubinoAvatarUrl?: string;
  rubinoAvatarGallery?: string[];
  showLastSeen: boolean;
  lastSeenScope: PrivacyAudienceScope;
  phoneVisibility?: PrivacyAudienceScope;
  groupInviteScope?: PrivacyAudienceScope;
  appLockEnabled?: boolean;
  appLockMode?: 'pin' | 'pattern' | 'biometric';
  appLockPin?: string;
  appLockPattern?: number[];
  webauthnCredentialId?: string;
  preventForwarding?: boolean;
  antiPhishingEnabled?: boolean;
  autoDeleteTimer?: AutoDeleteTimerOption;
  activeSessions?: ActiveDeviceSession[];
  securityLog?: SecurityActivityEntry[];
  rulesAcceptedAt?: string;
  notificationsEnabled: boolean;
  contactJoinAlerts: boolean;
  autoDownloadMedia: boolean;
  fontSize: 'small' | 'medium' | 'large';
  bubbleCornerRadius?: number;
  chatListMode?: 'two_line' | 'three_line';
  chatSwipeAction?: 'archive' | 'pin' | 'mute' | 'delete' | 'reply';
  autoDestructAccountMonths?: 3 | 6 | 12 | 24;
  uiFont?: UiFontId;
  accentTheme: AccentTheme;
  templateStyle?: AppTemplateStyle;
  chatThreadTemplate?: ChatThreadTemplateId;
  liveShimmer8kEnabled?: boolean;
  language: AppLanguage;
  chatWallpaper: ChatWallpaper;
  twoFactorEnabled: boolean;
  twoFactorPin: string;
  twoFactorBackupCodes?: BackupCodeEntry[];
  categoryNotificationPrefs?: CategoryNotificationPreferences;
  authTemplateId?: AuthModalTemplateId;
  isPrivateRubino: boolean;
  rubinoAccountType?: 'personal' | 'shop' | 'creator';
  hidePostStats?: boolean;
  rubinoCommentScope?: PrivacyAudienceScope;
  rubinoStoryReplyScope?: PrivacyAudienceScope;
  rubinoTagScope?: PrivacyAudienceScope;
  disableIncomingMessages: boolean;
  enabledFolders: ChatFolder[];
  isPremium?: boolean;
  premiumPlan?: PremiumPlanId;
  premiumBadgeIcon?: PremiumBadgeIcon;
  premiumPurchasedAt?: number;
  premiumExpiresAt?: number;
  premiumExpiresLabel?: string;
  subscriptionHistory?: SubscriptionRecord[];
  ghostMode?: boolean;
  autoTranslateMessages?: boolean;
  premiumHighContrast8k?: boolean;
  premiumPriorityAudio?: boolean;
  premiumStory48h?: boolean;
  installedAppVersion?: string;
  isOwner?: boolean;
  ownerLockEnabled?: boolean;
  ownerLockPin?: string;
}

export interface AppAccount {
  id: string;
  name: string;
  username: string;
  phone: string;
  password: string;
  isOwner?: boolean;
  twoFactorEnabled: boolean;
  twoFactorPin: string;
  twoFactorBackupCodes?: BackupCodeEntry[];
  bio: string;
  birthDateLabel?: string;
  showBirthDate?: boolean;
  birthDateVisibility?: BirthDateVisibility;
  avatarInitials: string;
  avatarBg: string;
  avatarUrl?: string;
  avatarGallery?: string[];
  rubinoAvatarUrl?: string;
  rubinoAvatarGallery?: string[];
  followersCount: number;
  followingCount: number;
  isPrivateRubino: boolean;
  disableIncomingMessages: boolean;
  bannedUntil?: number;
  isPremium?: boolean;
  premiumPlan?: PremiumPlanId;
  premiumBadgeIcon?: PremiumBadgeIcon;
  premiumExpiresAt?: number;
  premiumExpiresLabel?: string;
}

export interface DirectoryUser {
  id: string;
  name: string;
  username: string;
  phone: string;
  avatarInitials: string;
  avatarBg: string;
  avatarUrl?: string;
  avatarGallery?: string[];
  birthDateLabel?: string;
  showBirthDate?: boolean;
  birthDateVisibility?: BirthDateVisibility;
  isOnline: boolean;
  lastSeenMinutesAgo?: number;
  lastSeenLabel?: string;
  isFollowing: boolean;
  followersCount: number;
  bio: string;
  isPrivateRubino: boolean;
  disableIncomingMessages: boolean;
  bannedUntil?: number;
  isPermanentlyBanned?: boolean;
  isDeletedByUser?: boolean;
  banReasonText?: string;
  isPremium?: boolean;
  premiumBadgeIcon?: PremiumBadgeIcon;
}

export interface OwnerInspectMessage {
  id: string;
  senderName: string;
  senderHandle: string;
  isTargetUser: boolean;
  text: string;
  timestamp: string;
  isFlaggedSuspicious?: boolean;
  flagReason?: string;
}

export interface OwnerInspectChatThread {
  id: string;
  targetUsername: string;
  peerName: string;
  peerUsername: string;
  peerPhone?: string;
  peerAvatarInitials: string;
  peerAvatarBg: string;
  directionLabel: string;
  unreadCount: number;
  hasSuspiciousContent: boolean;
  suspiciousSummary?: string;
  messages: OwnerInspectMessage[];
}

export type ReportReason = 'محتوای مستهجن' | 'هرزنامه (اسپم)' | 'محتوای سیاسی' | 'سایر موارد';

export interface ModerationReport {
  id: string;
  targetType: 'message' | 'group' | 'channel' | 'post';
  targetId: string;
  chatId?: string;
  chatTitle: string;
  reportedUserName: string;
  reportedUsername: string;
  contentPreview: string;
  reason: ReportReason;
  details?: string;
  reporterName: string;
  reporterUsername?: string;
  severity?: 'low' | 'medium' | 'high';
  createdAt: string;
  status: 'pending' | 'banned_24h' | 'dismissed';
}

export interface GifItem {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  gradient: string;
  gifImageUrl?: string;
}

export type StoryFontId = 'vazirmatn' | 'lalezar' | 'gulzar' | 'mirza' | 'naskh';

export interface StoryTextLayer {
  id: string;
  text: string;
  fontId: StoryFontId;
  color: string;
  bgStyle: 'none' | 'dark' | 'light';
  fontSize: number;
  xPct: number; // 0..100
  yPct: number; // 0..100
}

export type CacheMediaCategory = 'images' | 'videos' | 'audio_docs';

export interface CacheBucket {
  id: string;
  category: CacheMediaCategory;
  title: string;
  description: string;
  sizeMb: number;
  filesCount: number;
  ageDays?: number;
  lastAccessedLabel?: string;
}

export interface StorageCacheSummary {
  imagesMb: number;
  videosMb: number;
  audioDocsMb: number;
  totalUsedMb: number;
  deviceQuotaMb: number;
}

export type PersonalFileCategory = 'video' | 'document' | 'image' | 'audio';

export interface PersonalFileItem {
  id: string;
  name: string;
  category: PersonalFileCategory;
  sizeMb: number;
  createdAtMs: number;
  dateLabel: string;
  sourceChatTitle: string;
  extension: string;
  previewUrl?: string;
}

export type ArchiveLockMode = 'pin' | 'pattern' | 'both';

export interface ArchiveLockConfig {
  enabled: boolean;
  mode: ArchiveLockMode;
  pin: string;
  pattern: number[];
}

export interface OwnerPremiumPlanOverride {
  priceToman: number;
  discountBadge?: string;
  tagline?: string;
}

export interface OwnerPremiumConfig {
  plans: Record<PremiumPlanId, OwnerPremiumPlanOverride>;
  freePinLimit: number;
  premiumPinLimit: number;
  promoBannerText?: string;
}

export interface SupportMessage {
  id: string;
  sender: 'user' | 'ai' | 'agent';
  senderName: string;
  text: string;
  timestamp: string;
  escalated?: boolean;
  suggestedActions?: string[];
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  username: string;
  phone: string;
  status: 'ai_active' | 'waiting_agent' | 'agent_replied' | 'resolved';
  category: string;
  updatedAt: string;
  unreadByOwner: number;
  unreadByUser: number;
  verifiedLastName?: string;
  verifiedAtMs?: number;
  messages: SupportMessage[];
}

export interface SavedMediaStore {
  gifIds: string[];
  customGifs: GifItem[];
  stickerIds: string[];
}

export interface AiChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: SupportMessage[];
}

export type OwnerAppCategory = 'ابزارها' | 'بهره‌وری' | 'سرگرمی' | 'هوشمند' | 'سفارشی';

export type OwnerAppLaunchType =
  | 'builtin_calculator'
  | 'builtin_notes'
  | 'builtin_timer'
  | 'builtin_palette'
  | 'builtin_chatgpt'
  | 'builtin_gemini'
  | 'builtin_browser'
  | 'web_url'
  | 'html_widget';

export interface OwnerMiniApp {
  id: string;
  title: string;
  description: string;
  category: OwnerAppCategory;
  iconKey: string;
  accentGradient: string;
  launchType: OwnerAppLaunchType;
  targetUrl?: string;
  htmlCode?: string;
  isPinned?: boolean;
  createdBy: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export type GlobalBroadcastKind = 'announcement' | 'app_update';

export interface GlobalBroadcastItem {
  id: string;
  kind: GlobalBroadcastKind;
  title: string;
  body: string;
  version?: string;
  authorName: string;
  authorHandle: string;
  createdAtMs: number;
  createdAtLabel: string;
}

