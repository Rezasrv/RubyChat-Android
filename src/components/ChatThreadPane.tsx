import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  BellOff,
  Bookmark,
  Check,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Flag,
  FolderOpen,
  Forward,
  Image as ImageIcon,
  Images,
  Info,
  KeyRound,
  Layers,
  LayoutGrid,
  Link2,
  MessageSquare,
  Mic,
  MoreVertical,
  Music,
  Palette,
  Paperclip,
  Pause,
  Pencil,
  Phone,
  Pin,
  Play,
  Repeat,
  Reply,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Upload,
  UserX,
  Users,
  Video,
  X,
} from 'lucide-react';
import type {
  Chat,
  ChatBubbleThemeId,
  ChatThreadTemplateId,
  ChatWallpaper,
  DeviceGalleryItem,
  GifItem,
  LinkPreviewData,
  Message,
  OwnerInspectChatThread,
  PollData,
  PremiumBadgeIcon,
  ReplyPreview,
  ReportReason,
  SavedMediaStore,
  ScheduleRecurrence,
  StickerAnimation,
  StickerCategory,
  StickerEffectId,
  StickerItem,
} from '../types/rubika';
import { CURATED_GIFS } from '../data/seedData';
import {
  isPremiumEmojiChar,
  MOBILE_KEYBOARD_EMOJI_GROUPS,
  searchEmojis,
  stripBlockedPremiumEmojisForFreeUser,
  type EmojiGroupId,
} from '../data/emojiCatalog';
import {
  QUICK_REACTION_EMOJIS,
  toPersianDigits,
} from '../utils/chatLogic';
import {
  CHAT_BUBBLE_THEMES,
  CHAT_THREAD_TEMPLATES,
  getChatBubbleTheme,
  getChatThreadTemplate,
  getCommunityTemplate,
} from '../utils/chatThemeLogic';
import {
  STICKER_EFFECT_OPTIONS,
  STICKER_MOTION_OPTIONS,
} from '../utils/stickerAnimatorLogic';
import {
  findMatchingMessageIds,
  formatRecurrenceLabel,
  formatScheduledDateTimeLabel,
  getDefaultScheduleInputs,
  parseLocalDateTimeInputs,
  splitHighlightParts,
} from '../utils/messageEnhancementsLogic';
import {
  buildReplyPreviewFromMessage,
  computeSwipeOffset,
  shouldTriggerSwipeReply,
  SWIPE_REPLY_THRESHOLD_PX,
} from '../utils/swipeReplyLogic';
import { countChatMedia } from '../utils/mediaGalleryLogic';
import { parseChatWallpaper } from '../utils/wallpaperLogic';
import {
  extractFirstUrl,
  fetchRichLinkPreview,
  resolveLinkPreview,
  splitTextWithLinks,
} from '../utils/linkPreviewLogic';
import { scanUrlForPhishing } from '../utils/securityLogic';
import {
  createSyntheticVoiceWavDataUrl,
  encodePcmSamplesToWavDataUrl,
  selectBestAudioRecorderOptions,
  STUDIO_VOICE_CONSTRAINTS,
} from '../utils/voiceAudioHelper';
import {
  compressImageFileToWebP,
  extractVideoMetadataAndPoster,
  uploadMediaDataUrlToServer,
  uploadMediaFileToServer,
} from '../utils/mediaUpload';
import { convertVideoFileToGif } from '../utils/gifConverterLogic';
import { playVoiceRecordTone } from '../utils/soundEffects';
import {
  isGifSaved,
  isStickerSaved,
  loadSavedMediaForAccount,
  saveSavedMediaForAccount,
  toggleSavedGif,
  toggleSavedSticker,
} from '../utils/savedMediaLogic';
import { Avatar } from './Avatar';
import { ANIMATED_STICKERS, AnimatedSticker, STICKER_CATEGORIES } from './AnimatedSticker';
import { ImageEditorModal } from './ImageEditorModal';
import { MediaGalleryModal } from './MediaGalleryModal';
import { PollCreatorModal, PollMessageCard } from './PollComponents';
import { PremiumBadge } from './PremiumBadge';
import { PremiumEmojiSvg, RichEmojiText } from './PremiumEmojiRenderer';

export type GroupChannelInfoSection = 'overview' | 'template' | 'stats' | 'members' | 'report';

interface ChatThreadPaneProps {
  chat: Chat | null;
  currentUserId?: string;
  currentUserUsername?: string;
  isTyping: boolean;
  isBanned?: boolean;
  isPremium?: boolean;
  myBadgeIcon?: PremiumBadgeIcon;
  autoTranslateEnabled?: boolean;
  chatWallpaper?: ChatWallpaper;
  chatThreadTemplate?: ChatThreadTemplateId;
  liveShimmer8kEnabled?: boolean;
  antiPhishingEnabled?: boolean;
  draftText?: string;
  deviceGalleryItems?: DeviceGalleryItem[];
  ownerInspectMode?: boolean;
  ownerInspectTarget?: { name: string; username: string; phone?: string } | null;
  ownerInspectThreads?: OwnerInspectChatThread[];
  selectedInspectThreadId?: string | null;
  onSelectInspectThread?: (threadId: string) => void;
  onTerminateInspectedUser?: (target: { username: string; phone?: string; name?: string }) => void;
  onExitOwnerInspect?: () => void;
  onOwnerTerminateChatUser?: (chat: Chat) => void;
  onAddDeviceGalleryItems?: (items: DeviceGalleryItem[]) => void;
  onDraftChange?: (chatId: string, text: string) => void;
  onChangeThreadTemplate?: (tpl: ChatThreadTemplateId) => void;
  onChangeBubbleTheme?: (chatId: string, themeId: ChatBubbleThemeId) => void;
  onOpenPremium?: (featureName?: string) => void;
  onBackMobile: () => void;
  onSendMessage: (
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
  ) => void;
  onAddChannelComment?: (
    chatId: string,
    messageId: string,
    text: string,
    replyMeta?: { parentCommentId?: string; replyToAuthorName?: string }
  ) => void;
  onVotePoll?: (chatId: string, messageId: string, optionId: string) => void;
  onTogglePollClose?: (chatId: string, messageId: string) => void;
  onSendScheduledNow?: (chatId: string, messageId: string) => void;
  onEditMessage: (chatId: string, messageId: string, newText: string) => void;
  onToggleReaction: (chatId: string, messageId: string, emoji: string) => void;
  onDeleteMessage: (chatId: string, messageId: string, mode: 'me' | 'everyone') => void;
  onBatchDeleteMessages?: (chatId: string, messageIds: string[], mode: 'me' | 'everyone') => void;
  onPinMessage: (chatId: string, messageId: string | undefined) => void;
  onForwardMessage: (message: Message) => void;
  onBatchForwardMessages?: (messages: Message[]) => void;
  onReportMessage: (chat: Chat, message: Message, reason: ReportReason, details?: string) => void;
  onReportChat?: (chat: Chat, reason: ReportReason, details?: string) => void;
  onOpenGroupChannelInfo: (chat: Chat, section?: GroupChannelInfoSection) => void;
  onTogglePinChat: (chatId: string) => void;
  onToggleMuteChat: (chatId: string) => void;
  onToggleArchiveChat?: (chatId: string) => void;
  onLeaveGroupOrChannel?: (chatId: string) => void;
  onStartCall: (chat: Chat, callType: 'voice' | 'video') => void;
}

const REPORT_REASONS: ReportReason[] = ['محتوای مستهجن', 'هرزنامه (اسپم)', 'سایر موارد'];

const DEFAULT_DEVICE_GALLERY: DeviceGalleryItem[] = [];

