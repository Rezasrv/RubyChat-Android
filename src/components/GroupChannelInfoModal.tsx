import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  AtSign,
  Ban,
  BarChart3,
  Bell,
  BellOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Download,
  Edit3,
  FileText,
  Flag,
  Globe,
  Layers,
  Link2,
  Lock,
  LogOut,
  MessageSquare,
  MoreVertical,
  Music,
  Palette,
  Phone,
  PlusSquare,
  QrCode,
  RotateCcw,
  Search,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  User,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ChannelGroupAdminPermissions,
  Chat,
  ChatAccessLevel,
  ChatBubbleThemeId,
  CommunityTemplateId,
  DirectoryUser,
  GroupMember,
  ReportReason,
} from '../types/rubika';
import { toPersianDigits, validateAndBuildChannelIdentity } from '../utils/chatLogic';
import { RESERVED_CREATOR_HANDLES } from '../utils/moderationLogic';
import {
  computeRealChannelAnalytics,
  CURATED_CHANNEL_REACTION_EMOJIS,
  mergeAdminPermissions,
} from '../utils/ownerAppsLogic';
import {
  CHAT_BUBBLE_THEMES,
  COMMUNITY_TEMPLATES,
  getChatBubbleTheme,
  getCommunityTemplate,
} from '../utils/chatThemeLogic';
import { scanChatForSuspiciousItems } from '../utils/moderationLogic';
import {
  canDisplayBirthDate,
  formatBirthDateDisplay,
  hasSavedContactPhone,
} from '../utils/birthDateLogic';
import { Avatar } from './Avatar';

export type GroupChannelModalSection = 'overview' | 'template' | 'stats' | 'members' | 'report';

interface GroupChannelInfoModalProps {
  open: boolean;
  chat: Chat | null;
  initialSection?: GroupChannelModalSection;
  directoryUsers: DirectoryUser[];
  onClose: () => void;
  onUpdateDetails: (
    chatId: string,
    patch: {
      title?: string;
      handle?: string;
      inviteLink?: string;
      description?: string;
      accessLevel?: ChatAccessLevel;
      bubbleTheme?: ChatBubbleThemeId;
      communityTemplate?: CommunityTemplateId;
      slowModeSec?: number;
      lockMediaForMembers?: boolean;
      requireJoinApproval?: boolean;
      autoDeleteTimer?: 'off' | '1d' | '1w' | '1m' | 'custom';
      customAutoDeleteHours?: number;
      allReactionsEnabled?: boolean;
      enabledReactions?: string[];
      signMessages?: boolean;
      avatarUrl?: string;
      avatarGallery?: string[];
      coverGallery?: string[];
    }
  ) => void;
  onManageMember: (
    chatId: string,
    action: 'add' | 'remove' | 'restore' | 'promote' | 'demote',
    member: GroupMember
  ) => void;
  onUpdateMemberPermissions?: (
    chatId: string,
    memberId: string,
    permissions: ChannelGroupAdminPermissions
  ) => void;
  onReportChat: (chat: Chat, reason: ReportReason, details?: string) => void;
  onOpenRubinoProfile?: (handleOrName: string) => void;
  onInstantBlockMember?: (
    chatId: string,
    payload: { name: string; username: string; messageId?: string; reason: string }
  ) => void;
  onToggleMuteChat?: (chatId: string) => void;
  onStartCall?: (chat: Chat, callType: 'voice' | 'video') => void;
  onToggleBlockChatPeer?: (chat: Chat) => void;
  isPeerBlocked?: boolean;
  onDeleteChat?: (chatId: string) => void;
  onLeaveGroupOrChannel?: (chatId: string) => void;
}

type InfoTab = 'members' | 'admins' | 'removed';

const REPORT_REASONS: ReportReason[] = ['محتوای مستهجن', 'هرزنامه (اسپم)', 'سایر موارد'];

interface ViewsTooltipPayloadItem {
  value?: number;
  payload?: { day?: string; views?: number };
}

const CustomViewsTooltip: React.FC<{
  active?: boolean;
  payload?: ViewsTooltipPayloadItem[];
}> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const day = item.payload?.day ?? '';
  const views = item.value ?? item.payload?.views ?? 0;
  return (
    <div
      dir="rtl"
      className="px-3 py-2 rounded-xl bg-slate-900/95 text-white border border-slate-700 shadow-lg text-xs space-y-0.5"
    >
      <p className="font-bold text-teal-300">{day}</p>
      <p className="tabular-nums font-semibold">
        {toPersianDigits(Number(views).toLocaleString('en-US'))} بازدید دقیق
      </p>
    </div>
  );
};

export const GroupChannelInfoModal: React.FC<GroupChannelInfoModalProps> = ({
  open,
  chat,
  initialSection = 'overview',
  directoryUsers,
  onClose,
  onUpdateDetails,
  onManageMember,
  onUpdateMemberPermissions,
  onReportChat,
  onOpenRubinoProfile,
  onInstantBlockMember,
  onToggleMuteChat,
  onStartCall,
  onToggleBlockChatPeer,
  isPeerBlocked = false,
  onDeleteChat,
  onLeaveGroupOrChannel,
}) => {
  const [section, setSection] = useState<GroupChannelModalSection>(initialSection);
  const [activeTab, setActiveTab] = useState<InfoTab>('members');
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editHandle, setEditHandle] = useState('');
  const [editInviteLink, setEditInviteLink] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAccessLevel, setEditAccessLevel] = useState<ChatAccessLevel>('public');
  const [showAddMemberPicker, setShowAddMemberPicker] = useState(false);
  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('هرزنامه (اسپم)');
  const [reportDetails, setReportDetails] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [editingAdminMemberId, setEditingAdminMemberId] = useState<string | null>(null);
  const [communityMediaTab, setCommunityMediaTab] = useState<'media' | 'files' | 'links' | 'music' | 'voice'>('media');
  const [coverIdx, setCoverIdx] = useState(0);
  // Rubika dark direct profile state
  const [directOverflowOpen, setDirectOverflowOpen] = useState(false);
  const [directMediaTab, setDirectMediaTab] = useState<'media' | 'files' | 'links' | 'music' | 'voice' | 'gifs'>('media');
  const [showPeerQrModal, setShowPeerQrModal] = useState(false);
  const [editingDirectContact, setEditingDirectContact] = useState(false);
  const [directEditName, setDirectEditName] = useState('');
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [galleryLightbox, setGalleryLightbox] = useState<{
    images: string[];
    index: number;
    title: string;
    sourceKind?: 'avatar' | 'cover';
  } | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);

  useEffect(() => {
    if (chat) {
      setEditTitle(chat.title);
      setEditHandle(chat.handle ?? '');
      setEditInviteLink(chat.inviteLink ?? '');
      setEditDescription(chat.description ?? '');
      setEditAccessLevel(chat.accessLevel ?? 'public');
      setDirectEditName(chat.title);
      setEditingDirectContact(false);
      setDirectOverflowOpen(false);
      setShowPeerQrModal(false);
      setShowLeaveConfirm(false);
      setGalleryLightbox(null);
      setLightboxZoom(1);
      setIsEditing(false);
      setShowAddMemberPicker(false);
      setEditingAdminMemberId(null);
      setCoverIdx(0);
      setSection(initialSection);
      setShowReportBox(initialSection === 'report');
      setMemberSearch('');
      setNotice('');
    }
  }, [chat, open, initialSection]);

  if (!open || !chat) return null;

  const isGroupOrChannel = chat.kind === 'group' || chat.kind === 'channel';
  const activeBubbleTheme = getChatBubbleTheme(chat.bubbleTheme);
  const activeCommunityTemplate = getCommunityTemplate(chat.communityTemplate);
  const members = chat.members ?? [];
  const qMember = memberSearch.trim().toLowerCase();
  const filteredMembers = qMember
    ? members.filter(
        (m) =>
          m.name.toLowerCase().includes(qMember) ||
          m.username.toLowerCase().includes(qMember) ||
          (m.phone && m.phone.includes(qMember))
      )
    : members;
  const admins = filteredMembers.filter((m) => m.role === 'owner' || m.role === 'admin');
  const removed = chat.removedMembers ?? [];
  const realAnalytics = computeRealChannelAnalytics(chat);
  const dailyViews = realAnalytics.dailyViews;
  const suspiciousItems = isGroupOrChannel ? scanChatForSuspiciousItems(chat) : [];
  const totalWeekViews = realAnalytics.totalViews;
  const avgDailyViews = realAnalytics.avgViewsPerPost;
  const totalMessages = realAnalytics.totalMessages;
  const engagementRate = realAnalytics.engagementRatePct;

  const addableUsers = directoryUsers.filter(
    (du) => !members.some((m) => m.id === du.id || m.username === du.username)
  );
  const directPeerDirectoryUser =
    chat.kind === 'direct'
      ? directoryUsers.find(
          (du) =>
            (chat.peerUsername &&
              du.username.toLowerCase() === chat.peerUsername.toLowerCase()) ||
            du.name === chat.title
        )
      : undefined;

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (chat.kind === 'channel') {
      const check = validateAndBuildChannelIdentity(editHandle, {
        directoryUsers,
        reservedHandles: RESERVED_CREATOR_HANDLES,
        currentChatId: chat.id,
      });
      if (!check.ok) {
        setNotice(check.error ?? 'آیدی کانال معتبر نیست.');
        return;
      }
      const nextInviteLink =
        editInviteLink.trim() && editInviteLink.trim() !== (chat.inviteLink ?? '').trim()
          ? editInviteLink.trim()
          : check.inviteLink;
      onUpdateDetails(chat.id, {
        title: editTitle,
        handle: check.handle,
        inviteLink: nextInviteLink,
        description: editDescription,
      });
      setIsEditing(false);
      setNotice('مشخصات و تنظیمات کانال با موفقیت به‌روزرسانی شد.');
      return;
    }

    onUpdateDetails(chat.id, {
      title: editTitle,
      handle: editHandle.trim(),
      inviteLink: editInviteLink,
      description: editDescription,
      accessLevel: chat.kind === 'group' ? editAccessLevel : undefined,
    });
    setIsEditing(false);
    setNotice('مشخصات و تنظیمات گفتگو با موفقیت به‌روزرسانی شد.');
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    onReportChat(chat, reportReason, reportDetails);
    setShowReportBox(false);
    setReportDetails('');
    setNotice('گزارش تخلف برای بررسی به پنل مدیر برنامه ارسال شد.');
  };

  const handleAddDirectoryUser = (du: DirectoryUser) => {
    onManageMember(chat.id, 'add', {
      id: du.id,
      name: du.name,
      username: du.username,
      phone: du.phone,
      avatarInitials: du.avatarInitials,
      avatarBg: du.avatarBg,
      role: 'member',
    });
    setShowAddMemberPicker(false);
    setNotice(`«${du.name}» به فهرست اعضا اضافه شد.`);
  };

  const groupAvatarGallery =
    chat.avatarGallery && chat.avatarGallery.length > 0 ? chat.avatarGallery : [];

  const handleDownloadLightboxPhoto = (imageUrl: string, title: string, idx: number) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `rubichat-avatar-${title.replace(/\s+/g, '_')}-${idx + 1}.jpg`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setNotice('تصویر پروفایل آماده دانلود شد.');
  };

  const handleDeleteLightboxPhoto = (idx: number) => {
    if (!galleryLightbox || chat.kind === 'direct') return;
    const remaining = galleryLightbox.images.filter((_, i) => i !== idx);
    if (galleryLightbox.sourceKind === 'cover') {
      onUpdateDetails(chat.id, { coverGallery: remaining });
    } else {
      onUpdateDetails(chat.id, {
        avatarGallery: remaining,
        avatarUrl: remaining[0] ?? '',
      });
    }
    setLightboxZoom(1);
    if (remaining.length === 0) {
      setGalleryLightbox(null);
    } else {
      setGalleryLightbox({
        ...galleryLightbox,
        images: remaining,
        index: Math.min(idx, remaining.length - 1),
      });
    }
    setNotice('تصویر انتخاب‌شده با موفقیت حذف شد.');
  };

  const renderGalleryLightbox = () => {
    if (!galleryLightbox || galleryLightbox.images.length === 0) return null;
    const total = galleryLightbox.images.length;
    const currentIdx = Math.max(0, Math.min(galleryLightbox.index, total - 1));
    const currentUrl = galleryLightbox.images[currentIdx];
    const canDeletePhoto = chat.kind !== 'direct';
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`گالری تصاویر ${galleryLightbox.title}`}
        data-testid="profile-photo-lightbox"
        className="fixed inset-0 z-[80] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-between p-4 text-white"
      >
        <div className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-2.5 bg-white/8 border border-white/10 rounded-2xl px-3.5 py-2.5 backdrop-blur-md">
          <div className="min-w-0">
            <p className="text-sm font-extrabold truncate">{galleryLightbox.title}</p>
            <p className="text-xs text-slate-300 tabular-nums">
              تصویر {toPersianDigits(currentIdx + 1)} از {toPersianDigits(total)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-1 bg-white/10 rounded-full p-1">
              <button
                type="button"
                data-testid="profile-photo-lightbox-zoom-out"
                onClick={() => setLightboxZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                aria-label="کوچک‌نمایی تصویر"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-1.5 text-[11px] font-bold tabular-nums">
                {toPersianDigits(Math.round(lightboxZoom * 100))}٪
              </span>
              <button
                type="button"
                data-testid="profile-photo-lightbox-zoom-in"
                onClick={() => setLightboxZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                aria-label="بزرگ‌نمایی تصویر"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              data-testid="profile-photo-lightbox-download"
              onClick={() => handleDownloadLightboxPhoto(currentUrl, galleryLightbox.title, currentIdx)}
              aria-label="دانلود تصویر پروفایل"
              className="min-h-[36px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>دانلود</span>
            </button>
            {canDeletePhoto && (
              <button
                type="button"
                data-testid="profile-photo-lightbox-delete"
                onClick={() => handleDeleteLightboxPhoto(currentIdx)}
                aria-label="پاک کردن تصویر پروفایل"
                className="min-h-[36px] px-3 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>پاک کردن</span>
              </button>
            )}
            <button
              type="button"
              data-testid="profile-photo-lightbox-close"
              onClick={() => {
                setGalleryLightbox(null);
                setLightboxZoom(1);
              }}
              aria-label="بستن نمایش تمام‌صفحه عکس"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="relative w-full max-w-2xl flex-1 flex items-center justify-center my-3 overflow-auto">
          {total > 1 && (
            <button
              type="button"
              data-testid="profile-photo-lightbox-prev"
              onClick={() => {
                setLightboxZoom(1);
                setGalleryLightbox((curr) =>
                  curr ? { ...curr, index: (curr.index - 1 + total) % total } : null
                );
              }}
              aria-label="عکس قبلی"
              className="absolute right-2 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
          <img
            src={currentUrl}
            alt={`${galleryLightbox.title} - ${currentIdx + 1}`}
            referrerPolicy="no-referrer"
            onDoubleClick={() => setLightboxZoom((z) => (z > 1 ? 1 : 2))}
            style={{ transform: `scale(${lightboxZoom})` }}
            className="max-h-[68dvh] max-w-full rounded-2xl object-contain shadow-2xl transition-transform duration-200 cursor-zoom-in"
          />
          {total > 1 && (
            <button
              type="button"
              data-testid="profile-photo-lightbox-next"
              onClick={() => {
                setLightboxZoom(1);
                setGalleryLightbox((curr) =>
                  curr ? { ...curr, index: (curr.index + 1) % total } : null
                );
              }}
              aria-label="عکس بعدی"
              className="absolute left-2 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
        </div>

        {total > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
            {galleryLightbox.images.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => {
                  setLightboxZoom(1);
                  setGalleryLightbox((curr) => (curr ? { ...curr, index: idx } : null));
                }}
                aria-label={`نمایش عکس ${idx + 1}`}
                className={`w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                  idx === currentIdx ? 'border-sky-400 scale-105' : 'border-white/20 opacity-65'
                }`}
              >
                <img src={imgUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (chat.kind === 'direct') {
    const peerHandle =
      chat.peerUsername ?? directPeerDirectoryUser?.username ?? '@rubichat_user';
    const peerPhone =
      chat.peerPhone ?? directPeerDirectoryUser?.phone ?? '+98 912 000 0000';
    const peerBio =
      directPeerDirectoryUser?.bio || chat.description || 'کاربر فعال روبی‌چت';
    const rawPeerBirth = chat.birthDateLabel ?? directPeerDirectoryUser?.birthDateLabel;
    const peerSavedPhone = chat.peerPhone ?? directPeerDirectoryUser?.phone;
    const canShowPeerBirth = canDisplayBirthDate(
      rawPeerBirth,
      chat.showBirthDate ?? directPeerDirectoryUser?.showBirthDate,
      chat.birthDateVisibility ?? directPeerDirectoryUser?.birthDateVisibility,
      { isContact: !isPeerBlocked && hasSavedContactPhone(peerSavedPhone) }
    );
    const peerBirthFormatted = canShowPeerBirth ? formatBirthDateDisplay(rawPeerBirth) : null;
    const peerBirth = peerBirthFormatted?.label ?? null;
    const directAvatarGallery =
      chat.avatarGallery && chat.avatarGallery.length > 0
        ? chat.avatarGallery
        : directPeerDirectoryUser?.avatarGallery && directPeerDirectoryUser.avatarGallery.length > 0
          ? directPeerDirectoryUser.avatarGallery
          : directPeerDirectoryUser?.avatarUrl
            ? [directPeerDirectoryUser.avatarUrl]
            : [];

    const mediaMessages = chat.messages.filter(
      (m) => (m.kind === 'image' && m.imageUrl) || (m.kind === 'video' && (m.videoUrl || m.videoPosterUrl))
    );
    const linkMessages = chat.messages.filter((m) => Boolean(m.linkPreview?.url) || /https?:\/\//i.test(m.text));
    const voiceMessages = chat.messages.filter((m) => m.kind === 'voice');
    const gifMessages = chat.messages.filter((m) => m.kind === 'gif');
    const musicMessages = chat.messages.filter(
      (m) =>
        (m.kind === 'file' && m.fileMimeType?.startsWith('audio/')) ||
        /\.(mp3|wav|ogg|m4a)$/i.test(m.fileName || m.text)
    );
    const fileMessages = chat.messages.filter(
      (m) =>
        (m.kind === 'file' && !m.fileMimeType?.startsWith('audio/')) ||
        m.kind === 'post_share' ||
        /\.(pdf|zip|rar|apk|docx?|txt)$/i.test(m.fileName || m.text)
    );

    const autoDeleteLabel =
      chat.autoDeleteTimer === '1d'
        ? '۱ روز'
        : chat.autoDeleteTimer === '1w'
          ? '۱ هفته'
          : chat.autoDeleteTimer === '1m'
            ? '۱ ماه'
            : chat.autoDeleteTimer === 'custom'
              ? `${toPersianDigits(chat.customAutoDeleteHours ?? 12)} ساعت`
              : 'خاموش';

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="direct-profile-name"
        data-testid="direct-peer-profile-modal"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      >
        <div
          dir="rtl"
          className="relative w-full sm:max-w-md h-full sm:h-auto sm:max-h-[92dvh] flex flex-col bg-[#1c2733] text-white sm:rounded-3xl shadow-2xl overflow-hidden border border-white/10"
        >
          {/* Top Navigation Bar */}
          <div className="px-4 pt-3 pb-1 flex items-center justify-between relative z-30">
            <button
              type="button"
              onClick={onClose}
              aria-label="بازگشت به گفتگو"
              className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="relative">
              <button
                type="button"
                data-testid="direct-profile-overflow-btn"
                onClick={() => setDirectOverflowOpen((v) => !v)}
                aria-label="گزینه‌های پروفایل"
                className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {directOverflowOpen && (
                <>
                  <div
                    aria-hidden="true"
                    onClick={() => setDirectOverflowOpen(false)}
                    className="fixed inset-0 z-30"
                  />
                  <div
                    data-testid="direct-profile-overflow-menu"
                    className="absolute left-0 top-11 z-40 w-64 rounded-2xl bg-[#23303f] border border-white/10 shadow-2xl overflow-hidden text-sm"
                  >
                    <div className="py-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.clipboard?.writeText) {
                            void navigator.clipboard.writeText(`${chat.title} (${peerHandle}) - ${peerPhone}`).catch(() => {});
                          }
                          setNotice(`مخاطب «${chat.title}» با موفقیت کپی و آماده اشتراک‌گذاری شد.`);
                          setDirectOverflowOpen(false);
                        }}
                        className="w-full px-4 py-3 hover:bg-white/5 flex items-center gap-3 text-right cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 text-slate-300" />
                        <span>به اشتراک گذاشتن مخاطب</span>
                      </button>

                      {onToggleBlockChatPeer && (
                        <button
                          type="button"
                          onClick={() => {
                            onToggleBlockChatPeer(chat);
                            setNotice(isPeerBlocked ? 'مسدودی کاربر برداشته شد.' : 'کاربر مسدود شد.');
                            setDirectOverflowOpen(false);
                          }}
                          className="w-full px-4 py-3 hover:bg-white/5 flex items-center gap-3 text-right cursor-pointer"
                        >
                          <Ban className="w-4 h-4 text-slate-300" />
                          <span>{isPeerBlocked ? 'رفع مسدودی کاربر' : 'مسدود کردن کاربر'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingDirectContact(true);
                          setDirectOverflowOpen(false);
                        }}
                        className="w-full px-4 py-3 hover:bg-white/5 flex items-center gap-3 text-right cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4 text-slate-300" />
                        <span>ویرایش مخاطب</span>
                      </button>

                      {onDeleteChat && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteChat(chat.id);
                            setDirectOverflowOpen(false);
                            onClose();
                          }}
                          className="w-full px-4 py-3 hover:bg-white/5 flex items-center gap-3 text-right text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>حذف مخاطب</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setNotice(`میانبر گفتگوی «${chat.title}» به صفحه اصلی اضافه شد.`);
                          setDirectOverflowOpen(false);
                        }}
                        className="w-full px-4 py-3 hover:bg-white/5 flex items-center gap-3 text-right cursor-pointer"
                      >
                        <PlusSquare className="w-4 h-4 text-slate-300" />
                        <span>افزودن به صفحه اصلی</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {notice && (
              <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-sky-500/20 border border-sky-400/30 text-xs text-sky-200 flex items-center justify-between gap-2">
                <span>{notice}</span>
                <button type="button" onClick={() => setNotice('')} className="text-sky-300 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Centered Avatar + Name + Last Seen */}
            <div className="flex flex-col items-center text-center px-5 pt-2 pb-5">
              {directAvatarGallery.length > 0 ? (
                <button
                  type="button"
                  data-testid="direct-profile-avatar-btn"
                  onClick={() =>
                    setGalleryLightbox({
                      images: directAvatarGallery,
                      index: 0,
                      title: chat.title,
                    })
                  }
                  aria-label={`مشاهده گالری عکس‌های ${chat.title}`}
                  className="relative group cursor-pointer focus:outline-none"
                >
                  <Avatar
                    initials={chat.avatarInitials}
                    bgClass={chat.avatarBg}
                    imageUrl={directAvatarGallery[0]}
                    size="xl"
                    isOnline={chat.isOnline}
                    kind={chat.kind}
                  />
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-500 text-white text-[10px] font-extrabold shadow tabular-nums whitespace-nowrap">
                    {toPersianDigits(directAvatarGallery.length)} عکس
                  </span>
                </button>
              ) : (
                <Avatar
                  initials={chat.avatarInitials}
                  bgClass={chat.avatarBg}
                  size="xl"
                  isOnline={chat.isOnline}
                  kind={chat.kind}
                />
              )}
              {editingDirectContact ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (directEditName.trim()) {
                      onUpdateDetails(chat.id, { title: directEditName.trim() });
                    }
                    setEditingDirectContact(false);
                    setNotice('نام مخاطب به‌روزرسانی شد.');
                  }}
                  className="mt-3 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={directEditName}
                    onChange={(e) => setDirectEditName(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-[#283546] border border-white/15 text-sm text-white text-center"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-sky-500 text-white text-xs font-bold cursor-pointer"
                  >
                    ذخیره
                  </button>
                </form>
              ) : (
                <h3 id="direct-profile-name" className="mt-3 text-xl font-extrabold text-white">
                  {chat.title}
                </h3>
              )}
              <p className={`mt-1 text-xs font-semibold ${chat.isOnline ? 'text-emerald-400' : 'text-slate-400'}`}>
                {chat.isOnline ? 'آنلاین' : `آفلاین · ${chat.lastSeenText ?? 'آخرین بازدید اخیراً'}`}
              </p>

              {/* 4 Rounded Action Tiles */}
              <div className="mt-5 w-full grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 px-1.5 rounded-2xl bg-[#283546] hover:bg-[#314155] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-5 h-5 text-white" />
                  <span className="text-[11px] font-semibold text-slate-100">پیام ها</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleMuteChat?.(chat.id);
                    setNotice(chat.isMuted ? 'اعلان گفتگو فعال شد.' : 'گفتگو بی‌صدا شد.');
                  }}
                  className="py-3 px-1.5 rounded-2xl bg-[#283546] hover:bg-[#314155] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {chat.isMuted ? (
                    <BellOff className="w-5 h-5 text-amber-400" />
                  ) : (
                    <Bell className="w-5 h-5 text-white" />
                  )}
                  <span className="text-[11px] font-semibold text-slate-100">
                    {chat.isMuted ? 'باصدا کردن' : 'بی‌صدا کردن'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartCall?.(chat, 'voice');
                  }}
                  className="py-3 px-1.5 rounded-2xl bg-[#283546] hover:bg-[#314155] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Phone className="w-5 h-5 text-white" />
                  <span className="text-[11px] font-semibold text-slate-100">تماس صوتی</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartCall?.(chat, 'video');
                  }}
                  className="py-3 px-1.5 rounded-2xl bg-[#283546] hover:bg-[#314155] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Video className="w-5 h-5 text-white" />
                  <span className="text-[11px] font-semibold text-slate-100">تماس ویدئویی</span>
                </button>
              </div>
            </div>

            {/* Info Rows Section */}
            <div data-testid="direct-profile-rows" className="px-5 py-2 space-y-4 border-t border-white/5">
              <div>
                <p dir="ltr" className="text-sm font-semibold text-white text-right tabular-nums">
                  {peerPhone}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">شماره تلفن</p>
              </div>

              <div>
                <p className="text-sm font-semibold text-white">{peerBio}</p>
                <p className="text-xs text-slate-400 mt-0.5">بیوگرافی</p>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p dir="ltr" className="text-sm font-semibold text-white text-right">
                    {peerHandle}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">نام کاربری</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPeerQrModal((v) => !v)}
                  aria-label="نمایش کد QR مخاطب"
                  className="w-9 h-9 rounded-xl hover:bg-white/10 text-sky-400 flex items-center justify-center cursor-pointer"
                >
                  <QrCode className="w-5 h-5" />
                </button>
              </div>

              {showPeerQrModal && (
                <div className="p-3 rounded-2xl bg-[#23303f] border border-sky-400/30 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <p className="font-bold text-sky-300">کد اختصاصی {peerHandle}</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">rubichat.ir/u/{peerHandle.replace(/^@/, '')}</p>
                  </div>
                  <QrCode className="w-10 h-10 text-sky-400 shrink-0" />
                </div>
              )}

              {peerBirth && (
                <div data-testid="direct-profile-birthdate">
                  <p className="text-sm font-semibold text-white">{peerBirth}</p>
                  <p className="text-xs text-slate-400 mt-0.5">تاریخ تولد</p>
                </div>
              )}

              {onOpenRubinoProfile && (
                <button
                  type="button"
                  data-testid="direct-profile-open-rubino-btn"
                  onClick={() => {
                    onClose();
                    onOpenRubinoProfile(peerHandle);
                  }}
                  className="w-full py-2 text-right text-sm font-semibold text-white hover:text-sky-400 transition-colors cursor-pointer"
                >
                  مشاهده صفحه ی روبینو
                </button>
              )}
            </div>

            {/* Bottom 6-Tab Shared Media Strip */}
            <div className="mt-3 border-t border-white/10">
              <div className="flex items-center justify-between px-2 overflow-x-auto no-scrollbar border-b border-white/10">
                {(
                  [
                    { id: 'media', label: 'رسانه' },
                    { id: 'files', label: 'فایل‌ها' },
                    { id: 'links', label: 'لینک‌ها' },
                    { id: 'music', label: 'موسیقی' },
                    { id: 'voice', label: 'صدا' },
                    { id: 'gifs', label: 'گیف‌ها' },
                  ] as const
                ).map((t) => {
                  const active = directMediaTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDirectMediaTab(t.id)}
                      className={`px-3 py-3 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-sky-400 text-sky-400'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-2 min-h-[160px]">
                {directMediaTab === 'media' &&
                  (mediaMessages.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      هنوز تصویر یا ویدیویی در این گفتگو ارسال نشده است.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-1">
                      {mediaMessages.map((m) => {
                        const thumbUrl = m.videoPosterUrl || m.imageUrl;
                        return (
                          <div key={m.id} className="relative aspect-square bg-[#23303f] overflow-hidden rounded">
                            {m.kind === 'video' ? (
                              <>
                                {thumbUrl ? (
                                  <img src={thumbUrl} alt={m.text || 'ویدیو'} className="w-full h-full object-cover" />
                                ) : m.videoUrl ? (
                                  <video src={m.videoUrl} muted playsInline className="w-full h-full object-cover" />
                                ) : null}
                                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/65 text-[10px] font-bold text-white flex items-center gap-1">
                                  <Video className="w-3 h-3" />
                                  {m.videoDurationSec ? toPersianDigits(m.videoDurationSec) : 'ویدیو'}
                                </span>
                              </>
                            ) : (
                              <img src={m.imageUrl} alt={m.text || 'رسانه'} className="w-full h-full object-cover" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}

                {directMediaTab === 'links' &&
                  (linkMessages.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">لینکی در این گفتگو ثبت نشده است.</p>
                  ) : (
                    <div className="space-y-2 p-2">
                      {linkMessages.map((m) => (
                        <div key={m.id} className="p-2.5 rounded-xl bg-[#23303f] text-xs">
                          <p className="font-bold text-sky-400 truncate">{m.linkPreview?.title || m.text}</p>
                          <p className="text-[11px] text-slate-400 truncate">{m.linkPreview?.url || m.text}</p>
                        </div>
                      ))}
                    </div>
                  ))}

                {directMediaTab === 'voice' &&
                  (voiceMessages.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">پیام صوتی‌ای وجود ندارد.</p>
                  ) : (
                    <div className="space-y-2 p-2">
                      {voiceMessages.map((m) => (
                        <div key={m.id} className="p-2.5 rounded-xl bg-[#23303f] flex items-center justify-between text-xs">
                          <span>پیام صوتی ({toPersianDigits(m.voiceDurationSec ?? 5)} ثانیه)</span>
                          <span className="text-slate-400">{m.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  ))}

                {directMediaTab === 'gifs' &&
                  (gifMessages.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">گیفی ارسال نشده است.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 p-2">
                      {gifMessages.map((m) => (
                        <div key={m.id} className="p-2 rounded-xl bg-[#23303f] text-center text-xs overflow-hidden">
                          {m.gifImageUrl ? (
                            <img
                              src={m.gifImageUrl}
                              alt={m.gifTitle || 'گیف'}
                              className="w-full h-20 object-cover rounded-lg mb-1.5"
                            />
                          ) : (
                            <div className="text-xl py-2">{m.gifEmoji || '✨'}</div>
                          )}
                          <p className="truncate font-semibold">{m.gifTitle || 'گیف'}</p>
                        </div>
                      ))}
                    </div>
                  ))}

                {directMediaTab === 'files' &&
                  (fileMessages.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      سند یا فایلی ارسال نشده است.
                    </p>
                  ) : (
                    <div className="space-y-2 p-2">
                      {fileMessages.map((m) => (
                        <div
                          key={m.id}
                          className="p-2.5 rounded-xl bg-[#23303f] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-bold text-white truncate">{m.fileName || m.text}</p>
                              <p className="text-[10px] text-slate-400">
                                {m.fileSizeLabel ? `${m.fileSizeLabel} · ` : ''}
                                {m.timestamp}
                              </p>
                            </div>
                          </div>
                          {m.fileUrl && (
                            <a
                              href={m.fileUrl}
                              download={m.fileName || 'file'}
                              aria-label={`دانلود ${m.fileName || m.text}`}
                              className="w-8 h-8 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 flex items-center justify-center shrink-0"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}

                {directMediaTab === 'music' &&
                  (musicMessages.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      فایل موسیقی وجود ندارد.
                    </p>
                  ) : (
                    <div className="space-y-2 p-2">
                      {musicMessages.map((m) => (
                        <div key={m.id} className="p-2.5 rounded-xl bg-[#23303f] space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Music className="w-4 h-4 text-emerald-400 shrink-0" />
                              <span className="font-bold text-white truncate">{m.fileName || m.text}</span>
                            </div>
                            {m.fileUrl && (
                              <a
                                href={m.fileUrl}
                                download={m.fileName || 'audio'}
                                aria-label={`دانلود ${m.fileName || m.text}`}
                                className="text-sky-400 hover:text-sky-300 shrink-0"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                          {m.fileUrl && (
                            <audio controls src={m.fileUrl} className="w-full h-8" />
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
        {renderGalleryLightbox()}
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-info-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Top Bar with Pencil Edit Icon */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {groupAvatarGallery.length > 0 ? (
              <button
                type="button"
                data-testid="community-profile-avatar-btn"
                onClick={() =>
                  setGalleryLightbox({
                    images: groupAvatarGallery,
                    index: 0,
                    title: chat.title,
                    sourceKind: 'avatar',
                  })
                }
                aria-label={`مشاهده گالری عکس‌های ${chat.title}`}
                className="relative cursor-pointer focus:outline-none shrink-0"
              >
                <Avatar
                  initials={chat.avatarInitials}
                  bgClass={chat.avatarBg}
                  imageUrl={chat.avatarUrl ?? groupAvatarGallery[0]}
                  size="md"
                  isOnline={chat.isOnline}
                  kind={chat.kind}
                />
                <span className="absolute -bottom-1 -left-1 px-1.5 py-0.2 rounded-full bg-teal-600 text-white text-[9px] font-extrabold tabular-nums">
                  {toPersianDigits(groupAvatarGallery.length)}
                </span>
              </button>
            ) : (
              <Avatar
                initials={chat.avatarInitials}
                bgClass={chat.avatarBg}
                imageUrl={chat.avatarUrl}
                size="md"
                isOnline={chat.isOnline}
                kind={chat.kind}
              />
            )}
            <div className="min-w-0">
              <h3 id="group-info-title" className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {chat.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {chat.kind === 'channel' ? (
                  <>
                    مدیریت کانال
                    {' · '}
                    <span className="tabular-nums">
                      {toPersianDigits((chat.membersCount ?? members.length).toLocaleString('en-US'))} عضو
                    </span>
                  </>
                ) : chat.kind === 'group' ? (
                  <>
                    {chat.accessLevel === 'private' ? 'گروه خصوصی' : 'گروه عمومی'}
                    {' · '}
                    <span className="tabular-nums">
                      {toPersianDigits((chat.membersCount ?? members.length).toLocaleString('en-US'))} عضو
                    </span>
                  </>
                ) : chat.kind === 'saved' ? (
                  'تنظیمات فضای ابری پیام‌های ذخیره‌شده'
                ) : (
                  <>
                    تنظیمات گفتگوی شخصی
                    {' · '}
                    <span className={chat.isOnline ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                      {chat.isOnline ? 'آنلاین' : chat.lastSeenText ?? 'آفلاین'}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isGroupOrChannel && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing((v) => !v)}
                  aria-label="ویرایش آیدی، لینک و مشخصات"
                  title="ویرایش مشخصات و لینک"
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    isEditing
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Edit3 className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSection('report');
                    setShowReportBox(true);
                  }}
                  aria-label="گزارش تخلف گروه یا کانال"
                  title="گزارش تخلف"
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer ${
                    section === 'report'
                      ? 'bg-rose-600 text-white'
                      : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  }`}
                >
                  <Flag className="w-5 h-5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن تنظیمات گفتگو"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Structured Folders for Group & Channel */}
        {isGroupOrChannel && (
          <div
            role="tablist"
            aria-label="پوشه‌های مدیریت گروه و کانال"
            data-testid="community-modal-section-tabs"
            className="px-4 sm:px-5 py-2.5 bg-slate-50/90 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0"
          >
            {(
              [
                { id: 'overview', label: 'پوشه مشخصات', icon: Compass },
                { id: 'members', label: 'پوشه اعضا و مدیران', icon: Users },
                { id: 'template', label: `پوشه قالب ${chat.kind === 'channel' ? 'کانال' : 'گروه'}`, icon: Layers },
                { id: 'stats', label: 'پوشه آمار و تحلیل', icon: BarChart3 },
                { id: 'report', label: 'پوشه گزارش و پایش', icon: Flag },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`community-section-tab-${item.id}`}
                  onClick={() => {
                    setSection(item.id);
                    if (item.id === 'report') setShowReportBox(true);
                  }}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? item.id === 'report'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* Edit Form (Toggled by Pencil Icon) */}
          {isEditing ? (
            <form
              onSubmit={handleSaveEdit}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <h4 className="text-xs font-bold text-teal-700 dark:text-teal-400">
                ویرایش عنوان، آیدی و لینک دعوت
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-chat-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {chat.kind === 'channel' ? 'نام کانال' : 'نام گروه'}
                  </label>
                  <input
                    id="edit-chat-title"
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                {chat.kind === 'channel' && (
                  <div>
                    <label htmlFor="edit-chat-handle" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      آیدی کانال
                    </label>
                    <input
                      id="edit-chat-handle"
                      type="text"
                      dir="ltr"
                      value={editHandle}
                      onChange={(e) => setEditHandle(e.target.value)}
                      placeholder="@channel_id"
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-left text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}
                <div className={chat.kind === 'group' ? '' : 'sm:col-span-2'}>
                  <label htmlFor="edit-chat-link" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    لینک دعوت {chat.kind === 'channel' ? 'کانال' : 'گروه'}
                  </label>
                  <input
                    id="edit-chat-link"
                    type="text"
                    dir="ltr"
                    value={editInviteLink}
                    onChange={(e) => setEditInviteLink(e.target.value)}
                    placeholder="rubichat.ir/join/..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-left text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              {chat.kind === 'group' && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    سطح دسترسی گروه
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditAccessLevel('public')}
                      aria-pressed={editAccessLevel === 'public'}
                      className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        editAccessLevel === 'public'
                          ? 'border-slate-950 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                      <span>گروه عمومی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditAccessLevel('private')}
                      aria-pressed={editAccessLevel === 'private'}
                      className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        editAccessLevel === 'private'
                          ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                      <span>گروه خصوصی</span>
                    </button>
                  </div>
                </div>
              )}
              <div>
                <label htmlFor="edit-chat-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  توضیحات
                </label>
                <input
                  id="edit-chat-desc"
                  type="text"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
                >
                  ذخیره تغییرات
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Expandable Cover Gallery Strip */}
              {isGroupOrChannel && (chat.coverGallery?.length || groupAvatarGallery.length > 0) && (
                (() => {
                  const hasCoverGallery = Boolean(chat.coverGallery?.length);
                  const covers = hasCoverGallery ? chat.coverGallery! : groupAvatarGallery;
                  const safeIdx = Math.max(0, Math.min(coverIdx, covers.length - 1));
                  return (
                    <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-md">
                      <img
                        src={covers[safeIdx]}
                        alt={chat.title}
                        className="w-full h-44 object-cover cursor-pointer"
                        onClick={() =>
                          setGalleryLightbox({
                            images: covers,
                            index: safeIdx,
                            title: chat.title,
                            sourceKind: hasCoverGallery ? 'cover' : 'avatar',
                          })
                        }
                      />
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-white text-[10px] font-bold tabular-nums">
                        {toPersianDigits(safeIdx + 1)} از {toPersianDigits(covers.length)}
                      </span>
                      {covers.length > 1 && (
                        <div className="absolute bottom-2 inset-x-0 flex justify-center gap-1.5">
                          {covers.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setCoverIdx(i)}
                              aria-label={`تصویر ${i + 1}`}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                i === safeIdx ? 'w-5 bg-sky-400' : 'w-1.5 bg-white/50'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}

              {/* Quick Action Row (Crisp Light/Dark Glass Tiles) */}
              {isGroupOrChannel && section === 'overview' && (
                <div className="grid grid-cols-4 gap-2">
                  {onLeaveGroupOrChannel && (
                    <button
                      type="button"
                      onClick={() => setShowLeaveConfirm(true)}
                      className="py-2.5 px-1.5 rounded-2xl bg-slate-100/90 hover:bg-rose-50 dark:bg-slate-800/80 dark:hover:bg-rose-950/40 text-slate-800 dark:text-white border border-slate-200/80 dark:border-white/10 flex flex-col items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>ترک کردن</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const shareVal = chat.inviteLink || chat.handle || chat.title;
                      if (navigator.clipboard?.writeText) {
                        void navigator.clipboard.writeText(shareVal).catch(() => {});
                      }
                      setNotice('لینک اشتراک‌گذاری در کلیپ‌بورد کپی شد.');
                    }}
                    className="py-2.5 px-1.5 rounded-2xl bg-slate-100/90 hover:bg-sky-50 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200/80 dark:border-white/10 flex flex-col items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    <Share2 className="w-4 h-4 text-sky-500" />
                    <span>اشتراک‌گذاری</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMuteChat?.(chat.id);
                      setNotice(chat.isMuted ? 'اعلان فعال شد.' : 'بی‌صدا شد.');
                    }}
                    className="py-2.5 px-1.5 rounded-2xl bg-slate-100/90 hover:bg-amber-50 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200/80 dark:border-white/10 flex flex-col items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    {chat.isMuted ? (
                      <BellOff className="w-4 h-4 text-amber-500" />
                    ) : (
                      <Bell className="w-4 h-4 text-sky-500" />
                    )}
                    <span>{chat.isMuted ? 'باصدا' : 'بی‌صدا'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-1.5 rounded-2xl bg-slate-100/90 hover:bg-emerald-50 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200/80 dark:border-white/10 flex flex-col items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    <MessageSquare className="w-4 h-4 text-emerald-500" />
                    <span>گفتگو</span>
                  </button>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#17212b] border border-slate-200/80 dark:border-white/10 space-y-2">
                {chat.description ? (
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {chat.description}
                  </p>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {chat.kind === 'saved'
                      ? 'یادداشت‌ها و فایل‌های شخصی شما در فضای ابری روبی‌چت نگهداری می‌شوند.'
                      : 'توضیحاتی برای این گفتگو ثبت نشده است.'}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  {chat.isOfficial && (
                    <span className="inline-flex items-center gap-1 font-extrabold text-sky-700 dark:text-sky-300">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>کانال رسمی و تاییدشده روبی‌چت</span>
                    </span>
                  )}
                  {chat.kind === 'group' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                      {chat.accessLevel === 'private' ? (
                        <Lock className="w-3.5 h-3.5 text-amber-500" />
                      ) : (
                        <Globe className="w-3.5 h-3.5 text-teal-600" />
                      )}
                      <span>{chat.accessLevel === 'private' ? 'گروه خصوصی' : 'گروه عمومی'}</span>
                    </span>
                  )}
                  {chat.handle && (
                    <span className="flex items-center gap-1">
                      <span>آیدی:</span>
                      <span dir="ltr" className="inline-block font-semibold text-sky-600 dark:text-sky-400">
                        {chat.handle}
                      </span>
                    </span>
                  )}
                  {chat.inviteLink && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Link2 className="w-3.5 h-3.5 text-slate-400" />
                        <span dir="ltr" className="inline-block font-medium text-sky-600 dark:text-sky-400">
                          {chat.inviteLink}
                        </span>
                      </span>
                      <button
                        type="button"
                        data-testid="copy-invite-link-btn"
                        onClick={() => {
                          const rawLink = chat.inviteLink ?? '';
                          const normalizedCopy = rawLink.startsWith('http://') || rawLink.startsWith('https://')
                            ? rawLink
                            : `https://${rawLink}`;
                          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                            void navigator.clipboard.writeText(normalizedCopy).catch(() => {});
                          }
                          setNotice('لینک دعوت در کلیپ‌بورد کپی شد.');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-[11px] font-bold hover:bg-sky-100 cursor-pointer"
                      >
                        کپی لینک
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Advanced Group & Channel Management (Slow Mode, Media Lock, Join Approval) */}
          {isGroupOrChannel && (section === 'overview' || section === 'members') && (
            <section
              data-testid="community-advanced-controls"
              aria-label="تنظیمات و مجوزهای پیشرفته گروه و کانال"
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      تنظیمات و مجوزهای پیشرفته {chat.kind === 'channel' ? 'کانال' : 'گروه'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      کنترل نرخ ارسال پیام (حالت آهسته)، ارسال رسانه و تایید عضویت اعضا
                    </p>
                  </div>
                </div>
              </div>

              {chat.kind === 'group' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>حالت آهسته (Slow Mode)</span>
                    </span>
                    <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                      {(chat.slowModeSec ?? 0) > 0
                        ? `هر ${toPersianDigits(chat.slowModeSec ?? 0)} ثانیه`
                        : 'خاموش'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, 10, 30, 60].map((sec) => {
                      const active = (chat.slowModeSec ?? 0) === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          data-testid={`slow-mode-sec-${sec}`}
                          onClick={() => {
                            onUpdateDetails(chat.id, { slowModeSec: sec });
                            setNotice(
                              sec === 0
                                ? 'حالت آهسته گروه غیرفعال شد.'
                                : `حالت آهسته روی ${toPersianDigits(sec)} ثانیه تنظیم شد.`
                            );
                          }}
                          className={`min-h-[38px] rounded-xl border text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                            active
                              ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {sec === 0 ? 'خاموش' : `${toPersianDigits(sec)} ثانیه`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  role="switch"
                  data-testid="toggle-lock-media"
                  aria-checked={Boolean(chat.lockMediaForMembers)}
                  onClick={() => {
                    const nextVal = !chat.lockMediaForMembers;
                    onUpdateDetails(chat.id, { lockMediaForMembers: nextVal });
                    setNotice(
                      nextVal
                        ? 'ارسال تصویر و ویدیو برای اعضای عادی محدود شد.'
                        : 'محدودیت ارسال رسانه برای اعضا برداشته شد.'
                    );
                  }}
                  className={`p-3 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    chat.lockMediaForMembers
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold">محدودیت ارسال رسانه</p>
                    <p className="text-[11px] opacity-80 truncate">فقط مدیران مجاز به ارسال فایل باشند</p>
                  </div>
                  <span className="text-[11px] font-extrabold shrink-0">
                    {chat.lockMediaForMembers ? 'فعال' : 'آزاد'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  data-testid="toggle-join-approval"
                  aria-checked={Boolean(chat.requireJoinApproval)}
                  onClick={() => {
                    const nextVal = !chat.requireJoinApproval;
                    onUpdateDetails(chat.id, { requireJoinApproval: nextVal });
                    setNotice(
                      nextVal
                        ? 'تایید عضویت اعضای جدید توسط مدیر فعال شد.'
                        : 'عضویت با لینک بدون نیاز به تایید مدیر باز شد.'
                    );
                  }}
                  className={`p-3 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    chat.requireJoinApproval
                      ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold">تایید عضویت توسط مدیر</p>
                    <p className="text-[11px] opacity-80 truncate">بررسی درخواست ورود با لینک دعوت</p>
                  </div>
                  <span className="text-[11px] font-extrabold shrink-0">
                    {chat.requireJoinApproval ? 'الزامی' : 'خودکار'}
                  </span>
                </button>
              </div>

              {/* Channel Sign Messages & Reaction Toggles (Video 2) */}
              <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    role="switch"
                    data-testid="toggle-all-reactions"
                    aria-checked={chat.allReactionsEnabled !== false}
                    onClick={() => {
                      const nextAll = !(chat.allReactionsEnabled !== false);
                      onUpdateDetails(chat.id, { allReactionsEnabled: nextAll });
                      setNotice(nextAll ? 'همه واکنش‌ها فعال شد.' : 'واکنش‌های اختصاصی محدود شد.');
                    }}
                    className="flex-1 min-w-[180px] p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#17212b] flex items-center justify-between gap-2 text-right cursor-pointer"
                  >
                    <span className="text-xs font-extrabold">واکنش‌ها (همه واکنش‌ها)</span>
                    <span className="text-[11px] font-bold text-sky-500">
                      {chat.allReactionsEnabled !== false ? 'فعال' : 'انتخابی'}
                    </span>
                  </button>

                  {chat.kind === 'channel' && (
                    <button
                      type="button"
                      role="switch"
                      data-testid="toggle-sign-messages"
                      aria-checked={Boolean(chat.signMessages)}
                      onClick={() => {
                        const nextSign = !chat.signMessages;
                        onUpdateDetails(chat.id, { signMessages: nextSign });
                        setNotice(nextSign ? 'امضا کردن پیام‌ها در کانال فعال شد.' : 'امضای مدیر از پیام‌ها برداشته شد.');
                      }}
                      className="flex-1 min-w-[180px] p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#17212b] flex items-center justify-between gap-2 text-right cursor-pointer"
                    >
                      <span className="text-xs font-extrabold">امضا کردن پیام‌ها</span>
                      <span className="text-[11px] font-bold text-sky-500">
                        {chat.signMessages ? 'روشن' : 'خاموش'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Curated Per-Emoji Reaction Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {CURATED_CHANNEL_REACTION_EMOJIS.map((emoji) => {
                    const currentList = chat.enabledReactions ?? [...CURATED_CHANNEL_REACTION_EMOJIS];
                    const isOn = chat.allReactionsEnabled !== false || currentList.includes(emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          const exists = currentList.includes(emoji);
                          const nextList = exists
                            ? currentList.filter((e) => e !== emoji)
                            : [...currentList, emoji];
                          onUpdateDetails(chat.id, {
                            allReactionsEnabled: false,
                            enabledReactions: nextList,
                          });
                        }}
                        className={`px-2.5 py-1 rounded-xl text-sm border cursor-pointer transition-all ${
                          isOn
                            ? 'bg-sky-500/15 border-sky-400/50 scale-100'
                            : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-white/10 opacity-45'
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Bottom 5-Tab Shared Media Strip for Groups & Channels (Video 2) */}
          {isGroupOrChannel && section === 'overview' && (
            <section className="rounded-2xl bg-[#17212b] text-white border border-white/10 overflow-hidden">
              <div className="flex items-center justify-between px-2 border-b border-white/10 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'media', label: 'رسانه' },
                    { id: 'files', label: 'فایل‌ها' },
                    { id: 'links', label: 'لینک‌ها' },
                    { id: 'music', label: 'موسیقی' },
                    { id: 'voice', label: 'صدا' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCommunityMediaTab(tab.id)}
                    className={`px-3.5 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap cursor-pointer ${
                      communityMediaTab === tab.id
                        ? 'border-sky-400 text-sky-400'
                        : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="p-3 min-h-[110px]">
                {(() => {
                  const mediaList = chat.messages.filter((m) =>
                    communityMediaTab === 'media'
                      ? (m.kind === 'image' && m.imageUrl) || (m.kind === 'video' && (m.videoUrl || m.videoPosterUrl))
                      : communityMediaTab === 'links'
                        ? Boolean(m.linkPreview?.url) || /https?:\/\//i.test(m.text)
                        : communityMediaTab === 'voice'
                          ? m.kind === 'voice'
                          : communityMediaTab === 'music'
                            ? m.kind === 'file' && m.fileMimeType?.startsWith('audio/')
                            : m.kind === 'file' && !m.fileMimeType?.startsWith('audio/')
                  );
                  if (mediaList.length === 0) {
                    return (
                      <p className="py-6 text-center text-xs text-slate-400">
                        موردی در این بخش ثبت نشده است.
                      </p>
                    );
                  }
                  if (communityMediaTab === 'media') {
                    return (
                      <div className="grid grid-cols-3 gap-1.5">
                        {mediaList.map((m) => (
                          <div key={m.id} className="aspect-square rounded-lg overflow-hidden bg-[#0e1621]">
                            <img
                              src={m.videoPosterUrl || m.imageUrl}
                              alt={m.text || 'رسانه'}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-1.5">
                      {mediaList.map((m) => (
                        <div key={m.id} className="p-2.5 rounded-xl bg-[#0e1621] text-xs flex items-center justify-between gap-2">
                          <span className="truncate">{m.fileName || m.linkPreview?.title || m.text}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">{m.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </section>
          )}

          {/* Group & Channel Dedicated Template Selector */}
          {isGroupOrChannel && section === 'template' && (
            <section
              data-testid="community-template-selector"
              aria-label="انتخاب قالب اختصاصی گروه یا کانال"
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      قالب اختصاصی {chat.kind === 'channel' ? 'کانال' : 'گروه'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      نوار عنوان، قاب‌بندی پست‌ها و هویت بصری اختصاصی این جامعه
                    </p>
                  </div>
                </div>
                <span className={`text-[11px] font-bold ${activeCommunityTemplate.accentTextClass}`}>
                  {activeCommunityTemplate.title}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {COMMUNITY_TEMPLATES.map((tpl) => {
                  const selected = activeCommunityTemplate.id === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      data-testid={`community-tpl-option-${tpl.id}`}
                      onClick={() => {
                        onUpdateDetails(chat.id, { communityTemplate: tpl.id });
                        setNotice(
                          `قالب ${chat.kind === 'channel' ? 'کانال' : 'گروه'} به «${tpl.title}» تغییر یافت.`
                        );
                      }}
                      aria-pressed={selected}
                      className={`p-3 rounded-xl border text-right space-y-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/35 ring-2 ring-indigo-500/25'
                          : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                      }`}
                    >
                      <div className={`h-7 rounded-lg bg-gradient-to-l ${tpl.swatchGradient} px-2.5 flex items-center justify-between text-white text-[11px] font-bold`}>
                        <span>{tpl.badgeText}</span>
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                          {tpl.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {tpl.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Per-Chat Custom Bubble Theme Picker (Strictly Group & Channel Only — Never in Direct PV) */}
          {isGroupOrChannel && section === 'template' && (
          <section
            aria-label="رنگ‌بندی اختصاصی و تم حباب‌های پیام"
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  رنگ‌بندی اختصاصی حباب‌های پیام
                </h4>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                تم فعلی: {activeBubbleTheme.label}
              </span>
            </div>

            {/* Live Mini Preview */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 space-y-2">
              <div className="flex justify-end">
                <div className={`max-w-[78%] rounded-2xl rounded-bl-sm px-3 py-2 text-xs ${activeBubbleTheme.otherBubbleClass}`}>
                  سلام! این رنگ حباب پیام دریافتی در این گفتگو است.
                </div>
              </div>
              <div className="flex justify-start">
                <div className={`max-w-[78%] rounded-2xl rounded-br-sm px-3 py-2 text-xs ${activeBubbleTheme.myBubbleClass}`}>
                  عالیه! این تم اختصاصی روی پیام‌های ارسالی اعمال شد ✨
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHAT_BUBBLE_THEMES.map((theme) => {
                const isSelected = activeBubbleTheme.id === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      onUpdateDetails(chat.id, { bubbleTheme: theme.id });
                      setNotice(`رنگ‌بندی حباب‌های این گفتگو به «${theme.label}» تغییر یافت.`);
                    }}
                    aria-label={`انتخاب تم ${theme.label}`}
                    aria-pressed={isSelected}
                    className={`min-h-[42px] px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${theme.swatchClass}`} />
                      <span className="leading-tight text-right">{theme.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-teal-600 dark:text-teal-400" />}
                  </button>
                );
              })}
            </div>
          </section>
          )}

          {/* Report Form (Dedicated Report Tab or Flag Toggle) */}
          {isGroupOrChannel && (section === 'report' || showReportBox) && (
            <form
              data-testid="community-report-form"
              onSubmit={handleSubmitReport}
              className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <h4 className="text-xs font-extrabold text-rose-700 dark:text-rose-300">
                  ایجاد گزارش تخلف {chat.kind === 'channel' ? 'کانال' : 'گروه'} به مدیر برنامه
                </h4>
              </div>
              <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80 leading-relaxed">
                گزارش شما در صف بررسی مدیریت (تنظیمات ← گزارش‌های تخلف) ثبت و پیگیری می‌شود.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {REPORT_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReportReason(r)}
                    className={`min-h-[38px] px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      reportReason === r
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="توضیحات تکمیلی درباره مورد مشکوک (اختیاری)..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              />
              <div className="flex justify-end gap-2">
                {section !== 'report' && (
                  <button
                    type="button"
                    onClick={() => setShowReportBox(false)}
                    className="min-h-[38px] px-3 rounded-xl text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    لغو
                  </button>
                )}
                <button
                  type="submit"
                  data-testid="community-report-submit-btn"
                  className="min-h-[38px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                >
                  ثبت و ارسال گزارش به مدیر
                </button>
              </div>
            </form>
          )}

          {/* Daily Views & Engagement Analytics (Group & Channel Only) */}
          {isGroupOrChannel && section === 'stats' && (
            <section
              data-testid="community-stats-section"
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    آمار و تحلیل {chat.kind === 'channel' ? 'کانال' : 'گروه'}
                  </h4>
                </div>
                <span className="text-xs font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                  مجموع هفته: {toPersianDigits(totalWeekViews.toLocaleString('en-US'))} بازدید
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    <span>نرخ تعامل</span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                    {toPersianDigits(engagementRate)}٪
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Activity className="w-3.5 h-3.5 text-sky-600" />
                    <span>میانگین روزانه</span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                    {toPersianDigits(avgDailyViews.toLocaleString('en-US'))}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>ساعت اوج</span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                    ۲۱:۰۰ تا ۲۳:۰۰
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Users className="w-3.5 h-3.5 text-indigo-600" />
                    <span>کل پیام‌ها</span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                    {toPersianDigits(totalMessages)}
                  </p>
                </div>
              </div>

              {dailyViews.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  هنوز پستی برای ثبت نمودار بازدید واقعی در این {chat.kind === 'channel' ? 'کانال' : 'گروه'} منتشر نشده است.
                </div>
              ) : (
                <>
                  <div
                    dir="ltr"
                    data-testid="recharts-daily-views-chart"
                    className="w-full h-56 pt-1 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 px-2 py-2"
                  >
                    <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={190}>
                      <AreaChart data={dailyViews} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id={`viewsGradient-${chat.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0d9488" stopOpacity={0.38} />
                            <stop offset="95%" stopColor="#0d9488" stopOpacity={0.03} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                        <XAxis
                          dataKey="day"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: '#64748b' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(val: number) => toPersianDigits(val)}
                        />
                        <Tooltip content={<CustomViewsTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="views"
                          stroke="#0d9488"
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill={`url(#viewsGradient-${chat.id})`}
                          activeDot={{ r: 5, fill: '#0d9488', stroke: '#ffffff', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-1">
                    {dailyViews.map((stat) => (
                      <div
                        key={stat.day}
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/50 dark:border-slate-700/50 text-center"
                      >
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{stat.day}</p>
                        <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                          {toPersianDigits(stat.views.toLocaleString('en-US'))}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {/* Direct Admin Suspicious-Content Reporting & Instant Block Tool */}
          {isGroupOrChannel && (section === 'report' || section === 'members') && (
            <section
              data-testid="admin-moderation-section"
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      پایش مستقیم مدیران و بلاک آنی محتوای مشکوک
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      شناسایی خودکار لینک‌های مشکوک، هرزنامه و تخلف با امکان مسدودسازی فوری عضو
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                  {toPersianDigits(suspiciousItems.length)} مورد مشکوک
                </span>
              </div>

              {suspiciousItems.length === 0 ? (
                <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>در پیام‌های اخیر این گفتگو مورد مشکوکی شناسایی نشد.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {suspiciousItems.map((item, idx) => (
                    <div
                      key={item.messageId}
                      data-testid={`suspicious-item-${idx}`}
                      className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {item.senderName}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span dir="ltr" className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            {item.senderUsername}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            {item.reason}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 dark:text-slate-300 line-clamp-2">
                          {item.text}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onReportChat(
                              chat,
                              'هرزنامه (اسپم)',
                              `گزارش مستقیم مدیر علیه ${item.senderName} (${item.senderUsername ?? `@${item.senderName}`}): ${item.reason}`
                            );
                            setNotice(`گزارش مستقیم مورد مشکوک (${item.senderName}) به پنل مالک ارسال شد.`);
                          }}
                          className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                        >
                          ثبت گزارش
                        </button>
                        <button
                          type="button"
                          data-testid={`instant-block-btn-${idx}`}
                          onClick={() => {
                            const safeUsername = item.senderUsername ?? `@${item.senderName}`;
                            if (onInstantBlockMember) {
                              onInstantBlockMember(chat.id, {
                                name: item.senderName,
                                username: safeUsername,
                                messageId: item.messageId,
                                reason: item.reason,
                              });
                            } else {
                              const matched = members.find(
                                (m) => m.username.toLowerCase() === safeUsername.toLowerCase()
                              );
                              if (matched) {
                                onManageMember(chat.id, 'remove', matched);
                              }
                            }
                            setNotice(`کاربر «${item.senderName}» به صورت آنی بلاک شد و پیام مشکوک حذف گردید.`);
                          }}
                          className="min-h-[40px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>بلاک آنی</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Members / Admins / Removed Tabs (Group & Channel Only) */}
          {isGroupOrChannel && section === 'members' && (
            <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="فهرست کاربران گروه یا کانال"
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'members'}
                  onClick={() => setActiveTab('members')}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                    activeTab === 'members'
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  اعضا ({toPersianDigits(members.length)})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'admins'}
                  onClick={() => setActiveTab('admins')}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                    activeTab === 'admins'
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  مدیران ({toPersianDigits(admins.length)})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'removed'}
                  onClick={() => setActiveTab('removed')}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                    activeTab === 'removed'
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  کاربران حذف‌شده ({toPersianDigits(removed.length)})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAddMemberPicker((v) => !v)}
                className="min-h-[38px] px-3 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                <span>افزودن عضو</span>
              </button>
            </div>

            {members.length > 0 && (
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="جستجو بین اعضای این گفتگو..."
                  className="w-full min-h-[38px] pr-9 pl-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            )}

            {showAddMemberPicker && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  انتخاب کاربر برای عضویت:
                </p>
                {addableUsers.length === 0 ? (
                  <p className="text-xs text-slate-500">همه کاربران دایرکتوری عضو این گفتگو هستند.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {addableUsers.map((du) => (
                      <button
                        key={du.id}
                        type="button"
                        onClick={() => handleAddDirectoryUser(du)}
                        className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 hover:border-teal-500 cursor-pointer text-right"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar initials={du.avatarInitials} bgClass={du.avatarBg} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {du.name}
                            </p>
                            <p dir="ltr" className="text-[11px] text-slate-500 truncate">
                              {du.username}
                            </p>
                          </div>
                        </div>
                        <UserPlus className="w-4 h-4 text-teal-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab Contents */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {activeTab === 'members' &&
                (filteredMembers.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">عضوی مطابق جستجو یافت نشد.</p>
                ) : (
                  filteredMembers.map((member) => (
                    <div key={member.id} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar initials={member.avatarInitials} bgClass={member.avatarBg} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {member.name}
                            </span>
                            {member.role !== 'member' && (
                              <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                                ({member.role === 'owner' ? 'مالک' : 'مدیر'})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            <span dir="ltr" className="inline-block">{member.username}</span>
                            {' · '}
                            <span dir="ltr" className="inline-block tabular-nums">{member.phone}</span>
                          </p>
                        </div>
                      </div>

                      {member.role !== 'owner' && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onManageMember(
                                chat.id,
                                member.role === 'admin' ? 'demote' : 'promote',
                                member
                              )
                            }
                            aria-label={
                              member.role === 'admin'
                                ? `لغو مدیریت ${member.name}`
                                : `ارتقا ${member.name} به مدیر`
                            }
                            className="min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50 hover:text-teal-700 cursor-pointer flex items-center gap-1"
                          >
                            <Shield className="w-3.5 h-3.5" />
                            <span>{member.role === 'admin' ? 'عزل مدیر' : 'انتصاب مدیر'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onManageMember(chat.id, 'remove', member)}
                            aria-label={`حذف ${member.name}`}
                            className="min-h-[36px] min-w-[36px] rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                ))}

              {activeTab === 'admins' &&
                (admins.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">مدیری ثبت نشده است.</p>
                ) : (
                  admins.map((admin) => {
                    const isExpanded = editingAdminMemberId === admin.id;
                    const perms = mergeAdminPermissions(admin.adminPermissions);
                    const permEntries: Array<{ key: keyof ChannelGroupAdminPermissions; label: string }> = [
                      { key: 'editInfo', label: 'تغییر اطلاعات کانال/گروه' },
                      { key: 'sendMessages', label: 'ارسال پیام' },
                      { key: 'editOthersMessages', label: 'ویرایش پیام‌های دیگران' },
                      { key: 'deleteOthersMessages', label: 'حذف پیام‌های دیگران' },
                      { key: 'inviteViaLink', label: 'دعوت از طریق لینک' },
                      { key: 'addUsers', label: 'افزودن کاربر' },
                      { key: 'viewMembers', label: 'مشاهده فهرست اعضا' },
                      { key: 'viewAdmins', label: 'مشاهده فهرست مدیران' },
                      { key: 'pinMessages', label: 'سنجاق کردن پیام‌ها' },
                      { key: 'addAdmins', label: 'افزودن مدیران جدید' },
                    ];
                    return (
                      <div key={admin.id} className="p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar initials={admin.avatarInitials} bgClass={admin.avatarBg} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {admin.name}
                                </span>
                                <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {admin.role === 'owner' ? 'مالک و مدیر ارشد' : 'مدیر'}
                                {' · '}
                                <span dir="ltr" className="inline-block">{admin.username}</span>
                              </p>
                            </div>
                          </div>

                          {admin.role === 'admin' && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                data-testid={`admin-permissions-btn-${admin.id}`}
                                onClick={() =>
                                  setEditingAdminMemberId(isExpanded ? null : admin.id)
                                }
                                className="min-h-[34px] px-2.5 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>سطح دسترسی</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onManageMember(chat.id, 'demote', admin)}
                                className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                برکناری مدیر
                              </button>
                            </div>
                          )}
                        </div>

                        {admin.role === 'admin' && isExpanded && (
                          <div
                            data-testid={`admin-permissions-panel-${admin.id}`}
                            className="p-3 rounded-2xl bg-[#17212b] text-white border border-white/10 space-y-2"
                          >
                            <p className="text-[11px] font-black text-sky-300">
                              چه کارهایی این مدیر می‌تواند انجام دهد؟
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {permEntries.map((item) => {
                                const enabled = Boolean(perms[item.key]);
                                return (
                                  <button
                                    key={item.key}
                                    type="button"
                                    role="switch"
                                    aria-checked={enabled}
                                    data-testid={`perm-switch-${admin.id}-${item.key}`}
                                    onClick={() => {
                                      const nextPerms: ChannelGroupAdminPermissions = {
                                        ...perms,
                                        [item.key]: !enabled,
                                      };
                                      onUpdateMemberPermissions?.(chat.id, admin.id, nextPerms);
                                      setNotice(`دسترسی «${item.label}» برای ${admin.name} به‌روزرسانی شد.`);
                                    }}
                                    className="px-2.5 py-2 rounded-xl bg-[#0e1621] border border-white/10 flex items-center justify-between gap-2 text-[11px] font-semibold cursor-pointer"
                                  >
                                    <span className="truncate">{item.label}</span>
                                    <span
                                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${
                                        enabled ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-400'
                                      }`}
                                    >
                                      {enabled ? 'مجاز' : 'محدود'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                ))}

              {activeTab === 'removed' &&
                (removed.length === 0 ? (
                  <div className="p-6 text-center space-y-1">
                    <Users className="w-6 h-6 text-slate-400 mx-auto" />
                    <p className="text-xs text-slate-500">هیچ کاربر حذف‌شده‌ای وجود ندارد.</p>
                  </div>
                ) : (
                  removed.map((rem) => (
                    <div key={rem.id} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar initials={rem.avatarInitials} bgClass={rem.avatarBg} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {rem.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            <span dir="ltr" className="inline-block">{rem.username}</span>
                            {' · '}
                            <span dir="ltr" className="inline-block tabular-nums">{rem.phone}</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onManageMember(chat.id, 'restore', rem)}
                        className="min-h-[36px] px-3 rounded-lg bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-semibold flex items-center gap-1 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>بازگرداندن</span>
                      </button>
                    </div>
                  ))
                ))}
              </div>
            </section>
          )}

          {isGroupOrChannel && onLeaveGroupOrChannel && (
            <div className="pt-2">
              {showLeaveConfirm ? (
                <div
                  role="alertdialog"
                  aria-modal="true"
                  data-testid="leave-community-confirm-dialog"
                  className="p-4 rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 space-y-3"
                >
                  <p className="text-xs sm:text-sm font-extrabold text-rose-800 dark:text-rose-200">
                    آیا از خروج از این {chat.kind === 'channel' ? 'کانال' : 'گروه'} مطمئن هستید؟
                  </p>
                  <p className="text-[11px] text-rose-700/85 dark:text-rose-300/85 leading-relaxed">
                    پس از خروج، این {chat.kind === 'channel' ? 'کانال' : 'گروه'} از فهرست گفتگوهای شما خارج می‌شود.
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      data-testid="cancel-leave-community-btn"
                      onClick={() => setShowLeaveConfirm(false)}
                      className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      data-testid="confirm-leave-community-btn"
                      onClick={() => {
                        onLeaveGroupOrChannel(chat.id);
                        setShowLeaveConfirm(false);
                        onClose();
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      بله، خروج
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="leave-community-btn"
                  onClick={() => setShowLeaveConfirm(true)}
                  className="w-full min-h-[44px] px-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>ترک {chat.kind === 'channel' ? 'کانال' : 'گروه'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {renderGalleryLightbox()}
    </div>
  );
};