export const ChatThreadPane: React.FC<ChatThreadPaneProps> = ({
  chat,
  currentUserId,
  currentUserUsername,
  isTyping,
  isBanned = false,
  isPremium = false,
  myBadgeIcon = 'blue_tick',
  chatWallpaper = 'clean',
  chatThreadTemplate = 'aurora_glass',
  liveShimmer8kEnabled = true,
  antiPhishingEnabled = true,
  draftText = '',
  deviceGalleryItems,
  ownerInspectMode = false,
  ownerInspectTarget = null,
  ownerInspectThreads = [],
  selectedInspectThreadId = null,
  onSelectInspectThread,
  onTerminateInspectedUser,
  onExitOwnerInspect,
  onOwnerTerminateChatUser,
  onAddDeviceGalleryItems,
  onDraftChange,
  onChangeThreadTemplate,
  onChangeBubbleTheme,
  onBackMobile,
  onSendMessage,
  onAddChannelComment,
  onVotePoll,
  onTogglePollClose,
  onSendScheduledNow,
  onEditMessage,
  onToggleReaction,
  onDeleteMessage,
  onBatchDeleteMessages,
  onPinMessage,
  onForwardMessage,
  onBatchForwardMessages,
  onReportMessage,
  onReportChat,
  onOpenGroupChannelInfo,
  onTogglePinChat,
  onToggleMuteChat,
  onToggleArchiveChat,
  onStartCall,
}) => {
  const [text, setText] = useState(draftText);
  const [dismissedPreviewUrl, setDismissedPreviewUrl] = useState<string | null>(null);
  const [richComposerPreview, setRichComposerPreview] = useState<LinkPreviewData | null>(null);
  const [editingMsg, setEditingMsg] = useState<Message | null>(null);
  const [editText, setEditText] = useState('');
  const [replyTo, setReplyTo] = useState<ReplyPreview | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [pickerTab, setPickerTab] = useState<'emojis' | 'gifs' | 'stickers'>('emojis');
  const [emojiGroup, setEmojiGroup] = useState<EmojiGroupId>('smileys');
  const [emojiSearch, setEmojiSearch] = useState('');
  const [showAllOptionsSheet, setShowAllOptionsSheet] = useState(false);
  const [stickerCategory, setStickerCategory] = useState<StickerCategory | 'saved'>('all');
  const accountStoreKey = currentUserId ?? 'acc-owner';
  const [savedMedia, setSavedMedia] = useState<SavedMediaStore>(() =>
    loadSavedMediaForAccount(accountStoreKey)
  );
  const [animatorStickerId, setAnimatorStickerId] = useState<string>('stk-salam');
  const [animatorAnimation, setAnimatorAnimation] = useState<StickerAnimation>('pulse');
  const [animatorEffect, setAnimatorEffect] = useState<StickerEffectId>('fire');
  const [gifConverting, setGifConverting] = useState(false);
  const [gifConvertError, setGifConvertError] = useState<string | null>(null);
  const [showGalleryAttachModal, setShowGalleryAttachModal] = useState(false);
  const [galleryAttachFilter, setGalleryAttachFilter] = useState<'all' | 'image' | 'video'>('all');
  const [brokenAttachGalleryIds, setBrokenAttachGalleryIds] = useState<Record<string, boolean>>({});
  const [offlineComposerNotice, setOfflineComposerNotice] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedImageFilterLabel, setSelectedImageFilterLabel] = useState<string | undefined>(undefined);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<{
    url?: string;
    posterUrl?: string;
    durationSec?: number;
    label: string;
    uploading?: boolean;
  } | null>(null);
  const pendingVideoUploadRef = useRef<{
    blobUrl: string;
    promise: Promise<string | null>;
  } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [voicePlaybackRate, setVoicePlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [brokenVideos, setBrokenVideos] = useState<Record<string, boolean>>({});
  const [activeMessageMenu, setActiveMessageMenu] = useState<string | null>(null);
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(() => new Set());
  const [batchDeleteModalOpen, setBatchDeleteModalOpen] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [gallerySaveToast, setGallerySaveToast] = useState<string | null>(null);

  // Channel Post Comments Drawer
  const [activeChannelCommentMsgId, setActiveChannelCommentMsgId] = useState<string | null>(null);
  const [channelCommentText, setChannelCommentText] = useState('');
  const [channelCommentReplyTo, setChannelCommentReplyTo] = useState<{
    parentCommentId: string;
    authorName: string;
  } | null>(null);

  const [deleteTargetMsg, setDeleteTargetMsg] = useState<Message | null>(null);
  const [reportTargetMsg, setReportTargetMsg] = useState<Message | null>(null);
  const [showChatReportModal, setShowChatReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('محتوای مستهجن');
  const [reportDetails, setReportDetails] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);
  const [slowModeCooldownLeft, setSlowModeCooldownLeft] = useState(0);
  const lastSentAtRef = useRef<Record<string, number>>({});

  // Media gallery & jump-to-message state
  const [showMediaGallery, setShowMediaGallery] = useState(false);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  // In-chat search state
  const [showChatSearch, setShowChatSearch] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  // Schedule message modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleText, setScheduleText] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduleRecurrence, setScheduleRecurrence] = useState<ScheduleRecurrence>('none');
  const [scheduleError, setScheduleError] = useState('');

  // Swipe to reply gesture state
  const [swipingMsg, setSwipingMsg] = useState<{
    messageId: string;
    offsetX: number;
    ready: boolean;
  } | null>(null);
  const swipeTrackerRef = useRef<{
    messageId: string;
    pointerId: number;
    startX: number;
    startY: number;
    dx: number;
    dy: number;
  } | null>(null);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const docFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoToGifInputRef = useRef<HTMLInputElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const headerMenuRef = useRef<HTMLDivElement | null>(null);
  const lastPointerDragDxRef = useRef(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const pcmProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const pcmFramesRef = useRef<Float32Array[]>([]);
  const pcmSampleRateRef = useRef<number>(48000);
  const voiceAudioElRef = useRef<HTMLAudioElement | null>(null);

  const galleryPool = useMemo(
    () => (deviceGalleryItems && deviceGalleryItems.length > 0 ? deviceGalleryItems : DEFAULT_DEVICE_GALLERY),
    [deviceGalleryItems]
  );

  const filteredGalleryPool = useMemo(() => {
    if (galleryAttachFilter === 'all') return galleryPool;
    return galleryPool.filter((g) => g.mediaType === galleryAttachFilter);
  }, [galleryPool, galleryAttachFilter]);

  const composerDetectedUrl = useMemo(
    () => (editingMsg ? null : extractFirstUrl(text)),
    [editingMsg, text]
  );

  useEffect(() => {
    if (!composerDetectedUrl || composerDetectedUrl === dismissedPreviewUrl) {
      setRichComposerPreview(null);
      return;
    }
    let cancelled = false;
    setRichComposerPreview(resolveLinkPreview(composerDetectedUrl));
    const timer = window.setTimeout(() => {
      void fetchRichLinkPreview(composerDetectedUrl).then((rich) => {
        if (!cancelled && rich) {
          setRichComposerPreview(rich);
        }
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [composerDetectedUrl, dismissedPreviewUrl]);

  const composerLinkPreview = useMemo(
    () =>
      composerDetectedUrl && composerDetectedUrl !== dismissedPreviewUrl
        ? richComposerPreview ?? resolveLinkPreview(composerDetectedUrl)
        : null,
    [composerDetectedUrl, dismissedPreviewUrl, richComposerPreview]
  );

  useEffect(() => {
    if (!showHeaderMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target as Node)) {
        setShowHeaderMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showHeaderMenu]);

  const matchedMessageIds = useMemo(
    () => (showChatSearch && chat ? findMatchingMessageIds(chat.messages, chatSearchQuery) : []),
    [showChatSearch, chat, chatSearchQuery]
  );

  const safeMatchIdx =
    matchedMessageIds.length > 0 ? Math.min(activeMatchIdx, matchedMessageIds.length - 1) : 0;
  const activeMatchMessageId =
    matchedMessageIds.length > 0 ? matchedMessageIds[safeMatchIdx] : null;

  useEffect(() => {
    setActiveMatchIdx(matchedMessageIds.length > 0 ? matchedMessageIds.length - 1 : 0);
  }, [chatSearchQuery, matchedMessageIds.length]);

  useEffect(() => {
    if (!showChatSearch || !activeMatchMessageId) return;
    const targetEl = messageRefs.current[activeMatchMessageId];
    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
      targetEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [showChatSearch, activeMatchMessageId]);

  useEffect(() => {
    if (showChatSearch) return;
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [chat?.id, chat?.messages.length, isTyping, showChatSearch]);

  useEffect(() => {
    setText(draftText);
  }, [chat?.id, draftText]);

  useEffect(() => {
    setEditingMsg(null);
    setEditText('');
    setReplyTo(null);
    setShowEmojiPicker(false);
    setShowAllOptionsSheet(false);
    setShowGalleryAttachModal(false);
    setShowHeaderMenu(false);
    setSelectedImage(null);
    setSelectedImageFilterLabel(undefined);
    setShowImageEditor(false);
    setShowPollCreator(false);
    setSelectedVideo(null);
    setActiveMessageMenu(null);
    setSelectedMessageIds(new Set());
    setBatchDeleteModalOpen(false);
    setActiveChannelCommentMsgId(null);
    setChannelCommentText('');
    setChannelCommentReplyTo(null);
    setDeleteTargetMsg(null);
    setReportTargetMsg(null);
    setShowChatReportModal(false);
    setSlowModeCooldownLeft(0);
    setReportFeedback(null);
    setShowMediaGallery(false);
    setHighlightedMessageId(null);
    setPlayingVideoId(null);
    setShowChatSearch(false);
    setChatSearchQuery('');
    setActiveMatchIdx(0);
    setShowScheduleModal(false);
    setScheduleError('');
    setOfflineComposerNotice(null);
    setSwipingMsg(null);
    swipeTrackerRef.current = null;
    setDismissedPreviewUrl(null);
  }, [chat?.id]);

  useEffect(() => {
    if (slowModeCooldownLeft <= 0) return;
    const id = window.setInterval(() => {
      setSlowModeCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [slowModeCooldownLeft]);

  useEffect(() => {
    setSavedMedia(loadSavedMediaForAccount(accountStoreKey));
  }, [accountStoreKey]);

  const savedGifsList = useMemo(() => {
    const merged: GifItem[] = [...CURATED_GIFS];
    for (const cg of savedMedia.customGifs) {
      if (!merged.some((g) => g.id === cg.id)) {
        merged.push(cg);
      }
    }
    return merged.filter((g) => isGifSaved(savedMedia, g));
  }, [savedMedia]);

  const filteredStickers = useMemo(() => {
    if (stickerCategory === 'saved') {
      return ANIMATED_STICKERS.filter((s) => savedMedia.stickerIds.includes(s.id));
    }
    if (stickerCategory === 'all') return ANIMATED_STICKERS;
    return ANIMATED_STICKERS.filter((s) => s.category === stickerCategory);
  }, [stickerCategory, savedMedia.stickerIds]);

  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const tracker = swipeTrackerRef.current;
      if (!tracker || tracker.pointerId !== e.pointerId || !chat) return;
      const dx = e.clientX - tracker.startX;
      const dy = e.clientY - tracker.startY;
      tracker.dx = dx;
      tracker.dy = dy;

      const offsetX = computeSwipeOffset(dx, dy);
      if (offsetX !== 0) {
        setSwipingMsg({
          messageId: tracker.messageId,
          offsetX,
          ready: Math.abs(dx) >= SWIPE_REPLY_THRESHOLD_PX,
        });
      }
    };

    const handleWindowPointerEnd = (e: PointerEvent) => {
      const tracker = swipeTrackerRef.current;
      if (!tracker || tracker.pointerId !== e.pointerId || !chat) return;
      const dx = e.clientX - tracker.startX;
      const dy = e.clientY - tracker.startY;
      lastPointerDragDxRef.current = Math.abs(dx);
      const msg = chat.messages.find((m) => m.id === tracker.messageId);
      swipeTrackerRef.current = null;
      setSwipingMsg(null);

      if (msg && shouldTriggerSwipeReply(dx, dy)) {
        setReplyTo(buildReplyPreviewFromMessage(msg));
        setEditingMsg(null);
        setEditText('');
        setActiveMessageMenu(null);
        window.setTimeout(() => composerInputRef.current?.focus(), 20);
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerEnd);
    window.addEventListener('pointercancel', handleWindowPointerEnd);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerEnd);
      window.removeEventListener('pointercancel', handleWindowPointerEnd);
    };
  }, [chat]);

  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordingSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (voiceAudioElRef.current) {
        try {
          voiceAudioElRef.current.pause();
        } catch {
          // ignore
        }
        voiceAudioElRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    };
  }, [chat?.id]);

  const handleTogglePlayVoice = (msg: Message) => {
    if (voiceAudioElRef.current) {
      try {
        voiceAudioElRef.current.pause();
      } catch {
        // ignore
      }
      voiceAudioElRef.current = null;
    }
    if (playingVoiceId === msg.id) {
      setPlayingVoiceId(null);
      return;
    }
    const src = msg.audioUrl || createSyntheticVoiceWavDataUrl(msg.voiceDurationSec ?? 3);
    setPlayingVoiceId(msg.id);
    try {
      const audio = new Audio(src);
      audio.playbackRate = voicePlaybackRate;
      voiceAudioElRef.current = audio;
      audio.onended = () => {
        setPlayingVoiceId((curr) => (curr === msg.id ? null : curr));
        if (voiceAudioElRef.current === audio) voiceAudioElRef.current = null;
      };
      audio.onerror = () => {
        setPlayingVoiceId((curr) => (curr === msg.id ? null : curr));
        if (voiceAudioElRef.current === audio) voiceAudioElRef.current = null;
      };
      void audio.play().catch(() => {
        window.setTimeout(() => {
          setPlayingVoiceId((curr) => (curr === msg.id ? null : curr));
        }, Math.min(4000, Math.max(1500, (msg.voiceDurationSec ?? 3) * 1000)));
      });
    } catch {
      window.setTimeout(() => {
        setPlayingVoiceId((curr) => (curr === msg.id ? null : curr));
      }, 2500);
    }
  };

  const handleCycleVoicePlaybackRate = () => {
    const nextRate: 1 | 1.5 | 2 = voicePlaybackRate === 1 ? 1.5 : voicePlaybackRate === 1.5 ? 2 : 1;
    setVoicePlaybackRate(nextRate);
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.playbackRate = nextRate;
    }
  };

  if (!chat) {
    return (
      <section className="hidden lg:flex flex-1 flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-4">
          <Send className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          یک گفتگو را برای شروع انتخاب کنید
        </h3>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          از ستون سمت راست می‌توانید پیام‌های شخصی، گروه‌ها و کانال‌های خود را مدیریت کنید.
        </p>
      </section>
    );
  }

  const pinnedMsg = chat.pinnedMessageId
    ? chat.messages.find((m) => m.id === chat.pinnedMessageId)
    : undefined;

  const isGroupOrChannel = chat.kind === 'group' || chat.kind === 'channel';
  const isChannelPublisher =
    chat.kind === 'channel' &&
    Boolean(
      chat.members?.some(
        (m) =>
          (m.id === currentUserId ||
            (currentUserUsername && m.username.toLowerCase() === currentUserUsername.toLowerCase())) &&
          (m.role === 'owner' || m.role === 'admin')
      )
    );
  const canComposeInChat = chat.kind !== 'channel' || isChannelPublisher;
  const bubbleTheme = getChatBubbleTheme(chat.bubbleTheme);
  const threadTemplate = getChatThreadTemplate(chatThreadTemplate);
  const communityTemplate = getCommunityTemplate(chat.communityTemplate);
  const isDefaultMidnightHeader =
    threadTemplate.id === 'aurora_glass' || threadTemplate.id === 'classic_clean';
  const isDarkThreadHeader =
    threadTemplate.id === 'persian_mosaic' ||
    threadTemplate.id === 'velvet_night' ||
    isDefaultMidnightHeader;
  const scheduledMessagesCount = chat.messages.filter((m) => m.status === 'scheduled').length;

  const ensureNetworkOnlineForSend = (): boolean => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setOfflineComposerNotice(
        'اتصال اینترنت برقرار نیست؛ ارسال پیام و رسانه در حالت آفلاین امکان‌پذیر نیست.'
      );
      return false;
    }
    if (offlineComposerNotice) setOfflineComposerNotice(null);
    return true;
  };
  const activeInspectThread =
    ownerInspectMode && ownerInspectThreads && ownerInspectThreads.length > 0
      ? ownerInspectThreads.find((t) => t.id === selectedInspectThreadId) ?? ownerInspectThreads[0]
      : null;

  const updateComposerText = (next: string) => {
    setText(next);
    onDraftChange?.(chat.id, next);
  };

  const handleOpenScheduleModal = () => {
    if (isBanned) return;
    const defaults = getDefaultScheduleInputs(30);
    setScheduleText(text);
    setScheduleDate(defaults.date);
    setScheduleTime(defaults.time);
    setScheduleRecurrence('none');
    setScheduleError('');
    setShowScheduleModal(true);
  };

  const applySchedulePreset = (minutesOffset: number, fixedTomorrowNine = false) => {
    if (fixedTomorrowNine) {
      const tomorrow = new Date(Date.now() + 86_400_000);
      tomorrow.setHours(9, 0, 0, 0);
      const y = tomorrow.getFullYear();
      const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
      const d = String(tomorrow.getDate()).padStart(2, '0');
      setScheduleDate(`${y}-${m}-${d}`);
      setScheduleTime('09:00');
    } else {
      const preset = getDefaultScheduleInputs(minutesOffset);
      setScheduleDate(preset.date);
      setScheduleTime(preset.time);
    }
    if (scheduleError) setScheduleError('');
  };

  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBanned || !ensureNetworkOnlineForSend()) return;
    const cleanText = scheduleText.trim();
    if (!cleanText) {
      setScheduleError('لطفاً متن پیام زمان‌بندی شده را بنویسید.');
      return;
    }
    const parsed = parseLocalDateTimeInputs(scheduleDate, scheduleTime);
    if (!parsed.ok || !parsed.scheduledAt) {
      setScheduleError(parsed.error ?? 'زمان انتخاب‌شده نامعتبر است.');
      return;
    }
    onSendMessage(chat.id, {
      kind: 'text',
      text: cleanText,
      replyTo: replyTo ?? undefined,
      scheduledAt: parsed.scheduledAt,
      scheduledLabel: formatScheduledDateTimeLabel(parsed.scheduledAt),
      scheduleRecurrence,
    });
    updateComposerText('');
    setReplyTo(null);
    setShowEmojiPicker(false);
    setShowScheduleModal(false);
    setScheduleError('');
  };

  const checkSlowModeBlocked = (): boolean => {
    if (chat.kind !== 'group' || !chat.slowModeSec || chat.slowModeSec <= 0) return false;
    const lastSent = lastSentAtRef.current[chat.id] ?? 0;
    const elapsedSec = Math.floor((Date.now() - lastSent) / 1000);
    if (lastSent > 0 && elapsedSec < chat.slowModeSec) {
      setSlowModeCooldownLeft(chat.slowModeSec - elapsedSec);
      return true;
    }
    lastSentAtRef.current[chat.id] = Date.now();
    setSlowModeCooldownLeft(chat.slowModeSec);
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBanned || !ensureNetworkOnlineForSend()) return;
    if (editingMsg) {
      const sanitizedEdit = !isPremium
        ? stripBlockedPremiumEmojisForFreeUser(editText)
        : { cleanedText: editText, strippedCount: 0 };
      const cleanEdit = sanitizedEdit.cleanedText.trim();
      if (!cleanEdit) {
        if (sanitizedEdit.strippedCount > 0) {
          setGallerySaveToast('شکلک‌های پرمیوم فقط برای اعضای پرمیوم فعال است (بزودی...).');
          window.setTimeout(() => setGallerySaveToast(null), 3000);
        }
        return;
      }
      onEditMessage(chat.id, editingMsg.id, cleanEdit);
      setEditingMsg(null);
      setEditText('');
      return;
    }
    if (selectedVideo) {
      if (checkSlowModeBlocked()) return;
      const vidCaption = !isPremium
        ? stripBlockedPremiumEmojisForFreeUser(text).cleanedText.trim()
        : text.trim();
      const draftVideo = selectedVideo;
      let resolvedVideoUrl = draftVideo.url;
      if (
        resolvedVideoUrl &&
        resolvedVideoUrl.startsWith('blob:') &&
        pendingVideoUploadRef.current?.blobUrl === resolvedVideoUrl
      ) {
        const uploadedUrl = await Promise.race([
          pendingVideoUploadRef.current.promise,
          new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 12000)),
        ]);
        if (uploadedUrl) {
          resolvedVideoUrl = uploadedUrl;
        }
      }
      onSendMessage(chat.id, {
        kind: 'video',
        text: vidCaption || draftVideo.label,
        videoUrl: resolvedVideoUrl,
        videoPosterUrl: draftVideo.posterUrl,
        videoDurationSec: draftVideo.durationSec ?? 15,
        replyTo: replyTo ?? undefined,
      });
      setSelectedVideo(null);
      pendingVideoUploadRef.current = null;
      updateComposerText('');
      setReplyTo(null);
      return;
    }
    if (selectedImage) {
      if (checkSlowModeBlocked()) return;
      const imgCaption = !isPremium
        ? stripBlockedPremiumEmojisForFreeUser(text).cleanedText.trim()
        : text.trim();
      onSendMessage(chat.id, {
        kind: 'image',
        text: imgCaption,
        imageUrl: selectedImage,
        imageFilterLabel: selectedImageFilterLabel,
        replyTo: replyTo ?? undefined,
      });
      setSelectedImage(null);
      setSelectedImageFilterLabel(undefined);
      updateComposerText('');
      setReplyTo(null);
      return;
    }
    const sanitized = !isPremium
      ? stripBlockedPremiumEmojisForFreeUser(text)
      : { cleanedText: text, strippedCount: 0 };
    const clean = sanitized.cleanedText.trim();
    if (!clean) {
      if (sanitized.strippedCount > 0) {
        setGallerySaveToast('شکلک‌های پرمیوم فقط برای اعضای پرمیوم فعال است (بزودی...).');
        window.setTimeout(() => setGallerySaveToast(null), 3000);
      }
      return;
    }
    if (checkSlowModeBlocked()) return;
    const autoPreview =
      composerLinkPreview ?? resolveLinkPreview(extractFirstUrl(clean) ?? '') ?? undefined;
    onSendMessage(chat.id, {
      kind: 'text',
      text: clean,
      linkPreview: autoPreview,
      replyTo: replyTo ?? undefined,
    });
    updateComposerText('');
    setDismissedPreviewUrl(null);
    setReplyTo(null);
    setShowEmojiPicker(false);
  };

  const handleSendGif = (gif: GifItem) => {
    if (isBanned || !ensureNetworkOnlineForSend()) return;
    onSendMessage(chat.id, {
      kind: 'gif',
      text: gif.title,
      gifTitle: gif.title,
      gifSubtitle: gif.subtitle,
      gifEmoji: gif.emoji,
      gifGradient: gif.gradient,
      gifImageUrl: gif.gifImageUrl,
      replyTo: replyTo ?? undefined,
    });
    setShowEmojiPicker(false);
    setReplyTo(null);
  };

  const handleVideoToGifChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setGifConvertError(null);
    setGifConverting(true);
    try {
      const converted = await convertVideoFileToGif(file, {
        maxWidth: 200,
        maxFrames: 12,
        maxDurationSec: 4.0,
      });
      const uploadedUrl = await uploadMediaDataUrlToServer(converted.dataUrl).catch(
        () => converted.dataUrl
      );
      const baseTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 22) || 'ویدیو گیف';
      const newGif: GifItem = {
        id: `gif-vid-${Date.now()}`,
        title: baseTitle,
        subtitle: `گیف متحرک (${toPersianDigits(converted.frameCount)} فریم)`,
        emoji: '🎬',
        gradient: 'from-cyan-500 via-teal-600 to-indigo-600',
        gifImageUrl: uploadedUrl,
      };
      setSavedMedia((prev) => {
        const next = toggleSavedGif(prev, newGif);
        saveSavedMediaForAccount(accountStoreKey, next);
        return next;
      });
      setGallerySaveToast(`گیف «${baseTitle}» ساخته و در گیف‌های ذخیره‌شده قرار گرفت.`);
      window.setTimeout(() => setGallerySaveToast(null), 3200);
    } catch (err) {
      setGifConvertError(
        err instanceof Error ? err.message : 'تبدیل ویدیو به گیف ناموفق بود.'
      );
    } finally {
      setGifConverting(false);
    }
  };

  const handleSendSticker = (
    sticker: StickerItem,
    overrideEffect?: StickerEffectId,
    overrideAnimation?: StickerAnimation
  ) => {
    if (isBanned || !ensureNetworkOnlineForSend()) return;
    if (sticker.isPremium && !isPremium) {
      setGallerySaveToast('این استیکر ویژه اشتراک پرمیوم است (بزودی...).');
      window.setTimeout(() => setGallerySaveToast(null), 2800);
      return;
    }
    onSendMessage(chat.id, {
      kind: 'sticker',
      text: sticker.title,
      stickerId: sticker.id,
      stickerTitle: sticker.title,
      stickerAnimation: overrideAnimation ?? sticker.animation,
      stickerEffect: overrideEffect ?? animatorEffect ?? 'none',
      replyTo: replyTo ?? undefined,
    });
    setShowEmojiPicker(false);
    setReplyTo(null);
  };

  const handleToggleSaveGif = (
    gif: Pick<GifItem, 'title' | 'subtitle' | 'emoji' | 'gradient' | 'gifImageUrl'> & {
      id?: string;
    }
  ) => {
    setSavedMedia((prev) => {
      const next = toggleSavedGif(prev, gif);
      saveSavedMediaForAccount(accountStoreKey, next);
      const savedNow = isGifSaved(next, gif);
      setGallerySaveToast(
        savedNow ? 'گیف در بخش ذخیره‌شده‌ها ذخیره شد.' : 'گیف از ذخیره‌شده‌ها حذف شد.'
      );
      window.setTimeout(() => setGallerySaveToast(null), 2600);
      return next;
    });
  };

  const handleToggleSaveSticker = (stickerId?: string) => {
    if (!stickerId) return;
    setSavedMedia((prev) => {
      const next = toggleSavedSticker(prev, stickerId);
      saveSavedMediaForAccount(accountStoreKey, next);
      const savedNow = isStickerSaved(next, stickerId);
      setGallerySaveToast(
        savedNow ? 'استیکر در بخش ذخیره‌شده‌ها ذخیره شد.' : 'استیکر از ذخیره‌شده‌ها حذف شد.'
      );
      window.setTimeout(() => setGallerySaveToast(null), 2600);
      return next;
    });
  };

  const handleCopyMessageText = (msg: Message) => {
    const textToCopy =
      msg.text || msg.gifTitle || msg.stickerTitle || 'پیام رسانه‌ای روبی‌چت';
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(textToCopy);
      }
    } catch {
      // Fallback safely when clipboard permission is unavailable
    }
    setGallerySaveToast('متن پیام در حافظه کپی شد.');
    window.setTimeout(() => setGallerySaveToast(null), 2800);
  };

  const toggleSelectMessage = (messageId: string) => {
    setSelectedMessageIds((prev) => {
      const next = new Set(prev);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  };

  const handleBubbleTap = (e: React.MouseEvent<HTMLDivElement>, msg: Message) => {
    if (isBanned) return;
    if (Math.abs(lastPointerDragDxRef.current) >= 8) {
      lastPointerDragDxRef.current = 0;
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, textarea, video')) return;
    if (selectedMessageIds.size > 0) {
      toggleSelectMessage(msg.id);
      return;
    }
    setActiveMessageMenu((curr) => (curr === msg.id ? null : msg.id));
  };

  const teardownPcmCapture = () => {
    if (pcmProcessorRef.current) {
      try {
        pcmProcessorRef.current.disconnect();
      } catch {
        // ignore
      }
      pcmProcessorRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        void audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }
  };

  const buildLosslessWavDataUrlFromPcm = (): string | null => {
    const frames = pcmFramesRef.current;
    pcmFramesRef.current = [];
    if (!frames || frames.length === 0) return null;
    let totalLen = 0;
    for (const f of frames) totalLen += f.length;
    if (totalLen < 2048) return null;
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const f of frames) {
      merged.set(f, offset);
      offset += f.length;
    }
    return encodePcmSamplesToWavDataUrl(merged, pcmSampleRateRef.current || 48000);
  };

  const handleStartVoiceRecording = () => {
    setRecordingSec(0);
    setIsRecording(true);
    audioChunksRef.current = [];
    pcmFramesRef.current = [];
    playVoiceRecordTone('start');

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      const startStream = (stream: MediaStream) => {
        mediaStreamRef.current = stream;

        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx({ sampleRate: 48000 });
            audioContextRef.current = ctx;
            pcmSampleRateRef.current = ctx.sampleRate || 48000;
            const source = ctx.createMediaStreamSource(stream);
            const processor = ctx.createScriptProcessor(4096, 1, 1);
            const muteGain = ctx.createGain();
            muteGain.gain.value = 0;
            processor.onaudioprocess = (ev) => {
              const ch = ev.inputBuffer.getChannelData(0);
              if (ch && ch.length > 0) {
                pcmFramesRef.current.push(new Float32Array(ch));
              }
            };
            source.connect(processor);
            processor.connect(muteGain);
            muteGain.connect(ctx.destination);
            pcmProcessorRef.current = processor;
          }
        } catch {
          // AudioContext optional; MediaRecorder handles primary capture
        }

        if (typeof MediaRecorder !== 'undefined') {
          const recOptions = selectBestAudioRecorderOptions();
          const recorder =
            Object.keys(recOptions).length > 0
              ? new MediaRecorder(stream, recOptions)
              : new MediaRecorder(stream);
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              audioChunksRef.current.push(ev.data);
            }
          };
          mediaRecorderRef.current = recorder;
          recorder.start(200);
        }
      };

      void navigator.mediaDevices
        .getUserMedia({ audio: STUDIO_VOICE_CONSTRAINTS })
        .then(startStream)
        .catch(() =>
          navigator.mediaDevices
            .getUserMedia({ audio: true })
            .then(startStream)
            .catch(() => {
              // Graceful fallback when microphone permission or hardware is absent
            })
        );
    }
  };

  const stopActiveRecorderTracks = () => {
    teardownPcmCapture();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const handleCancelVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    pcmFramesRef.current = [];
    stopActiveRecorderTracks();
    setIsRecording(false);
    setRecordingSec(0);
  };

  const handleStopAndSendVoice = () => {
    if (isBanned || !ensureNetworkOnlineForSend()) {
      handleCancelVoiceRecording();
      return;
    }
    playVoiceRecordTone('stop');
    const duration = Math.max(2, recordingSec);
    const activeReply = replyTo ?? undefined;

    setIsRecording(false);
    setRecordingSec(0);
    setReplyTo(null);

    const finishWithAudioUrl = (audioUrl: string) => {
      onSendMessage(chat.id, {
        kind: 'voice',
        text: `پیام صوتی ۰:${String(duration).padStart(2, '0')}`,
        voiceDurationSec: duration,
        audioUrl,
        replyTo: activeReply,
      });
    };

    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        const losslessWavUrl = buildLosslessWavDataUrlFromPcm();
        stopActiveRecorderTracks();

        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          if (blob.size > 0) {
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                void uploadMediaDataUrlToServer(reader.result).then(finishWithAudioUrl);
              } else if (losslessWavUrl) {
                void uploadMediaDataUrlToServer(losslessWavUrl).then(finishWithAudioUrl);
              } else {
                finishWithAudioUrl(createSyntheticVoiceWavDataUrl(duration));
              }
            };
            reader.onerror = () => {
              if (losslessWavUrl) {
                void uploadMediaDataUrlToServer(losslessWavUrl).then(finishWithAudioUrl);
              } else {
                finishWithAudioUrl(createSyntheticVoiceWavDataUrl(duration));
              }
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
        if (losslessWavUrl) {
          void uploadMediaDataUrlToServer(losslessWavUrl).then(finishWithAudioUrl);
        } else {
          finishWithAudioUrl(createSyntheticVoiceWavDataUrl(duration));
        }
      };
      try {
        if (typeof recorder.requestData === 'function') {
          recorder.requestData();
        }
        recorder.stop();
        return;
      } catch {
        const losslessWavUrl = buildLosslessWavDataUrlFromPcm();
        stopActiveRecorderTracks();
        if (losslessWavUrl) {
          void uploadMediaDataUrlToServer(losslessWavUrl).then(finishWithAudioUrl);
          return;
        }
      }
    } else {
      const losslessWavUrl = buildLosslessWavDataUrlFromPcm();
      stopActiveRecorderTracks();
      if (losslessWavUrl) {
        void uploadMediaDataUrlToServer(losslessWavUrl).then(finishWithAudioUrl);
        return;
      }
    }

    finishWithAudioUrl(createSyntheticVoiceWavDataUrl(duration));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    files.forEach((file, idx) => {
      const isVideo =
        file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name);

      if (isVideo) {
        const blobUrl = URL.createObjectURL(file);
        const itemId = `dev-${Date.now()}-${idx}`;
        const newGalleryItem: DeviceGalleryItem = {
          id: itemId,
          mediaType: 'video',
          title: file.name,
          url: blobUrl,
          posterUrl: undefined,
          durationSec: 15,
          resolutionLabel: 'HD Video',
          addedAt: 'انتخاب‌شده از گالری',
        };
        onAddDeviceGalleryItems?.([newGalleryItem]);

        if (idx === 0) {
          setSelectedVideo({
            url: blobUrl,
            posterUrl: undefined,
            durationSec: 15,
            label: file.name,
            uploading: true,
          });
          setSelectedImage(null);
          setShowGalleryAttachModal(false);
        }

        void extractVideoMetadataAndPoster(file).then((meta) => {
          if (idx === 0) {
            setSelectedVideo((curr) =>
              curr && (curr.url === blobUrl || curr.label === file.name)
                ? {
                    ...curr,
                    posterUrl: meta.posterUrl ?? curr.posterUrl,
                    durationSec: meta.durationSec ?? curr.durationSec,
                  }
                : curr
            );
          }
        });

        const uploadPromise = uploadMediaFileToServer(file, file.type || 'video/mp4').catch(
          () => null
        );
        if (idx === 0) {
          pendingVideoUploadRef.current = { blobUrl, promise: uploadPromise };
        }

        void uploadPromise.then((serverUrl) => {
          if (idx === 0) {
            setSelectedVideo((curr) =>
              curr && (curr.url === blobUrl || curr.label === file.name)
                ? {
                    ...curr,
                    url: serverUrl ?? curr.url,
                    uploading: false,
                  }
                : curr
            );
          }
          if (serverUrl) {
            onAddDeviceGalleryItems?.([
              {
                ...newGalleryItem,
                url: serverUrl,
              },
            ]);
          }
        });
        return;
      }

      void compressImageFileToWebP(file)
        .then((compressed) => {
          const dataUrl = compressed.dataUrl;
          const newGalleryItem: DeviceGalleryItem = {
            id: `dev-${Date.now()}-${idx}`,
            mediaType: 'image',
            title: file.name,
            url: dataUrl,
            posterUrl: undefined,
            durationSec: undefined,
            resolutionLabel: compressed.optimizationLabel || 'WebP HD',
            addedAt: 'انتخاب‌شده از گالری',
          };
          onAddDeviceGalleryItems?.([newGalleryItem]);

          if (idx === 0) {
            setSelectedImage(dataUrl);
            setSelectedVideo(null);
            setShowGalleryAttachModal(false);
          }
        })
        .catch(() => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result !== 'string') return;
            const dataUrl = reader.result;
            const newGalleryItem: DeviceGalleryItem = {
              id: `dev-${Date.now()}-${idx}`,
              mediaType: 'image',
              title: file.name,
              url: dataUrl,
              posterUrl: undefined,
              durationSec: undefined,
              resolutionLabel: 'Original',
              addedAt: 'انتخاب‌شده از گالری',
            };
            onAddDeviceGalleryItems?.([newGalleryItem]);
            if (idx === 0) {
              setSelectedImage(dataUrl);
              setSelectedVideo(null);
              setShowGalleryAttachModal(false);
            }
          };
          reader.readAsDataURL(file);
        });
    });
    e.target.value = '';
  };

  const handleDocumentFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isBanned || !ensureNetworkOnlineForSend()) return;
    const sizeKb = file.size / 1024;
    const sizeLabel =
      sizeKb >= 1024
        ? `${toPersianDigits((sizeKb / 1024).toFixed(1))} مگابایت`
        : `${toPersianDigits(Math.max(1, Math.round(sizeKb)))} کیلوبایت`;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      void uploadMediaDataUrlToServer(reader.result).then((uploadedUrl) => {
        onSendMessage(chat.id, {
          kind: 'file',
          text: file.name,
          fileName: file.name,
          fileSizeLabel: sizeLabel,
          fileUrl: uploadedUrl,
          fileMimeType: file.type || 'application/octet-stream',
          replyTo: replyTo ?? undefined,
        });
        setReplyTo(null);
        setShowAllOptionsSheet(false);
        setShowGalleryAttachModal(false);
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveMediaToGallery = (msg: Message) => {
    const isVideo = msg.kind === 'video';
    const mediaUrl = isVideo ? msg.videoUrl || msg.videoPosterUrl : msg.imageUrl;
    if (!mediaUrl) return;

    onAddDeviceGalleryItems?.([
      {
        id: `saved-msg-${msg.id}-${Date.now()}`,
        mediaType: isVideo ? 'video' : 'image',
        title: msg.text || (isVideo ? 'ویدیوی ذخیره‌شده از گفتگو' : 'تصویر ذخیره‌شده از گفتگو'),
        url: mediaUrl,
        posterUrl: msg.videoPosterUrl,
        durationSec: msg.videoDurationSec,
        resolutionLabel: isVideo ? '8K Saved' : 'HD Saved',
        addedAt: 'ذخیره‌شده از گفتگو',
      },
    ]);

    if (mediaUrl.startsWith('data:') || mediaUrl.startsWith('blob:')) {
      const a = document.createElement('a');
      a.href = mediaUrl;
      a.download = isVideo ? `rubichat-video-${msg.id}.mp4` : `rubichat-photo-${msg.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    setGallerySaveToast(
      isVideo ? 'ویدیو در گالری رسانه‌های روبی‌چت ذخیره شد.' : 'تصویر در گالری رسانه‌های روبی‌چت ذخیره شد.'
    );
    window.setTimeout(() => setGallerySaveToast(null), 3200);
  };

  const handleJumpToMessage = (messageId: string) => {
    setShowMediaGallery(false);
    setHighlightedMessageId(messageId);
    window.setTimeout(() => {
      const targetEl = messageRefs.current[messageId];
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        targetEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 40);
    window.setTimeout(() => {
      setHighlightedMessageId((curr) => (curr === messageId ? null : curr));
    }, 2600);
  };

  const handleConfirmReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTargetMsg) return;
    onReportMessage(chat, reportTargetMsg, reportReason, reportDetails);
    setReportTargetMsg(null);
    setReportDetails('');
    setReportFeedback('گزارش تخلف به مدیر برنامه ارسال شد و در صف بررسی قرار گرفت.');
    window.setTimeout(() => setReportFeedback(null), 4000);
  };

  const handleConfirmChatReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (onReportChat) {
      onReportChat(chat, reportReason, reportDetails);
    } else if (chat.messages.length > 0) {
      onReportMessage(chat, chat.messages[chat.messages.length - 1], reportReason, reportDetails);
    }
    setShowChatReportModal(false);
    setReportDetails('');
    setReportFeedback('گزارش تخلف این گفتگو به پنل مدیریت ارسال و ثبت شد.');
    window.setTimeout(() => setReportFeedback(null), 4000);
  };

  const subtitle = chat.isPermanentlyBanned
    ? 'اکانت متخلف · برای همیشه پاک و مسدود شده است'
    : chat.isDeletedByUser
      ? 'این کاربر حذف شده'
      : isTyping
        ? 'در حال نوشتن...'
        : chat.kind === 'saved'
          ? 'فضای ابری شخصی شما'
          : chat.kind === 'channel'
            ? `${toPersianDigits((chat.membersCount ?? 1200).toLocaleString('en-US'))} عضو${chat.handle ? ` · ${chat.handle}` : ''}`
            : chat.kind === 'group'
              ? `${chat.accessLevel === 'private' ? 'گروه خصوصی' : 'گروه عمومی'} · ${toPersianDigits((chat.membersCount ?? 24).toLocaleString('en-US'))} عضو`
              : chat.isOnline
                ? 'آنلاین'
                : `آفلاین · ${chat.lastSeenText ?? 'آخرین بازدید اخیراً'}`;

  const mediaCounts = countChatMedia(chat);
  const parsedWallpaper = parseChatWallpaper(chatWallpaper);
  const wallpaperClass =
    parsedWallpaper.kind === 'preset'
      ? parsedWallpaper.presetId === 'dots'
        ? 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:18px_18px]'
        : parsedWallpaper.presetId === 'waves'
          ? 'bg-gradient-to-b from-teal-50/50 via-slate-50 to-sky-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950/30'
          : ''
      : '';
  const wallpaperStyle: React.CSSProperties | undefined =
    parsedWallpaper.kind === 'color'
      ? { backgroundColor: parsedWallpaper.colorHex }
      : parsedWallpaper.kind === 'image'
        ? {
            backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.28), rgba(15, 23, 42, 0.28)), url("${parsedWallpaper.imageUrl}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }
        : undefined;

  return (
    <section
      aria-label={`گفتگو با ${chat.title}`}
      data-thread-template={threadTemplate.id}
      data-community-template={isGroupOrChannel ? communityTemplate.id : undefined}
      className="relative flex flex-col flex-1 h-full min-h-0 overflow-hidden bg-slate-50 dark:bg-slate-950 min-w-0"
    >
      {/* Chat Header — Refined Glass & Floating Status */}
      <header
        className={`relative z-20 h-[62px] px-2.5 sm:px-5 flex items-center justify-between gap-2 shrink-0 ${
          isDefaultMidnightHeader
            ? 'bg-white/90 dark:bg-slate-950/92 backdrop-blur-xl border-b border-slate-200/80 dark:border-cyan-400/20 text-slate-900 dark:text-white shadow-[0_6px_24px_rgba(2,6,23,0.08)] dark:shadow-[0_6px_24px_rgba(2,6,23,0.35)]'
            : threadTemplate.headerClass
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="بازگشت به فهرست گفتگوها"
            className={`lg:hidden min-h-[44px] min-w-[38px] sm:min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer shrink-0 ${
              isDefaultMidnightHeader
                ? 'text-slate-700 dark:text-white/90 hover:bg-slate-100 dark:hover:bg-white/15'
                : isDarkThreadHeader
                  ? 'text-white/90 hover:bg-white/15'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ArrowRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onOpenGroupChannelInfo(chat)}
            aria-label={
              isGroupOrChannel
                ? `مشاهده و مدیریت ${chat.title}`
                : `مشخصات ${chat.title}`
            }
            className="flex items-center gap-2.5 min-w-0 text-right cursor-pointer hover:opacity-85 transition-opacity"
          >
            <Avatar
              initials={chat.isDeletedByUser ? '×' : chat.avatarInitials}
              bgClass={chat.isDeletedByUser ? 'bg-slate-400' : chat.avatarBg}
              imageUrl={chat.isDeletedByUser ? undefined : (chat.avatarUrl ?? chat.avatarGallery?.[0])}
              size="sm"
              isOnline={chat.isDeletedByUser ? false : chat.isOnline}
              kind={chat.kind}
            />

            <div className="min-w-0">
              <div
                className={`flex items-center gap-1.5 ${
                  chat.isPermanentlyBanned ? 'border-b-2 border-rose-600 pb-0.5' : ''
                }`}
              >
                <h3
                  className={`text-sm font-bold truncate ${
                    chat.isPermanentlyBanned
                      ? 'text-rose-600 dark:text-rose-400'
                      : isDefaultMidnightHeader
                        ? 'text-slate-900 dark:text-white'
                        : isDarkThreadHeader
                          ? 'text-white'
                          : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {chat.isDeletedByUser ? 'این کاربر حذف شده' : chat.title}
                </h3>
                {chat.kind === 'saved' && isPremium ? (
                  <PremiumBadge icon={myBadgeIcon} size="sm" />
                ) : (
                  chat.isVerified && !chat.isPermanentlyBanned && !chat.isDeletedByUser && (
                    <BadgeCheck
                      className={`w-4 h-4 shrink-0 ${
                        isDefaultMidnightHeader
                          ? 'text-sky-500 dark:text-sky-300'
                          : isDarkThreadHeader
                            ? 'text-sky-300'
                            : 'text-sky-500'
                      }`}
                    />
                  )
                )}
              </div>
              <p
                className={`text-xs truncate ${
                  chat.isPermanentlyBanned
                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                    : isDefaultMidnightHeader
                      ? isTyping
                        ? 'text-teal-600 dark:text-cyan-300 font-semibold'
                        : 'text-slate-500 dark:text-white/75'
                      : isDarkThreadHeader
                        ? 'text-white/80'
                        : isTyping
                          ? 'text-teal-600 dark:text-teal-400 font-semibold'
                          : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {subtitle}
              </p>
            </div>
          </button>
        </div>

        {/* Minimal Header Actions: Voice Call, Video Call & Thread Menu */}
        <div className="flex items-center gap-1 shrink-0">
          {chat.kind !== 'saved' && !chat.isDeletedByUser && !chat.isPermanentlyBanned && (
            <>
              <button
                type="button"
                data-testid="chat-header-voice-call"
                onClick={() => onStartCall(chat, 'voice')}
                aria-label={`تماس صوتی با ${chat.title}`}
                title="تماس صوتی"
                className={`min-h-[44px] min-w-[40px] sm:min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  isDefaultMidnightHeader
                    ? 'text-slate-700 dark:text-white/90 hover:bg-slate-100 dark:hover:bg-white/15'
                    : isDarkThreadHeader
                      ? 'text-white/90 hover:bg-white/15'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Phone className="w-5 h-5" />
              </button>
              <button
                type="button"
                data-testid="chat-header-video-call"
                onClick={() => onStartCall(chat, 'video')}
                aria-label={`تماس تصویری با ${chat.title}`}
                title="تماس تصویری"
                className={`min-h-[44px] min-w-[40px] sm:min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  isDefaultMidnightHeader
                    ? 'text-slate-700 dark:text-white/90 hover:bg-slate-100 dark:hover:bg-white/15'
                    : isDarkThreadHeader
                      ? 'text-white/90 hover:bg-white/15'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Video className="w-5 h-5" />
              </button>
            </>
          )}

          <div ref={headerMenuRef} className="relative">
            <button
              type="button"
              data-testid="chat-header-menu-btn"
              onClick={() => setShowHeaderMenu((v) => !v)}
              aria-label="منوی گفتگو"
              aria-expanded={showHeaderMenu}
              aria-haspopup="menu"
              title="منوی گفتگو"
              className={`min-h-[44px] min-w-[40px] sm:min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                showHeaderMenu
                  ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                  : isDefaultMidnightHeader
                    ? 'text-slate-700 dark:text-white/90 hover:bg-slate-100 dark:hover:bg-white/15'
                    : isDarkThreadHeader
                      ? 'text-white/90 hover:bg-white/15'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {showHeaderMenu && (
              <div
                role="menu"
                data-testid="chat-header-menu-dropdown"
                className="absolute left-0 top-12 w-64 max-h-[75dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-1.5 space-y-0.5 z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMediaGallery(true);
                    setShowHeaderMenu(false);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Images className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>گالری رسانه‌ها</span>
                  </span>
                  {mediaCounts.total > 0 && (
                    <span className="text-[11px] text-teal-600 dark:text-teal-400 tabular-nums">
                      {toPersianDigits(mediaCounts.total)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowChatSearch((v) => {
                      if (v) setChatSearchQuery('');
                      return !v;
                    });
                    setShowHeaderMenu(false);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Search className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{showChatSearch ? 'بستن جستجو' : 'جستجو در پیام‌ها'}</span>
                </button>

                {isGroupOrChannel ? (
                  <>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="menu-community-stats"
                      onClick={() => {
                        onOpenGroupChannelInfo(chat, 'stats');
                        setShowHeaderMenu(false);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>آمار و تحلیل {chat.kind === 'channel' ? 'کانال' : 'گروه'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      data-testid="menu-community-template"
                      onClick={() => {
                        onOpenGroupChannelInfo(chat, 'template');
                        setShowHeaderMenu(false);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>قالب اختصاصی {chat.kind === 'channel' ? 'کانال' : 'گروه'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      data-testid="menu-community-members"
                      onClick={() => {
                        onOpenGroupChannelInfo(chat, 'members');
                        setShowHeaderMenu(false);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>اعضا، مدیران و تنظیمات</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      data-testid="menu-community-report"
                      onClick={() => {
                        onOpenGroupChannelInfo(chat, 'report');
                        setShowHeaderMenu(false);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Flag className="w-4 h-4" />
                      <span>ایجاد گزارش تخلف</span>
                    </button>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onOpenGroupChannelInfo(chat, 'overview');
                        setShowHeaderMenu(false);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Info className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>اطلاعات و مشخصات گفتگو</span>
                    </button>

                    {chat.kind !== 'saved' && (
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="menu-chat-report"
                        onClick={() => {
                          setShowChatReportModal(true);
                          setShowHeaderMenu(false);
                        }}
                        className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Flag className="w-4 h-4" />
                        <span>گزارش تخلف گفتگو</span>
                      </button>
                    )}
                  </>
                )}

                {isGroupOrChannel && onChangeThreadTemplate && (
                  <div className="px-2 py-1.5 space-y-1.5 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 px-1 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-teal-600" />
                      <span>قالب سریع صفحه گفتگو:</span>
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {CHAT_THREAD_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            onChangeThreadTemplate(tpl.id);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                            threadTemplate.id === tpl.id
                              ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {tpl.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleMuteChat(chat.id);
                    setShowHeaderMenu(false);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  {chat.isMuted ? (
                    <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <BellOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  )}
                  <span>{chat.isMuted ? 'فعال کردن اعلان گفتگو' : 'بی‌صدا کردن گفتگو'}</span>
                </button>

                {onToggleArchiveChat && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onToggleArchiveChat(chat.id);
                      setShowHeaderMenu(false);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    {chat.isArchived ? (
                      <ArchiveRestore className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    ) : (
                      <Archive className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    )}
                    <span>{chat.isArchived ? 'خروج گفتگو از آرشیو' : 'بایگانی گفتگو'}</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onTogglePinChat(chat.id);
                    setShowHeaderMenu(false);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                >
                  <Pin className={`w-4 h-4 ${chat.isPinned ? 'text-teal-600 dark:text-teal-400' : 'text-slate-500'}`} />
                  <span>{chat.isPinned ? 'برداشتن سنجاق گفتگو' : 'سنجاق کردن گفتگو'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Multi-Select Action Bar */}
      {selectedMessageIds.size > 0 && (
        <div
          data-testid="chat-multiselect-bar"
          className="relative z-20 px-3 sm:px-5 py-2.5 bg-slate-950 dark:bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shadow-md shrink-0 border-b border-white/10"
        >
          <div className="flex items-center gap-2.5">
            <CheckSquare className="w-4 h-4 shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold tabular-nums">
              {toPersianDigits(selectedMessageIds.size)} پیام انتخاب شده
            </span>
            <button
              type="button"
              onClick={() => {
                if (selectedMessageIds.size === chat.messages.length) {
                  setSelectedMessageIds(new Set());
                } else {
                  setSelectedMessageIds(new Set(chat.messages.map((m) => m.id)));
                }
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
            >
              {selectedMessageIds.size === chat.messages.length ? 'لغو همه' : 'انتخاب همه'}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="multiselect-forward-btn"
              onClick={() => {
                const picked = chat.messages.filter((m) => selectedMessageIds.has(m.id));
                if (picked.length > 0) {
                  if (onBatchForwardMessages) {
                    onBatchForwardMessages(picked);
                  } else {
                    onForwardMessage(picked[0]);
                  }
                }
                setSelectedMessageIds(new Set());
              }}
              className="min-h-[36px] px-3 rounded-xl bg-white text-slate-950 hover:bg-slate-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Forward className="w-3.5 h-3.5" />
              <span>فوروارد دسته‌جمعی</span>
            </button>
            <button
              type="button"
              data-testid="multiselect-delete-btn"
              onClick={() => setBatchDeleteModalOpen(true)}
              className="min-h-[36px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف دسته‌جمعی</span>
            </button>
            <button
              type="button"
              data-testid="multiselect-cancel-btn"
              onClick={() => setSelectedMessageIds(new Set())}
              aria-label="لغو انتخاب چندگانه"
              className="min-h-[36px] px-2.5 rounded-xl bg-black/20 hover:bg-black/30 text-white text-xs font-bold cursor-pointer"
            >
              انصراف
            </button>
          </div>
        </div>
      )}

      {/* Owner Blue Key Direct Inspection Banner & Multi-Chat Switcher */}
      {ownerInspectMode && (
        <div
          data-testid="owner-inspect-banner"
          className="relative z-10 px-3 sm:px-5 py-2.5 bg-sky-50 dark:bg-sky-950/60 border-b border-sky-200 dark:border-sky-800 space-y-2.5 shrink-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-sky-900 dark:text-sky-100 truncate">
                  بازرسی مستقیم کلید آبی مالک (Reza) · {ownerInspectTarget?.name ?? chat.title}
                </p>
                <p className="text-[11px] text-sky-700 dark:text-sky-300 truncate">
                  {(ownerInspectTarget?.username ?? chat.peerUsername) && (
                    <span dir="ltr" className="inline-block font-semibold">
                      {ownerInspectTarget?.username ?? chat.peerUsername}
                    </span>
                  )}
                  {(ownerInspectTarget?.phone ?? chat.peerPhone) && (
                    <>
                      {' · '}
                      <span dir="ltr" className="inline-block tabular-nums">
                        {ownerInspectTarget?.phone ?? chat.peerPhone}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {!chat.isPermanentlyBanned && (onTerminateInspectedUser || onOwnerTerminateChatUser) && (
                <button
                  type="button"
                  data-testid="owner-inspector-terminate-btn"
                  onClick={() => {
                    if (onTerminateInspectedUser && ownerInspectTarget) {
                      onTerminateInspectedUser(ownerInspectTarget);
                    } else if (onOwnerTerminateChatUser) {
                      onOwnerTerminateChatUser(chat);
                    }
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <UserX className="w-4 h-4" />
                  <span>حذف همیشگی اکانت متخلف</span>
                </button>
              )}
              {onExitOwnerInspect && (
                <button
                  type="button"
                  onClick={onExitOwnerInspect}
                  className="min-h-[38px] px-3 rounded-xl border border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 text-xs font-bold hover:bg-sky-100 dark:hover:bg-sky-900/50 cursor-pointer"
                >
                  بستن بازرسی
                </button>
              )}
            </div>
          </div>

          {ownerInspectThreads && ownerInspectThreads.length > 0 && (
            <div data-testid="owner-multi-chat-inspector" className="space-y-1.5 pt-1 border-t border-sky-200/70 dark:border-sky-800/70">
              <p className="text-[11px] font-bold text-sky-800 dark:text-sky-200">
                فهرست کل گفتگوهای کاربر ({toPersianDigits(ownerInspectThreads.length)} گفتگو — برای بررسی تک‌تک چت‌ها انتخاب کنید):
              </p>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {ownerInspectThreads.map((t) => {
                  const selected = activeInspectThread?.id === t.id;
                  const flaggedCount = t.messages.filter((m) => m.isFlaggedSuspicious).length;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={`inspect-thread-tab-${t.id}`}
                      onClick={() => onSelectInspectThread?.(t.id)}
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-100 hover:bg-sky-100/70 dark:hover:bg-sky-900/50'
                      }`}
                    >
                      <span>{t.peerName}</span>
                      {(t.hasSuspiciousContent || flaggedCount > 0) && (
                        <span
                          className={`text-[10px] font-extrabold tabular-nums ${
                            selected ? 'text-amber-200' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          · {toPersianDigits(Math.max(1, flaggedCount))} مشکوک
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Permanent Ban Violation Banner */}
      {chat.isPermanentlyBanned && (
        <div
          data-testid="chat-permanent-ban-banner"
          className="relative z-10 px-4 py-2.5 bg-rose-50 dark:bg-rose-950/60 border-b-2 border-rose-600 text-xs font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-2 shrink-0"
        >
          <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>
            {chat.banReasonText ??
              'این اکانت به دلیل تخلف برای همیشه پاک و مسدود شده است و دیگر با شماره، نام کاربری و رمز عبور خود امکان ورود ندارد.'}
          </span>
        </div>
      )}

      {/* Community Template Banner Bar (Groups Only — Channels Keep Top Area Clean) */}
      {chat.kind === 'group' && (
        <div
          data-testid="community-template-banner"
          className={`relative z-10 overflow-hidden px-3 sm:px-5 py-2 flex items-center justify-between gap-2 text-xs shrink-0 ${communityTemplate.headerBannerClass}`}
        >
          {liveShimmer8kEnabled && communityTemplate.id !== 'classic' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer-8k"
            />
          )}
          <div className="relative flex items-center gap-2 min-w-0">
            <Layers className="w-3.5 h-3.5 shrink-0 opacity-90" />
            <span className="font-bold truncate">
              قالب گروه: {communityTemplate.title}
            </span>
            <span className="hidden sm:inline opacity-80 truncate">
              · {communityTemplate.badgeText}
            </span>
          </div>
          <div className="relative flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenGroupChannelInfo(chat, 'stats')}
              className="min-h-[30px] px-2.5 rounded-lg bg-black/10 hover:bg-black/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>آمار</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenGroupChannelInfo(chat, 'template')}
              className="min-h-[30px] px-2.5 rounded-lg bg-black/10 hover:bg-black/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>قالب</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenGroupChannelInfo(chat, 'report')}
              className="min-h-[30px] px-2.5 rounded-lg bg-black/10 hover:bg-black/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>گزارش</span>
            </button>
          </div>
        </div>
      )}

      {/* Slow Mode Banner for Groups */}
      {chat.kind === 'group' && chat.slowModeSec && chat.slowModeSec > 0 && (
        <div
          data-testid="slow-mode-banner"
          className="relative z-10 px-4 py-1.5 bg-sky-50 dark:bg-sky-950/40 border-b border-sky-200/80 dark:border-sky-800/60 text-[11px] font-bold text-sky-800 dark:text-sky-200 flex items-center justify-between gap-2 shrink-0"
        >
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span className="tabular-nums">
              حالت آهسته گروه فعال است (هر {toPersianDigits(chat.slowModeSec)} ثانیه یک پیام)
            </span>
          </span>
          {slowModeCooldownLeft > 0 && (
            <span className="text-rose-600 dark:text-rose-400 tabular-nums">
              زمان انتظار: {toPersianDigits(slowModeCooldownLeft)} ثانیه
            </span>
          )}
        </div>
      )}

      {scheduledMessagesCount > 0 && (
        <div
          data-testid="scheduled-messages-indicator"
          className="relative z-10 px-4 py-1.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-800/60 text-[11px] font-bold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2 shrink-0"
        >
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="tabular-nums">
              {toPersianDigits(scheduledMessagesCount)} پیام در صف ارسال زمان‌بندی شده این گفتگو است
            </span>
          </span>
          <button
            type="button"
            onClick={handleOpenScheduleModal}
            className="underline hover:opacity-80 cursor-pointer"
          >
            زمان‌بندی جدید
          </button>
        </div>
      )}

      {gallerySaveToast && (
        <div
          role="status"
          className="relative z-20 px-4 py-2 bg-emerald-600 text-white text-xs font-bold flex items-center justify-between gap-2 shrink-0"
        >
          <span>{gallerySaveToast}</span>
          <button
            type="button"
            onClick={() => setGallerySaveToast(null)}
            className="p-1 rounded hover:bg-white/20 cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* In-Chat Search Bar */}
      {showChatSearch && (
        <div
          role="search"
          aria-label="نوار جستجو در پیام‌های گفتگو"
          className="relative z-10 px-3 sm:px-5 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
        >
          <div className="relative flex-1 min-w-0 flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
            <input
              type="search"
              autoFocus
              value={chatSearchQuery}
              onChange={(e) => setChatSearchQuery(e.target.value)}
              placeholder="جستجو در پیام‌های این گفتگو..."
              aria-label="جستجوی کلمه کلیدی در پیام‌ها"
              className="w-full min-h-[40px] pr-9 pl-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {chatSearchQuery.trim() && (
            <span
              data-testid="chat-search-count"
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap shrink-0"
            >
              {matchedMessageIds.length > 0
                ? `${toPersianDigits(safeMatchIdx + 1)} از ${toPersianDigits(matchedMessageIds.length)}`
                : '۰ نتیجه'}
            </span>
          )}

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={matchedMessageIds.length === 0}
              onClick={() =>
                setActiveMatchIdx((idx) =>
                  matchedMessageIds.length === 0
                    ? 0
                    : (idx - 1 + matchedMessageIds.length) % matchedMessageIds.length
                )
              }
              aria-label="نتیجه قبلی"
              title="نتیجه قبلی"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={matchedMessageIds.length === 0}
              onClick={() =>
                setActiveMatchIdx((idx) =>
                  matchedMessageIds.length === 0 ? 0 : (idx + 1) % matchedMessageIds.length
                )
              }
              aria-label="نتیجه بعدی"
              title="نتیجه بعدی"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowChatSearch(false);
                setChatSearchQuery('');
              }}
              aria-label="بستن جستجوی گفتگو"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Pinned Message Banner (Clickable Jump-to-Message + Unpin) */}
      {pinnedMsg && (
        <div className="relative z-10 px-3 sm:px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            data-testid="pinned-message-banner"
            onClick={() => handleJumpToMessage(pinnedMsg.id)}
            aria-label="پرش به پیام سنجاق شده"
            className="flex items-center gap-2.5 min-w-0 flex-1 text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 px-1.5 py-1 rounded-xl transition-colors cursor-pointer"
          >
            <span className="w-1 h-8 rounded-full bg-teal-600 shrink-0" aria-hidden="true" />
            <Pin className="w-4 h-4 text-teal-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
                پیام سنجاق شده · برای مشاهده ضربه بزنید
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {pinnedMsg.poll?.question || pinnedMsg.text || pinnedMsg.stickerTitle || 'رسانه'}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onPinMessage(chat.id, undefined)}
            aria-label="حذف پیام سنجاق شده"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Report Submitted Toast */}
      {reportFeedback && (
        <div className="relative z-10 px-4 py-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2 shrink-0">
          <span className="flex items-center gap-1.5">
            <Flag className="w-3.5 h-3.5" />
            <span>{reportFeedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setReportFeedback(null)}
            aria-label="بستن اعلان گزارش"
            className="text-amber-700 dark:text-amber-300 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={messagesContainerRef}
        data-testid="chat-messages-feed"
        data-bubble-theme={bubbleTheme.id}
        data-thread-template={threadTemplate.id}
        data-wallpaper-kind={parsedWallpaper.kind}
        data-wallpaper-value={chatWallpaper}
        style={wallpaperStyle}
        className={`relative flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 space-y-3 ${
          parsedWallpaper.kind === 'preset' && parsedWallpaper.presetId === 'clean'
            ? threadTemplate.feedSurfaceClass
            : wallpaperClass
        }`}
      >
        <div className="flex justify-center my-2">
          <span
            className={`text-xs ${
              parsedWallpaper.kind === 'preset'
                ? 'text-slate-500 dark:text-slate-400'
                : 'px-3 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 shadow-xs font-semibold'
            }`}
          >
            امروز
          </span>
        </div>

        {activeInspectThread ? (
          <div data-testid="owner-inspect-thread-messages" className="space-y-3">
            <div className="p-3 rounded-2xl bg-sky-50/90 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-extrabold text-sky-900 dark:text-sky-100">
                  در حال مشاهده گفتگوی «{activeInspectThread.peerName}» ({activeInspectThread.directionLabel})
                </p>
                <p className="text-[11px] text-sky-700 dark:text-sky-300">
                  حالت بازرسی محرمانه مالک برنامه · کلید آبی
                </p>
              </div>
              <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                {toPersianDigits(activeInspectThread.messages.length)} پیام ثبت‌شده
              </span>
            </div>

            {activeInspectThread.messages.map((im) => (
              <div
                key={im.id}
                data-testid={`inspect-msg-${im.id}`}
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  im.isFlaggedSuspicious
                    ? 'bg-rose-50/95 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-slate-900 dark:text-slate-100">
                      {im.senderName}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400">
                      {im.senderHandle}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ({im.isTargetUser ? 'ارسالی کاربر' : 'دریافتی'})
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums">{im.timestamp}</span>
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {im.text}
                </p>
                {im.isFlaggedSuspicious && (
                  <p className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 pt-1 border-t border-rose-200/70 dark:border-rose-800/60">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>هشدار محتوای مشکوک/تخلف: {im.flagReason ?? 'بررسی فوری توسط مالک'}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
        chat.messages.map((msg) => {
          const isVoicePlaying = playingVoiceId === msg.id;
          const menuOpen = activeMessageMenu === msg.id;
          const isScheduled = msg.status === 'scheduled';
          const isSearchMatch = showChatSearch && matchedMessageIds.includes(msg.id);
          const isActiveSearchMatch = showChatSearch && activeMatchMessageId === msg.id;
          const isSwipingThis = swipingMsg?.messageId === msg.id;
          const swipeOffsetX = isSwipingThis ? swipingMsg.offsetX : 0;
          const swipeReady = isSwipingThis && swipingMsg.ready;

          const handleBubblePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
            if (isBanned) return;
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            const target = e.target as HTMLElement | null;
            if (target?.closest('button, a, input, textarea, video')) return;
            lastPointerDragDxRef.current = 0;
            swipeTrackerRef.current = {
              messageId: msg.id,
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              dx: 0,
              dy: 0,
            };
          };

          return (
            <div
              key={msg.id}
              ref={(el) => {
                messageRefs.current[msg.id] = el;
              }}
              onPointerDown={handleBubblePointerDown}
              style={{ touchAction: 'pan-y' }}
              className={`relative flex flex-col select-none ${
                msg.isMe ? 'items-start' : 'items-end'
              }`}
            >
              {isSwipingThis && Math.abs(swipeOffsetX) > 10 && (
                <div
                  aria-hidden="true"
                  className={`min-w-8 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    swipeReady
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 scale-110 shadow-md'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
                  }`}
                >
                  <Reply className="w-4 h-4" />
                </div>
              )}

              <motion.div
                data-testid={`msg-bubble-${msg.id}`}
                data-message-bubble={msg.isMe ? 'me' : 'other'}
                data-message-status={msg.status}
                data-message-kind={msg.kind}
                data-selected-msg={selectedMessageIds.has(msg.id) ? 'true' : undefined}
                data-search-match={isActiveSearchMatch ? 'active' : isSearchMatch ? 'true' : undefined}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                onClick={(e) => handleBubbleTap(e, msg)}
                style={{
                  transform: swipeOffsetX !== 0 ? `translateX(${swipeOffsetX}px)` : undefined,
                }}
                className={`group relative overflow-hidden max-w-[85%] sm:max-w-[70%] cursor-pointer ${threadTemplate.bubbleRadiusClass} px-3.5 py-2.5 ${
                  isSwipingThis ? 'transition-none' : 'transition-transform duration-200'
                } ${
                  msg.isMe
                    ? `${bubbleTheme.myBubbleClass} rounded-br-sm`
                    : `${bubbleTheme.otherBubbleClass} rounded-bl-sm`
                } ${isGroupOrChannel && !msg.isMe ? communityTemplate.postFrameClass : ''} ${
                  isScheduled ? 'border-2 border-dashed border-amber-300/90 dark:border-amber-400/70' : ''
                } ${
                  selectedMessageIds.has(msg.id)
                    ? 'ring-2 ring-slate-950 dark:ring-white ring-offset-2 dark:ring-offset-slate-950'
                    : isActiveSearchMatch
                      ? 'ring-2 ring-amber-400 ring-offset-2 dark:ring-offset-slate-950'
                      : highlightedMessageId === msg.id
                        ? 'ring-2 ring-slate-950 dark:ring-white ring-offset-2 dark:ring-offset-slate-950'
                        : ''
                }`}
              >
                {liveShimmer8kEnabled && threadTemplate.hasLiveAurora && msg.isMe && (
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                    <span className="absolute bottom-2 left-3 w-1.5 h-1.5 rounded-full bg-white/45 animate-bubble-float-rise" />
                    <span className="absolute bottom-3 left-7 w-1 h-1 rounded-full bg-cyan-100/60 animate-bubble-float-sparkle" />
                  </span>
                )}
                {selectedMessageIds.size > 0 && (
                  <span
                    className={`mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      selectedMessageIds.has(msg.id)
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-black/15 dark:bg-white/15 text-current opacity-80'
                    }`}
                  >
                    {selectedMessageIds.has(msg.id) ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>انتخاب شده</span>
                      </>
                    ) : (
                      <span>برای انتخاب ضربه بزنید</span>
                    )}
                  </span>
                )}
                <div className="relative z-10">
                {isScheduled && (
                  <div className="mb-1.5 pb-1.5 border-b border-white/20 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-100">
                      <Clock className="w-3.5 h-3.5" />
                      <span>زمان‌بندی برای {msg.scheduledLabel ?? msg.timestamp}</span>
                      {msg.scheduleRecurrence && msg.scheduleRecurrence !== 'none' && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/15 text-amber-50 text-[10px]">
                          <Repeat className="w-3 h-3" />
                          <span>{formatRecurrenceLabel(msg.scheduleRecurrence)}</span>
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onSendScheduledNow && (
                        <button
                          type="button"
                          onClick={() => onSendScheduledNow(chat.id, msg.id)}
                          aria-label={`ارسال فوری پیام زمان‌بندی شده`}
                          className="px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-white font-semibold cursor-pointer"
                        >
                          ارسال فوری
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteMessage(chat.id, msg.id, 'everyone')}
                        aria-label="لغو پیام زمان‌بندی شده"
                        className="px-2 py-0.5 rounded-md bg-black/20 hover:bg-black/30 text-white/90 cursor-pointer"
                      >
                        لغو
                      </button>
                    </div>
                  </div>
                )}

                {!msg.isMe && chat.kind === 'group' && (
                  <p className={`text-xs font-bold mb-1 ${bubbleTheme.otherSenderNameClass}`}>
                    {msg.senderName}
                  </p>
                )}

                {msg.isForwarded && (
                  <p
                    className={`text-[11px] mb-1 flex items-center gap-1 ${
                      msg.isMe ? bubbleTheme.myMetaTextClass : 'text-slate-400'
                    }`}
                  >
                    <Forward className="w-3 h-3" />
                    <span>هدایت شده</span>
                  </p>
                )}

                {msg.replyTo && (
                  <div
                    className={`mb-2 rounded-xl px-2.5 py-1.5 text-xs ${
                      msg.isMe
                        ? bubbleTheme.myReplyBoxClass
                        : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <p className="font-bold text-[11px]">{msg.replyTo.senderName}</p>
                    <p className="truncate opacity-90">{msg.replyTo.snippet}</p>
                  </div>
                )}

                {msg.kind === 'image' && msg.imageUrl && (
                  <div className="mb-2 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-700 relative group/media">
                    {brokenImages[`${msg.id}:${msg.imageUrl}`] ? (
                      <div className="min-h-[160px] flex flex-col items-center justify-center gap-1.5 text-slate-500 dark:text-slate-300 p-4">
                        <ImageIcon className="w-7 h-7" />
                        <span className="text-xs">پیش‌نمایش تصویر</span>
                      </div>
                    ) : (
                      <img
                        key={msg.imageUrl}
                        src={msg.imageUrl}
                        alt={msg.text || 'تصویر ارسالی'}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [`${msg.id}:${msg.imageUrl}`]: true,
                          }))
                        }
                        className="w-full max-h-80 min-h-[140px] object-cover"
                      />
                    )}
                    {msg.imageFilterLabel && (
                      <p className="px-2.5 py-1 text-[10px] font-bold bg-black/50 text-amber-200">
                        ویرایش و فیلتر: {msg.imageFilterLabel}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSaveMediaToGallery(msg)}
                      aria-label="دانلود و ذخیره تصویر در گالری"
                      className="mt-1.5 w-full min-h-[32px] px-2.5 py-1 rounded-lg bg-black/45 hover:bg-black/65 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>ذخیره تصویر در گالری</span>
                    </button>
                  </div>
                )}

                {msg.kind === 'poll' && msg.poll && onVotePoll && (
                  <PollMessageCard
                    poll={msg.poll}
                    currentVoterId={currentUserId ?? 'acc-owner'}
                    isMe={msg.isMe}
                    canManage={chat.kind === 'group' || isChannelPublisher}
                    onVote={(optionId) => onVotePoll(chat.id, msg.id, optionId)}
                    onToggleClose={
                      onTogglePollClose ? () => onTogglePollClose(chat.id, msg.id) : undefined
                    }
                  />
                )}

                {msg.kind === 'video' && (msg.videoUrl || msg.videoPosterUrl) && (
                  <div className="mb-2 space-y-2">
                    <div className="w-full aspect-video min-h-[190px] max-h-[300px] overflow-hidden rounded-xl bg-black">
                      {msg.videoUrl && !brokenVideos[`${msg.id}:${msg.videoUrl}`] ? (
                        <video
                          key={msg.videoUrl}
                          src={msg.videoUrl}
                          poster={msg.videoPosterUrl}
                          controls
                          playsInline
                          preload="metadata"
                          data-testid={`message-video-player-${msg.id}`}
                          onError={() =>
                            setBrokenVideos((prev) => ({
                              ...prev,
                              [`${msg.id}:${msg.videoUrl}`]: true,
                            }))
                          }
                          className="w-full h-full object-contain bg-black block"
                        />
                      ) : msg.videoPosterUrl && !brokenImages[`${msg.id}:${msg.videoPosterUrl}`] ? (
                        <div className="relative w-full h-full bg-slate-950">
                          <img
                            src={msg.videoPosterUrl}
                            alt={msg.text || 'پیش‌نمایش ویدیو'}
                            onError={() =>
                              setBrokenImages((prev) => ({
                                ...prev,
                                [`${msg.id}:${msg.videoPosterUrl}`]: true,
                              }))
                            }
                            className={`w-full h-full object-cover transition-all duration-500 block ${
                              playingVideoId === msg.id ? 'brightness-90 scale-[1.02]' : 'brightness-75'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPlayingVideoId((curr) => (curr === msg.id ? null : msg.id))
                            }
                            aria-label={playingVideoId === msg.id ? 'توقف ویدیو' : 'پخش ویدیو'}
                            className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors cursor-pointer"
                          >
                            <span className="w-12 h-12 rounded-full bg-slate-950/90 text-white border border-white/25 flex items-center justify-center shadow-lg">
                              {playingVideoId === msg.id ? (
                                <Pause className="w-5 h-5" />
                              ) : (
                                <Play className="w-5 h-5 translate-x-[-1px]" />
                              )}
                            </span>
                          </button>
                          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] text-white pointer-events-none">
                            <span className="px-2 py-0.5 rounded-md bg-black/65 font-bold flex items-center gap-1">
                              <Film className="w-3 h-3 text-teal-300" />
                              <span>{playingVideoId === msg.id ? 'در حال پخش' : 'ویدیو'}</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-black/65 tabular-nums font-semibold">
                              ۰:{toPersianDigits(String(msg.videoDurationSec ?? 15).padStart(2, '0'))}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center gap-2 text-slate-300 p-4">
                          <Film className="w-8 h-8 text-teal-400" />
                          <span className="text-xs font-bold text-center">
                            ویدیو در حال بارگذاری یا همگام‌سازی است
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] opacity-80 tabular-nums">
                        ویدیو · ۰:{toPersianDigits(String(msg.videoDurationSec ?? 15).padStart(2, '0'))}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveMediaToGallery(msg);
                        }}
                        aria-label="دانلود و ذخیره ویدیو در گالری"
                        className={`min-h-[32px] px-3 py-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          msg.isMe
                            ? 'bg-black/25 hover:bg-black/35 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>ذخیره ویدیو در گالری</span>
                      </button>
                    </div>
                  </div>
                )}

                {msg.kind === 'file' && (
                  <div
                    data-testid={`message-file-card-${msg.id}`}
                    className={`mb-1.5 rounded-2xl p-3 border space-y-2 min-w-[220px] ${
                      msg.isMe
                        ? 'bg-black/20 border-white/20 text-white'
                        : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            msg.isMe
                              ? 'bg-white/20 text-white'
                              : 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400'
                          }`}
                        >
                          {msg.fileMimeType?.startsWith('audio/') ? (
                            <Music className="w-5 h-5" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{msg.fileName ?? msg.text}</p>
                          <p className="text-[11px] opacity-80 tabular-nums">
                            {msg.fileSizeLabel ?? 'فایل پیوست'}
                          </p>
                        </div>
                      </div>
                      {msg.fileUrl && (
                        <a
                          href={msg.fileUrl}
                          download={msg.fileName ?? 'rubichat-file'}
                          aria-label={`دانلود فایل ${msg.fileName ?? msg.text}`}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            msg.isMe
                              ? 'bg-white/20 hover:bg-white/30 text-white'
                              : 'bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-950'
                          }`}
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                    {msg.fileMimeType?.startsWith('audio/') && msg.fileUrl && (
                      <audio controls src={msg.fileUrl} className="w-full h-8" />
                    )}
                  </div>
                )}

                {msg.kind === 'gif' && (() => {
                  const gifPayload = {
                    id: CURATED_GIFS.find(
                      (g) =>
                        g.title === (msg.gifTitle ?? msg.text) &&
                        g.emoji === (msg.gifEmoji ?? '🎉')
                    )?.id,
                    title: msg.gifTitle ?? msg.text,
                    subtitle: msg.gifSubtitle ?? 'گیف ارسالی',
                    emoji: msg.gifEmoji ?? '🎉',
                    gradient: msg.gifGradient ?? 'from-teal-500 to-sky-600',
                    gifImageUrl: msg.gifImageUrl,
                  };
                  const saved = isGifSaved(savedMedia, gifPayload);
                  return (
                    <div
                      className={`mb-1.5 rounded-xl p-3 bg-gradient-to-br ${
                        msg.gifGradient ?? 'from-teal-500 to-sky-600'
                      } text-white min-w-[210px] shadow-inner`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-extrabold tracking-wider px-1.5 py-0.5 rounded bg-black/25">
                          GIF
                        </span>
                        <button
                          type="button"
                          data-testid={`save-gif-msg-${msg.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSaveGif(gifPayload);
                          }}
                          aria-label={saved ? 'حذف گیف از ذخیره‌شده‌ها' : 'ذخیره گیف'}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                            saved
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-black/25 hover:bg-black/40 text-white'
                          }`}
                        >
                          <Bookmark className={`w-3 h-3 ${saved ? 'fill-current' : ''}`} />
                          <span>{saved ? 'ذخیره شد' : 'ذخیره'}</span>
                        </button>
                      </div>
                      {msg.gifImageUrl ? (
                        <img
                          src={msg.gifImageUrl}
                          alt={msg.gifTitle ?? msg.text}
                          className="w-full max-h-56 rounded-lg object-contain bg-black/25 mb-2"
                        />
                      ) : (
                        <div className="text-3xl text-center py-2 animate-bounce">
                          {msg.gifEmoji ?? '🎉'}
                        </div>
                      )}
                      <p className="text-sm font-extrabold text-center">{msg.gifTitle ?? msg.text}</p>
                      {msg.gifSubtitle && (
                        <p className="text-[11px] text-white/85 text-center mt-0.5">{msg.gifSubtitle}</p>
                      )}
                    </div>
                  );
                })()}

                {msg.kind === 'sticker' && (() => {
                  const targetStickerId = msg.stickerId ?? 'stk-salam';
                  const saved = isStickerSaved(savedMedia, targetStickerId);
                  return (
                    <div className="py-1 px-2 flex flex-col items-center gap-1.5">
                      <AnimatedSticker
                        stickerId={msg.stickerId}
                        title={msg.stickerTitle ?? msg.text}
                        animation={msg.stickerAnimation}
                        effect={msg.stickerEffect ?? 'none'}
                        size="lg"
                        isPremium={Boolean(isPremium)}
                      />
                      <button
                        type="button"
                        data-testid={`save-sticker-msg-${msg.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleSaveSticker(targetStickerId);
                        }}
                        aria-label={saved ? 'حذف استیکر از ذخیره‌شده‌ها' : 'ذخیره استیکر'}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                          saved
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-black/15 dark:bg-white/10 hover:bg-black/25 text-current'
                        }`}
                      >
                        <Bookmark className={`w-3 h-3 ${saved ? 'fill-current' : ''}`} />
                        <span>{saved ? 'ذخیره شد' : 'ذخیره استیکر'}</span>
                      </button>
                    </div>
                  );
                })()}

                {msg.kind === 'voice' && (
                  <div className="py-1 min-w-[210px] space-y-2">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePlayVoice(msg)}
                        aria-label={isVoicePlaying ? 'توقف پیام صوتی' : 'پخش پیام صوتی'}
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                          msg.isMe
                            ? bubbleTheme.myVoiceBtnClass
                            : bubbleTheme.otherVoiceBtnClass
                        }`}
                      >
                        {isVoicePlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-end gap-0.5 h-5">
                          {[45, 80, 60, 95, 50, 75, 90, 40, 65, 85, 55, 70].map((h, idx) => (
                            <span
                              key={idx}
                              style={{ height: `${h}%` }}
                              className={`w-1 rounded-full transition-opacity ${
                                msg.isMe ? 'bg-white/85' : bubbleTheme.otherWaveformClass
                              } ${isVoicePlaying ? 'opacity-100' : 'opacity-65'}`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] tabular-nums opacity-85">
                            ۰:{toPersianDigits(String(msg.voiceDurationSec ?? 10).padStart(2, '0'))}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[9px] font-black tracking-wide ${
                              msg.isMe
                                ? 'bg-white/20 text-white'
                                : 'bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300'
                            }`}
                          >
                            STUDIO HD
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`voice-speed-${msg.id}`}
                        onClick={handleCycleVoicePlaybackRate}
                        aria-label="تغییر سرعت پخش پیام صوتی"
                        className={`min-h-[30px] px-2 rounded-lg text-[11px] font-extrabold tabular-nums shrink-0 cursor-pointer transition-colors ${
                          msg.isMe
                            ? 'bg-white/20 hover:bg-white/30 text-white'
                            : 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {toPersianDigits(String(voicePlaybackRate))}x
                      </button>
                    </div>
                  </div>
                )}

                {msg.kind === 'post_share' && (
                  <div
                    className={`mb-1.5 p-2 rounded-xl text-xs ${
                      msg.isMe ? bubbleTheme.myReplyBoxClass : 'bg-slate-100 dark:bg-slate-700/50'
                    }`}
                  >
                    <p className="font-bold">پست روبینو از {msg.sharedPostAuthor}</p>
                    <p className="mt-0.5 opacity-90">{msg.sharedPostCaption}</p>
                  </div>
                )}

                {msg.text && msg.kind !== 'voice' && msg.kind !== 'file' && msg.kind !== 'gif' && msg.kind !== 'sticker' && msg.kind !== 'poll' && (() => {
                  const previewData =
                    msg.linkPreview ??
                    (msg.kind === 'text' ? resolveLinkPreview(extractFirstUrl(msg.text) ?? '') : null);
                  const linkSegments = splitTextWithLinks(msg.text);

                  return (
                    <div className="space-y-2">
                      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                        {showChatSearch && chatSearchQuery.trim()
                          ? splitHighlightParts(msg.text, chatSearchQuery).map((part, idx) =>
                              part.isMatch ? (
                                <mark
                                  key={idx}
                                  className="bg-amber-300 text-slate-950 rounded px-0.5 font-semibold"
                                >
                                  {part.text}
                                </mark>
                              ) : (
                                <React.Fragment key={idx}>{part.text}</React.Fragment>
                              )
                            )
                          : linkSegments.map((seg, idx) =>
                              seg.isUrl && seg.href ? (
                                <a
                                  key={idx}
                                  href={seg.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  dir="ltr"
                                  className={`inline-block underline underline-offset-2 font-semibold break-all ${
                                    msg.isMe
                                      ? 'text-sky-100 hover:text-white'
                                      : 'text-teal-700 dark:text-teal-300 hover:text-teal-800'
                                  }`}
                                >
                                  {seg.text}
                                </a>
                              ) : (
                                <RichEmojiText key={idx} text={seg.text} size="sm" />
                              )
                            )}
                      </p>

                      {previewData && (
                        <a
                          href={previewData.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="message-link-preview"
                          className={`block rounded-2xl overflow-hidden border transition-opacity hover:opacity-95 ${
                            msg.isMe
                              ? 'bg-black/20 border-white/20 text-white'
                              : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {previewData.imageUrl && (
                            <div className="h-32 w-full overflow-hidden bg-slate-200 dark:bg-slate-800 relative">
                              <img
                                src={previewData.imageUrl}
                                alt={previewData.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <span
                                dir="ltr"
                                className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-bold flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>{previewData.domain}</span>
                              </span>
                            </div>
                          )}
                          <div className="p-2.5 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold opacity-85">
                              <span className="inline-flex items-center gap-1 truncate">
                                <Link2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{previewData.siteName}</span>
                              </span>
                              <span dir="ltr" className="text-[10px] opacity-80 shrink-0">
                                {previewData.domain}
                              </span>
                            </div>
                            <p className="text-xs font-extrabold leading-snug line-clamp-2">
                              {previewData.title}
                            </p>
                            <p className="text-[11px] opacity-80 leading-relaxed line-clamp-2">
                              {previewData.description}
                            </p>
                          </div>
                        </a>
                      )}

                      {antiPhishingEnabled && scanUrlForPhishing(msg.text).suspicious && (
                        <div
                          data-testid={`phishing-warning-${msg.id}`}
                          className={`rounded-xl px-2.5 py-2 text-[11px] font-bold flex items-start gap-2 ${
                            msg.isMe
                              ? 'bg-rose-900/45 text-amber-100 border border-amber-300/40'
                              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          }`}
                        >
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                          <span>
                            هشدار سپر امنیتی روبی‌چت: {scanUrlForPhishing(msg.text).reason}
                          </span>
                        </div>
                      )}

                    </div>
                  );
                })()}

                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1">
                    {msg.reactions?.map((r) => (
                      <button
                        key={r.emoji}
                        type="button"
                        onClick={() => onToggleReaction(chat.id, msg.id, r.emoji)}
                        className={`px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
                          r.reactedByMe
                            ? msg.isMe
                              ? 'bg-white/25 text-white'
                              : 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                            : msg.isMe
                              ? bubbleTheme.myReactionIdleClass
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span>{r.emoji}</span>
                        <span className="tabular-nums">{toPersianDigits(r.count)}</span>
                      </button>
                    ))}
                  </div>

                  <div
                    className={`flex items-center gap-1 text-[11px] tabular-nums shrink-0 ${
                      msg.isMe ? bubbleTheme.myMetaTextClass : 'text-slate-400'
                    }`}
                  >
                    {chat.kind === 'channel' && onAddChannelComment && (
                      <button
                        type="button"
                        data-testid={`channel-post-comments-btn-${msg.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveChannelCommentMsgId(msg.id);
                          setChannelCommentReplyTo(null);
                          setChannelCommentText('');
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold cursor-pointer ml-1 transition-colors ${
                          msg.isMe
                            ? 'bg-white/15 hover:bg-white/25 text-white'
                            : 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200'
                        }`}
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>{toPersianDigits(msg.comments?.length ?? 0)} نظر</span>
                      </button>
                    )}
                    {chat.kind === 'channel' && typeof msg.viewsCount === 'number' && (
                      <span
                        data-testid={`msg-views-${msg.id}`}
                        className="inline-flex items-center gap-1 ml-1.5 opacity-85"
                      >
                        <Eye className="w-3 h-3" />
                        <span>{toPersianDigits(msg.viewsCount.toLocaleString('en-US'))}</span>
                      </span>
                    )}
                    {msg.isEdited && (
                      <span data-message-edited="true" className="font-semibold opacity-90 ml-1">
                        ویرایش شده
                      </span>
                    )}
                    <span>{msg.timestamp}</span>
                    {msg.isMe && (
                      isScheduled ? (
                        <Clock className="w-3.5 h-3.5 text-amber-200" aria-label="در صف ارسال زمان‌بندی شده" />
                      ) : msg.status === 'read' ? (
                        <CheckCheck className="w-3.5 h-3.5" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )
                    )}
                  </div>
                </div>

                {menuOpen && (
                  <div
                    data-testid={`message-tap-menu-${msg.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-2 text-slate-700 dark:text-slate-200"
                  >
                    <div className="flex flex-wrap items-center gap-1">
                      {QUICK_REACTION_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            onToggleReaction(chat.id, msg.id, emoji);
                            setActiveMessageMenu(null);
                          }}
                          aria-label={`واکنش ${emoji}`}
                          className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-sm cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-testid={`tap-menu-select-${msg.id}`}
                        onClick={() => {
                          toggleSelectMessage(msg.id);
                          setActiveMessageMenu(null);
                        }}
                        aria-label="انتخاب چندگانه پیام"
                        className="min-h-[34px] px-2.5 rounded-lg text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>انتخاب چندگانه</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`tap-menu-reply-${msg.id}`}
                        onClick={() => {
                          setReplyTo({
                            messageId: msg.id,
                            senderName: msg.senderName,
                            snippet: msg.text || 'رسانه',
                          });
                          setEditingMsg(null);
                          setEditText('');
                          setActiveMessageMenu(null);
                        }}
                        aria-label="پاسخ به پیام"
                        className="min-h-[34px] px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Reply className="w-3.5 h-3.5" />
                        <span>پاسخ</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`tap-menu-copy-${msg.id}`}
                        onClick={() => {
                          handleCopyMessageText(msg);
                          setActiveMessageMenu(null);
                        }}
                        aria-label="کپی پیام"
                        className="min-h-[34px] px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>کپی</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`tap-menu-forward-${msg.id}`}
                        onClick={() => {
                          onForwardMessage(msg);
                          setActiveMessageMenu(null);
                        }}
                        aria-label="هدایت پیام"
                        className="min-h-[34px] px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Forward className="w-3.5 h-3.5" />
                        <span>هدایت</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`tap-menu-pin-${msg.id}`}
                        onClick={() => {
                          onPinMessage(chat.id, msg.id);
                          setActiveMessageMenu(null);
                        }}
                        aria-label="سنجاق کردن پیام"
                        className="min-h-[34px] px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>سنجاق</span>
                      </button>

                      {(msg.kind === 'image' || msg.kind === 'video') && (
                        <button
                          type="button"
                          data-testid={`tap-menu-save-${msg.id}`}
                          onClick={() => {
                            handleSaveMediaToGallery(msg);
                            setActiveMessageMenu(null);
                          }}
                          aria-label="ذخیره در گالری"
                          className="min-h-[34px] px-2.5 rounded-lg text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>ذخیره</span>
                        </button>
                      )}

                      {msg.isMe && msg.kind === 'text' && !isScheduled && (
                        <button
                          type="button"
                          data-testid={`tap-menu-edit-${msg.id}`}
                          onClick={() => {
                            setEditingMsg(msg);
                            setEditText(msg.text);
                            setReplyTo(null);
                            setSelectedImage(null);
                            setShowEmojiPicker(false);
                            setShowGalleryAttachModal(false);
                            setActiveMessageMenu(null);
                          }}
                          aria-label="ویرایش پیام"
                          className="min-h-[34px] px-2.5 rounded-lg text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>ویرایش</span>
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`tap-menu-report-${msg.id}`}
                        onClick={() => {
                          setReportTargetMsg(msg);
                          setActiveMessageMenu(null);
                        }}
                        aria-label="گزارش تخلف پیام"
                        className="min-h-[34px] px-2.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>گزارش</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`tap-menu-delete-${msg.id}`}
                        onClick={() => {
                          setDeleteTargetMsg(msg);
                          setActiveMessageMenu(null);
                        }}
                        aria-label="حذف پیام"
                        className="min-h-[34px] px-2.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                )}
                </div>
              </motion.div>
            </div>
          );
        })
        )}

        {isTyping && (
          <div className="flex items-end">
            <div className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs text-slate-500 dark:text-slate-300">
              {chat.title} در حال نوشتن است...
            </div>
          </div>
        )}
      </div>

      {/* Selected Image or Video Preview */}
      {selectedImage && (
        <div className="relative z-10 shrink-0 px-4 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={selectedImage}
              alt="پیش‌نمایش تصویر انتخابی"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
            <div className="min-w-0">
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                تصویر آماده ارسال است
              </span>
              {selectedImageFilterLabel && (
                <span className="block text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
                  فیلتر و برش: {selectedImageFilterLabel}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="selected-image-edit-btn"
              onClick={() => setShowImageEditor(true)}
              className="min-h-[36px] px-3 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>ویرایش و برش</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedImage(null);
                setSelectedImageFilterLabel(undefined);
              }}
              aria-label="لغو تصویر انتخابی"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {selectedVideo && (
        <div className="relative z-10 shrink-0 px-4 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {selectedVideo.posterUrl ? (
              <img
                src={selectedVideo.posterUrl}
                alt={selectedVideo.label}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700 bg-black"
              />
            ) : selectedVideo.url ? (
              <video
                src={selectedVideo.url}
                muted
                playsInline
                preload="metadata"
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700 bg-black"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-slate-900 text-teal-400 flex items-center justify-center shrink-0">
                <Film className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                {selectedVideo.label}
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedVideo.uploading ? 'در حال آپلود ویدیو روی سرور...' : 'ویدیو آماده ارسال است'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedVideo(null);
              pendingVideoUploadRef.current = null;
            }}
            aria-label="لغو ویدیوی انتخابی"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Edit Message Banner */}
      {editingMsg && (
        <div
          role="region"
          aria-label="ویرایش پیام"
          className="relative z-10 shrink-0 px-4 py-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Pencil className="w-4 h-4 text-teal-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-teal-700 dark:text-teal-400">
                در حال ویرایش پیام
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{editingMsg.text}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingMsg(null);
              setEditText('');
            }}
            aria-label="لغو ویرایش پیام"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Reply Banner */}
      {replyTo && (
        <div
          data-testid="reply-preview-bar"
          className="relative z-10 shrink-0 px-4 py-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Reply className="w-4 h-4 text-teal-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-teal-700 dark:text-teal-400">
                پاسخ به {replyTo.senderName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{replyTo.snippet}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            aria-label="لغو پاسخ"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabbed Emoji, GIF & Animated Sticker Picker */}
      {showEmojiPicker && (
        <div
          data-testid="chat-emoji-sticker-panel"
          className="relative z-10 shrink-0 max-h-[58dvh] overflow-y-auto px-3 sm:px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div role="tablist" aria-label="انتخاب شکلک، گیف یا استیکر" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                role="tab"
                aria-selected={pickerTab === 'emojis'}
                onClick={() => setPickerTab('emojis')}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  pickerTab === 'emojis'
                    ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                شکلک‌ها
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pickerTab === 'gifs'}
                onClick={() => setPickerTab('gifs')}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  pickerTab === 'gifs'
                    ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                گیف‌ها
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pickerTab === 'stickers'}
                onClick={() => setPickerTab('stickers')}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                  pickerTab === 'stickers'
                    ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                استیکرهای متحرک
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowEmojiPicker(false)}
              aria-label="بستن پنل شکلک و استیکر"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {pickerTab === 'emojis' ? (
            <div data-testid="mobile-keyboard-emoji-panel" className="space-y-2.5">
              {/* Mobile Keyboard Search + Categories */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="relative flex-1 flex items-center">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
                  <input
                    type="search"
                    value={emojiSearch}
                    onChange={(e) => setEmojiSearch(e.target.value)}
                    placeholder="جستجوی شکلک (مثلاً قلب، پرچم، شیر)..."
                    className="w-full min-h-[34px] pr-8 pl-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                {!emojiSearch.trim() && (
                  <div
                    role="tablist"
                    aria-label="دسته‌بندی کیبورد شکلک"
                    className="flex items-center gap-1 overflow-x-auto no-scrollbar"
                  >
                    {MOBILE_KEYBOARD_EMOJI_GROUPS.map((grp) => {
                      const activeGrp = emojiGroup === grp.id;
                      const isLockedGroup = Boolean(grp.isPremium && !isPremium);
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          role="tab"
                          aria-selected={activeGrp}
                          title={isLockedGroup ? `${grp.label} (ویژه پرمیوم · بزودی...)` : grp.label}
                          data-testid={`emoji-group-${grp.id}`}
                          onClick={() => setEmojiGroup(grp.id)}
                          className={`min-h-[34px] px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                            activeGrp
                              ? isLockedGroup
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span>{grp.icon}</span>
                          <span className="hidden md:inline text-[11px]">{grp.label}</span>
                          {isLockedGroup && (
                            <span className="text-[9px] font-extrabold px-1 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                              بزودی
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {!isPremium && emojiGroup === 'premium' && !emojiSearch.trim() && (
                <div
                  data-testid="premium-emoji-locked-banner"
                  className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2"
                >
                  <span>شکلک‌های پرمیوم فقط برای کاربران دارای اشتراک پرمیوم فعال است.</span>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-[10px] font-extrabold shrink-0">
                    بزودی...
                  </span>
                </div>
              )}

              <div className="grid grid-cols-8 sm:grid-cols-12 gap-1 max-h-52 overflow-y-auto p-1 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800">
                {(emojiSearch.trim()
                  ? searchEmojis(emojiSearch)
                  : (MOBILE_KEYBOARD_EMOJI_GROUPS.find((g) => g.id === emojiGroup)?.emojis ?? [])
                ).map((em, idx) => {
                  const isCustomPremSvg = isPremiumEmojiChar(em);
                  const isLockedEmoji = isCustomPremSvg && !isPremium;
                  return (
                    <button
                      key={`${em}-${idx}`}
                      type="button"
                      disabled={isLockedEmoji}
                      title={
                        isLockedEmoji
                          ? 'فقط برای اعضای دارای اشتراک پرمیوم فعال است (بزودی...)'
                          : `درج شکلک ${em}`
                      }
                      data-testid={isLockedEmoji ? `emoji-locked-${idx}` : undefined}
                      onClick={() => {
                        if (isLockedEmoji) return;
                        if (editingMsg) {
                          setEditText((prev) => prev + em);
                        } else {
                          updateComposerText(text + em);
                        }
                      }}
                      aria-label={isLockedEmoji ? `شکلک پرمیوم قفل‌شده ${em}` : `درج شکلک ${em}`}
                      className={`relative h-9 rounded-lg text-xl flex items-center justify-center transition-transform ${
                        isLockedEmoji
                          ? 'opacity-45 cursor-not-allowed grayscale'
                          : 'hover:bg-white dark:hover:bg-slate-800 cursor-pointer active:scale-90'
                      }`}
                    >
                      {isCustomPremSvg ? (
                        <PremiumEmojiSvg emoji={em} size="md" />
                      ) : (
                        <span>{em}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : pickerTab === 'gifs' ? (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    ساخت گیف متحرک از ویدیو
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    ویدیوی خود را به گیف واقعی تبدیل و در بخش ذخیره‌شده‌ها ذخیره کنید
                  </p>
                </div>
                <input
                  ref={videoToGifInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleVideoToGifChange}
                  className="hidden"
                />
                <button
                  type="button"
                  data-testid="video-to-gif-picker-btn"
                  disabled={gifConverting}
                  onClick={() => videoToGifInputRef.current?.click()}
                  className="min-h-[36px] px-3.5 rounded-xl bg-gradient-to-br from-teal-600 to-cyan-600 hover:brightness-110 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>{gifConverting ? 'در حال تبدیل...' : 'تبدیل ویدیو به گیف'}</span>
                </button>
              </div>

              {gifConvertError && (
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400 px-1">
                  {gifConvertError}
                </p>
              )}

              {savedGifsList.length > 0 && (
                <div data-testid="saved-gifs-section" className="space-y-1.5">
                  <p className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <Bookmark className="w-3.5 h-3.5 fill-current" />
                    <span>گیف‌های ذخیره‌شده ({toPersianDigits(savedGifsList.length)})</span>
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {savedGifsList.map((gif) => (
                      <div key={`saved-${gif.id}`} className="relative group">
                        <button
                          type="button"
                          onClick={() => handleSendGif(gif)}
                          aria-label={`ارسال گیف ذخیره‌شده ${gif.title}`}
                          className={`w-full p-2.5 rounded-xl bg-gradient-to-br ${gif.gradient} text-white text-center hover:opacity-95 transition-opacity cursor-pointer overflow-hidden`}
                        >
                          {gif.gifImageUrl ? (
                            <img
                              src={gif.gifImageUrl}
                              alt={gif.title}
                              className="w-full h-16 object-cover rounded-lg mb-1"
                            />
                          ) : (
                            <div className="text-xl">{gif.emoji}</div>
                          )}
                          <p className="text-xs font-bold mt-1 truncate">{gif.title}</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSaveGif(gif)}
                          aria-label={`حذف ${gif.title} از ذخیره‌شده‌ها`}
                          className="absolute top-1.5 left-1.5 w-6 h-6 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shadow-xs cursor-pointer"
                        >
                          <Bookmark className="w-3 h-3 fill-current" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  همه گیف‌های منتخب
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CURATED_GIFS.map((gif) => {
                    const saved = isGifSaved(savedMedia, gif);
                    return (
                      <div key={gif.id} className="relative">
                        <button
                          type="button"
                          onClick={() => handleSendGif(gif)}
                          aria-label={`ارسال گیف ${gif.title}`}
                          className={`w-full p-2.5 rounded-xl bg-gradient-to-br ${gif.gradient} text-white text-center hover:opacity-95 transition-opacity cursor-pointer overflow-hidden`}
                        >
                          {gif.gifImageUrl ? (
                            <img
                              src={gif.gifImageUrl}
                              alt={gif.title}
                              className="w-full h-16 object-cover rounded-lg mb-1"
                            />
                          ) : (
                            <div className="text-xl">{gif.emoji}</div>
                          )}
                          <p className="text-xs font-bold mt-1 truncate">{gif.title}</p>
                        </button>
                        <button
                          type="button"
                          data-testid={`gif-save-btn-${gif.id}`}
                          onClick={() => handleToggleSaveGif(gif)}
                          aria-label={saved ? `حذف گیف ${gif.title} از ذخیره‌شده` : `ذخیره گیف ${gif.title}`}
                          className={`absolute top-1.5 left-1.5 w-6 h-6 rounded-lg flex items-center justify-center shadow-xs cursor-pointer transition-colors ${
                            saved
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-black/35 hover:bg-black/55 text-white'
                          }`}
                        >
                          <Bookmark className={`w-3 h-3 ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Sticker Animator Studio (CSS Keyframes: Fire, Diamond, Aurora, Sparkle, Neon) */}
              <div
                data-testid="sticker-animator-studio"
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      انیمیشن‌ساز استیکر زنده
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="send-animated-sticker-btn"
                    disabled={Boolean(
                      (ANIMATED_STICKERS.find((s) => s.id === animatorStickerId)?.isPremium) && !isPremium
                    )}
                    onClick={() => {
                      const targetSticker =
                        ANIMATED_STICKERS.find((s) => s.id === animatorStickerId) ?? ANIMATED_STICKERS[0];
                      if (targetSticker) {
                        handleSendSticker(targetSticker, animatorEffect, animatorAnimation);
                      }
                    }}
                    className="min-h-[34px] px-3 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 disabled:opacity-45 disabled:cursor-not-allowed text-white dark:text-slate-950 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ارسال با افکت زنده</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-20 h-20 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                      <AnimatedSticker
                      stickerId={animatorStickerId}
                      animation={animatorAnimation}
                      effect={animatorEffect}
                      size="sm"
                      isPremium
                    />
                  </div>

                  <div className="flex-1 min-w-0 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        افکت زنده:
                      </span>
                      {STICKER_EFFECT_OPTIONS.map((fx) => {
                        const activeFx = animatorEffect === fx.id;
                        return (
                          <button
                            key={fx.id}
                            type="button"
                            data-testid={`sticker-effect-btn-${fx.id}`}
                            aria-pressed={activeFx}
                            onClick={() => setAnimatorEffect(fx.id)}
                            className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                              activeFx
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {fx.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        حرکت:
                      </span>
                      {STICKER_MOTION_OPTIONS.map((m) => {
                        const activeMotion = animatorAnimation === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            data-testid={`sticker-motion-btn-${m.id}`}
                            aria-pressed={activeMotion}
                            onClick={() => setAnimatorAnimation(m.id)}
                            className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              activeMotion
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticker Category Tabs (including Saved Stickers) */}
              <div
                role="tablist"
                aria-label="دسته‌بندی استیکرهای متحرک"
                data-testid="sticker-category-tabs"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={stickerCategory === 'saved'}
                  data-testid="sticker-cat-saved"
                  onClick={() => setStickerCategory('saved')}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer transition-colors ${
                    stickerCategory === 'saved'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5 fill-current" />
                  <span>ذخیره‌شده ({toPersianDigits(savedMedia.stickerIds.length)})</span>
                </button>
                {STICKER_CATEGORIES.map((cat) => {
                  const activeCat = stickerCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={activeCat}
                      data-testid={`sticker-cat-${cat.id}`}
                      onClick={() => setStickerCategory(cat.id)}
                      className={`min-h-[34px] px-3 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        activeCat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat.label}
                      {cat.id === 'premium' && !isPremium ? ' (بزودی...)' : ''}
                    </button>
                  );
                })}
              </div>

              {filteredStickers.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1">
                  <Bookmark className="w-5 h-5 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    هنوز استیکری در بخش ذخیره‌شده‌ها ذخیره نکرده‌اید.
                  </p>
                </div>
              ) : (
                <div
                  data-testid="sticker-picker-grid"
                  className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[240px] overflow-y-auto p-1"
                >
                  {filteredStickers.map((sticker) => {
                    const saved = isStickerSaved(savedMedia, sticker.id);
                    const lockedSticker = Boolean(sticker.isPremium && !isPremium);
                    return (
                      <div key={sticker.id} className="relative">
                        <button
                          type="button"
                          disabled={lockedSticker}
                          data-testid={`sticker-item-${sticker.id}`}
                          onClick={() => {
                            if (lockedSticker) return;
                            setAnimatorStickerId(sticker.id);
                            handleSendSticker(sticker, animatorEffect);
                          }}
                          aria-label={
                            lockedSticker
                              ? `استیکر پرمیوم قفل‌شده ${sticker.title}`
                              : `ارسال استیکر ${sticker.title}`
                          }
                          className={`relative w-full min-h-[104px] overflow-hidden p-2.5 rounded-2xl bg-gradient-to-br ${sticker.bgGradient} border border-slate-200/70 dark:border-slate-700/70 flex flex-col items-center justify-center gap-1.5 transition-colors ${
                            lockedSticker
                              ? 'opacity-50 cursor-not-allowed grayscale'
                              : 'hover:border-teal-500 cursor-pointer'
                          }`}
                        >
                          <AnimatedSticker
                            stickerId={sticker.id}
                            animation={sticker.animation}
                            effect={animatorEffect}
                            size="sm"
                            isPremium
                          />
                          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate w-full text-center">
                            {sticker.title}
                          </span>
                          {lockedSticker && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[9px] font-extrabold">
                              پرمیوم · بزودی...
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          data-testid={`sticker-save-btn-${sticker.id}`}
                          onClick={() => handleToggleSaveSticker(sticker.id)}
                          aria-label={saved ? `حذف استیکر ${sticker.title} از ذخیره‌شده` : `ذخیره استیکر ${sticker.title}`}
                          className={`absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-lg flex items-center justify-center shadow-xs cursor-pointer transition-colors ${
                            saved
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:bg-white'
                          }`}
                        >
                          <Bookmark className={`w-3 h-3 ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Live URL Link Preview Above Composer */}
      {composerLinkPreview && !isBanned && !chat.isPermanentlyBanned && chat.kind !== 'channel' && (
        <div
          data-testid="composer-link-preview"
          className="relative z-10 shrink-0 px-3 sm:px-4 py-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {composerLinkPreview.imageUrl && (
              <img
                src={composerLinkPreview.imageUrl}
                alt={composerLinkPreview.title}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-600 dark:text-teal-400">
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{composerLinkPreview.siteName}</span>
                <span dir="ltr" className="text-slate-400 font-medium truncate">
                  · {composerLinkPreview.domain}
                </span>
              </div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {composerLinkPreview.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {composerLinkPreview.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissedPreviewUrl(composerLinkPreview.url)}
            aria-label="حذف پیش‌نمایش لینک"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Anti-Phishing Shield Alert Above Composer */}
      {antiPhishingEnabled && !isBanned && !chat.isPermanentlyBanned && canComposeInChat && scanUrlForPhishing(text).suspicious && (
        <div
          data-testid="composer-phishing-alert"
          className="relative z-10 shrink-0 px-3 sm:px-4 py-2 bg-rose-50 dark:bg-rose-950/60 border-t border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>سپر ضد فیشینگ: {scanUrlForPhishing(text).reason}</span>
        </div>
      )}

      {/* Clean All Options Sheet ("همه گزینه‌ها") */}
      {showAllOptionsSheet && canComposeInChat && !isBanned && !chat.isPermanentlyBanned && (
        <div
          data-testid="composer-all-options-sheet"
          className="relative z-20 shrink-0 px-3 sm:px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <LayoutGrid className="w-4 h-4 text-teal-600" />
              <span>ابزارهای ارسال گفتگو</span>
            </span>
            <button
              type="button"
              onClick={() => setShowAllOptionsSheet(false)}
              aria-label="بستن همه گزینه‌ها"
              className="min-h-[30px] min-w-[30px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setShowGalleryAttachModal(true);
                setShowEmojiPicker(false);
                setShowAllOptionsSheet(false);
              }}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 flex items-center gap-2 text-xs font-bold cursor-pointer hover:opacity-90"
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span className="truncate">گالری و دوربین</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleOpenScheduleModal();
                setShowAllOptionsSheet(false);
              }}
              className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 flex items-center gap-2 text-xs font-bold cursor-pointer hover:opacity-90"
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">ارسال زمان‌بندی</span>
            </button>

            {(chat.kind === 'group' || isChannelPublisher) && (
              <button
                type="button"
                onClick={() => {
                  setShowPollCreator(true);
                  setShowAllOptionsSheet(false);
                }}
                className="p-2.5 rounded-xl bg-slate-950 dark:bg-white border border-slate-950 dark:border-white text-white dark:text-slate-950 flex items-center gap-2 text-xs font-bold cursor-pointer hover:opacity-90"
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span className="truncate">ایجاد نظرسنجی</span>
              </button>
            )}

            <button
              type="button"
              data-testid="all-options-send-file-btn"
              onClick={() => {
                setShowAllOptionsSheet(false);
                docFileInputRef.current?.click();
              }}
              className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200/70 dark:border-sky-800/60 text-sky-800 dark:text-sky-200 flex items-center gap-2 text-xs font-bold cursor-pointer hover:opacity-90"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span className="truncate">ارسال فایل (آهنگ، PDF، سند)</span>
            </button>
          </div>
        </div>
      )}

      {/* Offline Send Warning Banner Above Composer */}
      {offlineComposerNotice && (
        <div
          role="alert"
          data-testid="composer-offline-warning"
          className="relative z-10 shrink-0 px-3 sm:px-4 py-2 bg-amber-50 dark:bg-amber-950/70 border-t border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{offlineComposerNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setOfflineComposerNotice(null)}
            aria-label="بستن هشدار آفلاین"
            className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Message Composer */}
      <div
        className={`relative z-10 p-2.5 sm:p-3.5 shrink-0 ${
          isDefaultMidnightHeader
            ? 'bg-white/90 dark:bg-slate-950/92 backdrop-blur-xl border-t border-slate-200/80 dark:border-cyan-400/20 text-slate-900 dark:text-slate-100'
            : threadTemplate.composerShellClass
        }`}
      >
        {chat.isPermanentlyBanned ? (
          <div className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-b-2 border-rose-600 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-2 text-center">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              این حساب کاربری به دلیل تخلف برای همیشه پاک و مسدود شده است؛ امکان ارسال پیام وجود ندارد.
            </span>
          </div>
        ) : chat.isDeletedByUser ? (
          <div
            data-testid="chat-deleted-user-banner"
            className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-2 text-center"
          >
            <span>این کاربر حساب خود را حذف کرده است؛ امکان ارسال پیام وجود ندارد.</span>
          </div>
        ) : isBanned ? (
          <div className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 text-center">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>حساب شما به دلیل گزارش تخلف به مدت ۲۴ ساعت مسدود شده است و امکان ارسال پیام ندارید.</span>
          </div>
        ) : !canComposeInChat ? (
          <div className="h-11 flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-400">
            شما عضو این کانال هستید و فقط مدیران امکان ارسال پست دارند.
          </div>
        ) : isRecording ? (
          <div className="flex items-center justify-between gap-3 px-2 py-1">
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
              <Mic className="w-5 h-5 animate-pulse" />
              <span className="text-sm font-bold tabular-nums">
                در حال ضبط صدای استودیویی... ۰:{toPersianDigits(String(recordingSec).padStart(2, '0'))}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancelVoiceRecording}
                aria-label="لغو ضبط صدا"
                className="min-h-[42px] px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                لغو
              </button>
              <button
                type="button"
                onClick={handleStopAndSendVoice}
                aria-label="ارسال پیام صوتی"
                className="min-h-[42px] px-4 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>ارسال صدا</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              data-testid="composer-emoji-btn"
              onClick={() => {
                setShowEmojiPicker((v) => !v);
                setShowGalleryAttachModal(false);
                setShowAllOptionsSheet(false);
              }}
              aria-label="انتخاب شکلک، گیف و استیکر"
              title="کیبورد شکلک‌ها، گیف و استیکرهای متحرک"
              className={`min-h-[44px] min-w-[38px] sm:min-w-[42px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 ${
                showEmojiPicker
                  ? 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Smile className="w-5 h-5" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              ref={docFileInputRef}
              type="file"
              data-testid="composer-doc-file-input"
              accept=".apk,.zip,.rar,.pdf,.doc,.docx,.txt,.mp3,.wav,.ogg,application/*,audio/*"
              onChange={handleDocumentFileUpload}
              className="hidden"
            />
            <button
              type="button"
              data-testid="composer-attach-gallery-btn"
              onClick={() => {
                setShowEmojiPicker(false);
                setShowAllOptionsSheet(false);
                fileInputRef.current?.click();
              }}
              aria-label="باز کردن مستقیم گالری برای انتخاب عکس یا فیلم"
              title="پیوست عکس یا فیلم مستقیم از گالری"
              className="min-h-[44px] min-w-[38px] sm:min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            {!editingMsg && (
              <>
                <button
                  type="button"
                  data-testid="composer-all-options-btn"
                  onClick={() => {
                    setShowAllOptionsSheet((v) => !v);
                    setShowEmojiPicker(false);
                  }}
                  aria-label="همه گزینه‌ها"
                  title="همه گزینه‌ها (گالری، نظرسنجی، زمان‌بندی، فایل)"
                  className={`min-h-[44px] px-2.5 flex items-center justify-center gap-1 rounded-xl text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                    showAllOptionsSheet
                      ? 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span className="hidden md:inline">همه گزینه‌ها</span>
                </button>

                {(chat.kind === 'group' || isChannelPublisher) && (
                  <button
                    type="button"
                    data-testid="composer-poll-btn"
                    onClick={() => setShowPollCreator(true)}
                    aria-label="ایجاد نظرسنجی در گفتگو"
                    title="ساخت نظرسنجی"
                    className="hidden sm:flex min-h-[44px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <BarChart3 className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  data-testid="composer-schedule-btn"
                  onClick={handleOpenScheduleModal}
                  aria-label="زمان‌بندی ارسال پیام"
                  title="زمان‌بندی ارسال پیام"
                  className="hidden sm:flex min-h-[44px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Clock className="w-5 h-5" />
                </button>
              </>
            )}

            <input
              ref={composerInputRef}
              type="text"
              value={editingMsg ? editText : text}
              onChange={(e) =>
                editingMsg ? setEditText(e.target.value) : updateComposerText(e.target.value)
              }
              placeholder={editingMsg ? 'متن جدید پیام را بنویسید...' : 'پیام خود را بنویسید...'}
              aria-label={editingMsg ? 'متن ویرایش پیام' : 'متن پیام'}
              className={`flex-1 min-w-0 min-h-[44px] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                isDefaultMidnightHeader
                  ? 'bg-slate-100/95 dark:bg-slate-900/95 border border-slate-200 dark:border-cyan-400/25 text-slate-900 dark:text-white placeholder:text-slate-400 rounded-2xl'
                  : `text-slate-900 dark:text-slate-100 placeholder:text-slate-400 ${threadTemplate.composerInputClass}`
              }`}
            />

            {editingMsg ? (
              <button
                type="submit"
                disabled={!editText.trim()}
                aria-label="ذخیره ویرایش پیام"
                className={`min-h-[44px] min-w-[42px] px-3 rounded-xl ${bubbleTheme.sendBtnClass} disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shrink-0`}
              >
                <Check className="w-5 h-5" />
              </button>
            ) : text.trim() || selectedImage || selectedVideo ? (
              <button
                type="submit"
                aria-label="ارسال پیام"
                className={`min-h-[44px] min-w-[42px] px-3 rounded-xl ${bubbleTheme.sendBtnClass} shadow-[0_0_14px_rgba(34,211,238,0.28)] flex items-center justify-center transition-colors cursor-pointer shrink-0`}
              >
                <Send className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartVoiceRecording}
                aria-label="ضبط پیام صوتی"
                className={`min-h-[44px] min-w-[42px] flex items-center justify-center rounded-xl cursor-pointer shrink-0 ${
                  isDefaultMidnightHeader
                    ? 'bg-teal-600/15 dark:bg-cyan-500/20 text-teal-700 dark:text-cyan-300 border border-teal-500/25 dark:border-cyan-400/30 hover:bg-teal-600/25 dark:hover:bg-cyan-500/30'
                    : 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200'
                }`}
              >
                <Mic className="w-5 h-5" />
              </button>
            )}
          </form>
        )}
      </div>

      {/* Delete Single or Batch Messages Modal */}
      {(deleteTargetMsg || batchDeleteModalOpen) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-msg-title"
          data-testid="delete-message-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 id="delete-msg-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {batchDeleteModalOpen
                  ? `حذف دسته‌جمعی (${toPersianDigits(selectedMessageIds.size)} پیام)`
                  : 'حذف پیام'}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setDeleteTargetMsg(null);
                  setBatchDeleteModalOpen(false);
                }}
                aria-label="بستن"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {batchDeleteModalOpen
                ? 'آیا می‌خواهید پیام‌های انتخاب‌شده فقط برای خودتان حذف شوند یا برای هر دو طرف گفتگو؟'
                : 'آیا می‌خواهید این پیام فقط برای خودتان پاک شود یا برای هر دو طرف گفتگو؟'}
            </p>
            <div className="space-y-2">
              <button
                type="button"
                data-testid="confirm-delete-everyone-btn"
                onClick={() => {
                  if (batchDeleteModalOpen) {
                    const ids = Array.from(selectedMessageIds);
                    if (onBatchDeleteMessages) {
                      onBatchDeleteMessages(chat.id, ids, 'everyone');
                    } else {
                      ids.forEach((id) => onDeleteMessage(chat.id, id, 'everyone'));
                    }
                    setSelectedMessageIds(new Set());
                    setBatchDeleteModalOpen(false);
                  } else if (deleteTargetMsg) {
                    onDeleteMessage(chat.id, deleteTargetMsg.id, 'everyone');
                    setDeleteTargetMsg(null);
                  }
                }}
                className="w-full min-h-[44px] px-4 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
              >
                حذف برای همه (پاک شدن در هر دو چت)
              </button>
              <button
                type="button"
                data-testid="confirm-delete-me-btn"
                onClick={() => {
                  if (batchDeleteModalOpen) {
                    const ids = Array.from(selectedMessageIds);
                    if (onBatchDeleteMessages) {
                      onBatchDeleteMessages(chat.id, ids, 'me');
                    } else {
                      ids.forEach((id) => onDeleteMessage(chat.id, id, 'me'));
                    }
                    setSelectedMessageIds(new Set());
                    setBatchDeleteModalOpen(false);
                  } else if (deleteTargetMsg) {
                    onDeleteMessage(chat.id, deleteTargetMsg.id, 'me');
                    setDeleteTargetMsg(null);
                  }
                }}
                className="w-full min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                حذف برای من
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteTargetMsg(null);
                  setBatchDeleteModalOpen(false);
                }}
                className="w-full min-h-[40px] rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Violation Modal */}
      {reportTargetMsg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-msg-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 id="report-msg-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                گزارش تخلف به مدیر برنامه
              </h4>
              <button
                type="button"
                onClick={() => setReportTargetMsg(null)}
                aria-label="بستن"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              پیام انتخاب‌شده جهت بررسی تخلف و مسدودسازی ۲۴ ساعته به پنل مدیریت ارسال می‌شود.
            </p>
            <form onSubmit={handleConfirmReport} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {REPORT_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReportReason(r)}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      reportReason === r
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="توضیحات تکمیلی برای مدیر (اختیاری)..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
              >
                ثبت و ارسال گزارش
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Direct Chat Report Modal (from Chat Header Menu) */}
      {showChatReportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-report-title"
          data-testid="chat-report-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 id="chat-report-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                گزارش تخلف گفتگوی «{chat.title}»
              </h4>
              <button
                type="button"
                onClick={() => setShowChatReportModal(false)}
                aria-label="بستن"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              این گزارش جهت بررسی تخلف، کلاهبرداری یا مزاحمت به پنل مدیریت و مالک برنامه ارسال می‌شود.
            </p>
            <form onSubmit={handleConfirmChatReport} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {REPORT_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReportReason(r)}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      reportReason === r
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="توضیحات تکمیلی برای مدیر (اختیاری)..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                data-testid="chat-report-submit-btn"
                className="w-full min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
              >
                ثبت و ارسال گزارش تخلف
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Schedule Message Modal */}
      {showScheduleModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-msg-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <h4 id="schedule-msg-title" className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  زمان‌بندی ارسال پیام
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                aria-label="بستن مودال زمان‌بندی"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSchedule} className="space-y-3.5">
              <div>
                <label htmlFor="schedule-msg-text" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  متن پیام
                </label>
                <textarea
                  id="schedule-msg-text"
                  rows={3}
                  value={scheduleText}
                  onChange={(e) => {
                    setScheduleText(e.target.value);
                    if (scheduleError) setScheduleError('');
                  }}
                  placeholder="متن پیام مورد نظر برای ارسال در آینده..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  انتخاب سریع زمان
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => applySchedulePreset(5)}
                    className="min-h-[38px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  >
                    ۵ دقیقه دیگر
                  </button>
                  <button
                    type="button"
                    onClick={() => applySchedulePreset(15)}
                    className="min-h-[38px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  >
                    ۱۵ دقیقه دیگر
                  </button>
                  <button
                    type="button"
                    onClick={() => applySchedulePreset(60)}
                    className="min-h-[38px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  >
                    ۱ ساعت دیگر
                  </button>
                  <button
                    type="button"
                    onClick={() => applySchedulePreset(0, true)}
                    className="min-h-[38px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  >
                    فردا ۰۹:۰۰
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="schedule-msg-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    تاریخ ارسال
                  </label>
                  <input
                    id="schedule-msg-date"
                    type="date"
                    dir="ltr"
                    value={scheduleDate}
                    onChange={(e) => {
                      setScheduleDate(e.target.value);
                      if (scheduleError) setScheduleError('');
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="schedule-msg-time" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ساعت ارسال
                  </label>
                  <input
                    id="schedule-msg-time"
                    type="time"
                    dir="ltr"
                    value={scheduleTime}
                    onChange={(e) => {
                      setScheduleTime(e.target.value);
                      if (scheduleError) setScheduleError('');
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Repeat className="w-3.5 h-3.5 text-teal-600" />
                  <span>تکرار خودکار پیام (مثلاً هر روز در همین ساعت)</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'none', label: 'فقط یک‌بار' },
                      { id: 'daily', label: 'هر روز' },
                      { id: 'weekly', label: 'هر هفته' },
                      { id: 'monthly', label: 'هر ماه' },
                    ] as const
                  ).map((rec) => {
                    const active = scheduleRecurrence === rec.id;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        data-testid={`schedule-recurrence-${rec.id}`}
                        aria-pressed={active}
                        onClick={() => setScheduleRecurrence(rec.id)}
                        className={`min-h-[38px] px-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          active
                            ? 'border-slate-950 dark:border-white bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {rec.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {scheduleError && (
                <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {scheduleError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="min-h-[42px] px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Clock className="w-4 h-4" />
                  <span>ثبت زمان‌بندی ارسال</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Media Gallery Modal */}
      <MediaGalleryModal
        open={showMediaGallery}
        chat={chat}
        onClose={() => setShowMediaGallery(false)}
        onJumpToMessage={handleJumpToMessage}
      />

      {/* Auto-Opening Device Gallery & Media Picker Modal */}
      {showGalleryAttachModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="attach-gallery-title"
          data-testid="device-gallery-attach-modal"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-2xl max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4
                    id="attach-gallery-title"
                    className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100"
                  >
                    گالری رسانه‌ها و فایل‌های دستگاه
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    عکس یا فیلم را از گالری انتخاب کنید یا مستقیماً از حافظه گوشی/سیستم بارگذاری نمایید
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGalleryAttachModal(false)}
                aria-label="بستن گالری ارسال"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Upload Strip */}
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div role="tablist" aria-label="فیلتر گالری ارسال" className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'همه' },
                    { id: 'image', label: 'تصاویر' },
                    { id: 'video', label: 'ویدیوها' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={galleryAttachFilter === t.id}
                    onClick={() => setGalleryAttachFilter(t.id)}
                    className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      galleryAttachFilter === t.id
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] px-3.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>انتخاب از گالری دستگاه</span>
                </button>
                <button
                  type="button"
                  onClick={() => docFileInputRef.current?.click()}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-700 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>فایل‌ها (APK / PDF / ZIP)</span>
                </button>
              </div>
            </div>

            {/* Selectable Media Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {filteredGalleryPool.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <Paperclip className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    هنوز عکس یا فیلمی انتخاب نشده است
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
                  >
                    باز کردن گالری دستگاه
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredGalleryPool.map((item) => {
                  const thumb = item.mediaType === 'video' ? item.posterUrl || item.url : item.url;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`gallery-pick-${item.id}`}
                      onClick={() => {
                        if (item.mediaType === 'video') {
                          setSelectedVideo({
                            url: item.url,
                            posterUrl: item.posterUrl,
                            durationSec: item.durationSec ?? 18,
                            label: item.title,
                          });
                          setSelectedImage(null);
                        } else {
                          setSelectedImage(item.url);
                          setSelectedVideo(null);
                        }
                        setShowGalleryAttachModal(false);
                      }}
                      className="group relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-right hover:border-teal-500 hover:ring-2 hover:ring-teal-500/30 transition-all cursor-pointer"
                    >
                      <div className="aspect-4/3 relative overflow-hidden bg-slate-900">
                        {brokenAttachGalleryIds[item.id] ? (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-300 p-2">
                            {item.mediaType === 'video' ? (
                              <Film className="w-6 h-6 text-cyan-400" />
                            ) : (
                              <ImageIcon className="w-6 h-6 text-slate-400" />
                            )}
                            <span className="text-[10px] truncate max-w-full">{item.title}</span>
                          </div>
                        ) : item.mediaType === 'video' && !item.posterUrl ? (
                          <video
                            src={item.url.includes('#') ? item.url : `${item.url}#t=0.1`}
                            muted
                            playsInline
                            preload="metadata"
                            onError={() =>
                              setBrokenAttachGalleryIds((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className="w-full h-full object-cover bg-slate-900"
                          />
                        ) : (
                          <img
                            src={thumb}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenAttachGalleryIds((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        )}
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-bold">
                          {item.resolutionLabel}
                        </span>
                        {item.mediaType === 'video' && (
                          <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                            <span className="w-10 h-10 rounded-full bg-black/65 text-white flex items-center justify-center">
                              <Play className="w-4 h-4 translate-x-[-1px]" />
                            </span>
                            {item.durationSec && (
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold tabular-nums">
                                ۰:{toPersianDigits(String(item.durationSec).padStart(2, '0'))}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="p-2.5 bg-white dark:bg-slate-900">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.addedAt}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Photo Editor Before Sending */}
      <ImageEditorModal
        open={showImageEditor && Boolean(selectedImage)}
        imageUrl={selectedImage ?? ''}
        onClose={() => setShowImageEditor(false)}
        onSaveEditedImage={(editedDataUrl: string, filterLabel?: string) => {
          setSelectedImage(editedDataUrl);
          setSelectedImageFilterLabel(filterLabel ?? undefined);
          setShowImageEditor(false);
        }}
      />

      {/* Poll Creator Modal (Groups & Channel Admins) */}
      <PollCreatorModal
        open={showPollCreator}
        chatTitle={chat.title}
        creatorName={currentUserUsername ?? 'مدیر گفتگو'}
        onClose={() => setShowPollCreator(false)}
        onCreatePoll={(poll) => {
          if (!ensureNetworkOnlineForSend()) {
            setShowPollCreator(false);
            return;
          }
          onSendMessage(chat.id, {
            kind: 'poll',
            text: `نظرسنجی: ${poll.question}`,
            poll,
          });
          setShowPollCreator(false);
        }}
      />

      {/* Channel Post Comments Drawer */}
      {activeChannelCommentMsgId && onAddChannelComment && (() => {
        const targetPost = chat.messages.find((m) => m.id === activeChannelCommentMsgId);
        if (!targetPost) return null;
        const comments = targetPost.comments ?? [];
        const submitChannelComment = (e: React.FormEvent) => {
          e.preventDefault();
          const clean = channelCommentText.trim();
          if (!clean) return;
          onAddChannelComment(
            chat.id,
            targetPost.id,
            clean,
            channelCommentReplyTo
              ? {
                  parentCommentId: channelCommentReplyTo.parentCommentId,
                  replyToAuthorName: channelCommentReplyTo.authorName,
                }
              : undefined
          );
          setChannelCommentText('');
          setChannelCommentReplyTo(null);
        };
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="نظرات پست کانال"
            data-testid="channel-comments-modal"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4"
          >
            <div className="w-full sm:max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    نظرات پست کانال ({toPersianDigits(comments.length)})
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {targetPost.text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveChannelCommentMsgId(null)}
                  aria-label="بستن نظرات پست"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {comments.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    اولین نفری باشید که برای این پست کانال نظر می‌نویسد.
                  </p>
                ) : (
                  comments.map((cm) => (
                    <div
                      key={cm.id}
                      className={`p-3 rounded-2xl border space-y-1 ${
                        cm.parentCommentId
                          ? 'mr-5 bg-teal-50/40 dark:bg-teal-950/20 border-teal-200/70 dark:border-teal-800/50'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/70 dark:border-slate-700/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {cm.authorName}
                          {cm.replyToAuthorName && (
                            <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 mr-1.5">
                              در پاسخ به {cm.replyToAuthorName}
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400 tabular-nums">{cm.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        {cm.text}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setChannelCommentReplyTo({
                            parentCommentId: cm.id,
                            authorName: cm.authorName,
                          })
                        }
                        className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                      >
                        پاسخ
                      </button>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={submitChannelComment}
                className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-2 shrink-0"
              >
                {channelCommentReplyTo && (
                  <div className="flex items-center justify-between text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 px-2.5 py-1 rounded-lg">
                    <span>پاسخ به {channelCommentReplyTo.authorName}</span>
                    <button
                      type="button"
                      onClick={() => setChannelCommentReplyTo(null)}
                      className="text-slate-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={channelCommentText}
                    onChange={(e) => setChannelCommentText(e.target.value)}
                    placeholder="نظر خود را درباره این پست بنویسید..."
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={!channelCommentText.trim()}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold disabled:opacity-40 cursor-pointer hover:bg-slate-800 dark:hover:bg-slate-200"
                  >
                    ارسال
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </section>
  );
};
