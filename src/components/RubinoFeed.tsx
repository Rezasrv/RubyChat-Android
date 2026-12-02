import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Camera,
  Check,
  Download,
  Edit3,
  Film,
  Flag,
  Hash,
  Heart,
  Image as ImageIcon,
  Lock,
  MapPin,
  Menu,
  MessageSquare,
  MessageSquareOff,
  Plus,
  Search,
  Send,
  Share2,
  Shield,
  Trash2,
  Upload,
  User,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AppAccount,
  Chat,
  DeviceGalleryItem,
  DirectoryUser,
  PrivacyAudienceScope,
  ReportReason,
  RubinoActivityEvent,
  RubinoCategory,
  RubinoPost,
  Story,
  UserProfile,
} from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import { searchRubinoUsersById, type RubinoSearchFilter } from '../utils/searchLogic';
import { getThreadedComments } from '../utils/superAppLogic';
import { extractHashtags } from '../utils/vitrinLogic';
import {
  buildRubinoUserConnections,
  canViewRubinoPost,
  normalizeRubinoHandle,
  resolveRubinoProfileSummary,
} from '../utils/rubinoProfileLogic';
import {
  addProfilePhotos,
  normalizeAvatarGallery,
  removeProfilePhoto,
  selectProfilePhoto,
} from '../utils/avatarGalleryLogic';
import { Avatar } from './Avatar';
import { OptimizedImage, OptimizedVideo } from './OptimizedMedia';
import { PremiumBadge } from './PremiumBadge';
import { RubinoUserCardsGrid } from './RubinoUserCards';
import {
  compressImageFileToWebP,
  extractVideoMetadataAndPoster,
  uploadMediaDataUrlToServer,
  uploadMediaFileToServer,
} from '../utils/mediaUpload';
import { isAppOwner } from '../utils/moderationLogic';

interface RubinoFeedProps {
  posts: RubinoPost[];
  stories?: Story[];
  rubinoActivity?: RubinoActivityEvent[];
  profile: UserProfile;
  activeAccount: AppAccount;
  directoryUsers: DirectoryUser[];
  chats?: Chat[];
  deviceGalleryItems: DeviceGalleryItem[];
  externalViewedHandle?: string | null;
  onClearExternalViewedHandle?: () => void;
  isBanned?: boolean;
  onOpenStory?: (storyId: string) => void;
  onOpenAddStory?: () => void;
  onMarkActivityRead?: () => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (
    postId: string,
    text: string,
    replyMeta?: { parentCommentId?: string; replyToAuthorName?: string }
  ) => void;
  onSharePostToChat: (post: RubinoPost) => void;
  onAddDeviceGalleryItems?: (items: DeviceGalleryItem[]) => void;
  onCreatePost: (payload: {
    category?: Exclude<RubinoCategory, 'همه'>;
    location?: string;
    caption: string;
    hashtags?: string[];
    imageUrl: string;
    mediaType?: 'image' | 'video';
    videoUrl?: string;
    visibilityScope?: PrivacyAudienceScope;
  }) => void;
  onDeletePost?: (postId: string) => void;
  onToggleFollowUser: (userId: string) => void;
  onMessageDirectoryUser: (user: DirectoryUser) => { ok: boolean; error?: string };
  onUpdatePrivacy: (patch: {
    isPrivateRubino?: boolean;
    disableIncomingMessages?: boolean;
    rubinoAccountType?: 'personal' | 'shop' | 'creator';
    hidePostStats?: boolean;
    rubinoCommentScope?: PrivacyAudienceScope;
    rubinoStoryReplyScope?: PrivacyAudienceScope;
    rubinoTagScope?: PrivacyAudienceScope;
  }) => void;
  onUpdateRubinoProfile: (patch: {
    name: string;
    bio: string;
    avatarUrl?: string;
    avatarGallery?: string[];
  }) => void;
  onReportPost: (post: RubinoPost, reason: ReportReason, details?: string) => void;
}

const USER_FILTERS: { id: RubinoSearchFilter; label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'online', label: 'آنلاین' },
  { id: 'open_dm', label: 'پیام باز' },
  { id: 'following', label: 'دنبال‌شده‌ها' },
];

const REPORT_REASONS: ReportReason[] = ['محتوای مستهجن', 'هرزنامه (اسپم)', 'سایر موارد'];

export const RubinoFeed: React.FC<RubinoFeedProps> = ({
  posts,
  stories = [],
  rubinoActivity = [],
  profile,
  activeAccount,
  directoryUsers,
  chats = [],
  deviceGalleryItems: _deviceGalleryItems,
  externalViewedHandle,
  onClearExternalViewedHandle,
  isBanned = false,
  onOpenStory,
  onOpenAddStory,
  onMarkActivityRead,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onSharePostToChat,
  onAddDeviceGalleryItems,
  onCreatePost,
  onDeletePost,
  onToggleFollowUser,
  onMessageDirectoryUser,
  onUpdatePrivacy,
  onUpdateRubinoProfile,
  onReportPost,
}) => {
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [replyingToComment, setReplyingToComment] = useState<{
    postId: string;
    commentId: string;
    authorName: string;
  } | null>(null);
  const [likesModalPostId, setLikesModalPostId] = useState<string | null>(null);
  const [commentsModalPostId, setCommentsModalPostId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [heartBursts, setHeartBursts] = useState<Record<string, number>>({});

  const triggerLikeWithBurst = (post: RubinoPost, forceLikeOnly = false) => {
    const willBeLiked = forceLikeOnly ? true : !post.likedByMe;
    if (forceLikeOnly && post.likedByMe) {
      setHeartBursts((prev) => ({ ...prev, [post.id]: Date.now() }));
      return;
    }
    if (willBeLiked) {
      setHeartBursts((prev) => ({ ...prev, [post.id]: Date.now() }));
    }
    onToggleLike(post.id);
  };

  const [viewedRubinoHandle, setViewedRubinoHandle] = useState<string | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showPrivacyMenu, setShowPrivacyMenu] = useState(false);
  const [showRubinoEditModal, setShowRubinoEditModal] = useState(false);
  const [profileGridTab, setProfileGridTab] = useState<'posts' | 'saved'>('posts');
  const [avatarLightboxUrl, setAvatarLightboxUrl] = useState<string | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [connectionsModalTab, setConnectionsModalTab] = useState<'followers' | 'following' | null>(null);

  const [showExploreSearch, setShowExploreSearch] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [activityFilter, setActivityFilter] = useState<'all' | 'like' | 'comment'>('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userFilter, setUserFilter] = useState<RubinoSearchFilter>('all');
  const [dmError, setDmError] = useState<string | null>(null);

  const [reportTargetPost, setReportTargetPost] = useState<RubinoPost | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('محتوای مستهجن');
  const [reportDetails, setReportDetails] = useState('');
  const [reportToast, setReportToast] = useState<string | null>(null);

  // Fresh 2-Step Post Composer State (no preloaded history)
  const [createStep, setCreateStep] = useState<'pick' | 'details'>('pick');
  const [pickedMedia, setPickedMedia] = useState<DeviceGalleryItem | null>(null);
  const [postVisibilityScope, setPostVisibilityScope] =
    useState<PrivacyAudienceScope>('everyone');
  const [newCaption, setNewCaption] = useState('');
  const [newHashtags, setNewHashtags] = useState('');
  const [activeHashtagFilter, setActiveHashtagFilter] = useState('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [brokenGalleryIds, setBrokenGalleryIds] = useState<Record<string, boolean>>({});
  const [createPostError, setCreatePostError] = useState<string | null>(null);
  const galleryUploadRef = useRef<HTMLInputElement | null>(null);

  const activeRubinoAvatarUrl = profile.rubinoAvatarUrl ?? profile.avatarUrl;
  const rubinoAvatarGallery = useMemo(
    () =>
      normalizeAvatarGallery(
        profile.rubinoAvatarGallery ?? profile.avatarGallery,
        activeRubinoAvatarUrl
      ),
    [profile.rubinoAvatarGallery, profile.avatarGallery, activeRubinoAvatarUrl]
  );

  // Rubino Profile Editor state
  const [editRubinoName, setEditRubinoName] = useState(profile.name);
  const [editRubinoBio, setEditRubinoBio] = useState(profile.bio);
  const [editRubinoAvatarUrl, setEditRubinoAvatarUrl] = useState<string | undefined>(activeRubinoAvatarUrl);
  const [editRubinoAvatarGallery, setEditRubinoAvatarGallery] = useState<string[]>(() =>
    rubinoAvatarGallery
  );
  const [profileSaveToast, setProfileSaveToast] = useState<string | null>(null);
  const rubinoAvatarUploadRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (externalViewedHandle) {
      setViewedRubinoHandle(externalViewedHandle);
      setProfileGridTab('posts');
      setShowProfileMenu(false);
      setShowPrivacyMenu(false);
      onClearExternalViewedHandle?.();
    }
  }, [externalViewedHandle, onClearExternalViewedHandle]);

  useEffect(() => {
    if (showRubinoEditModal) {
      setEditRubinoName(profile.name);
      setEditRubinoBio(profile.bio);
      setEditRubinoAvatarUrl(activeRubinoAvatarUrl);
      setEditRubinoAvatarGallery(rubinoAvatarGallery);
    }
  }, [showRubinoEditModal, profile.name, profile.bio, activeRubinoAvatarUrl, rubinoAvatarGallery]);

  const viewerVisibilityContext = useMemo(
    () => ({
      viewerHandle: profile.username,
      isOwner: isAppOwner(profile),
      directoryUsers,
      chats,
    }),
    [profile, directoryUsers, chats]
  );

  const visiblePosts = useMemo(
    () => posts.filter((p) => canViewRubinoPost(p, viewerVisibilityContext)),
    [posts, viewerVisibilityContext]
  );

  const displayedPosts = useMemo(() => {
    if (!activeHashtagFilter.trim()) return visiblePosts;
    const targetTag = activeHashtagFilter.trim().toLowerCase();
    return visiblePosts.filter((p) => {
      const postTags =
        p.hashtags && p.hashtags.length > 0 ? p.hashtags : extractHashtags(p.caption);
      return postTags.some((t) => t.toLowerCase() === targetTag);
    });
  }, [visiblePosts, activeHashtagFilter]);

  const viewedSummary = useMemo(() => {
    if (!viewedRubinoHandle) return null;
    return resolveRubinoProfileSummary(viewedRubinoHandle, {
      profile,
      activeAccount,
      directoryUsers,
      posts: visiblePosts,
    });
  }, [viewedRubinoHandle, profile, activeAccount, directoryUsers, visiblePosts]);

  const savedPosts = useMemo(() => visiblePosts.filter((p) => p.savedByMe), [visiblePosts]);

  const followedUsersList = useMemo(
    () => directoryUsers.filter((u) => u.isFollowing),
    [directoryUsers]
  );

  const viewedConnections = useMemo(() => {
    if (!viewedSummary) return null;
    return buildRubinoUserConnections(viewedSummary, {
      directoryUsers,
      activeAccount,
    });
  }, [viewedSummary, directoryUsers, activeAccount]);

  const followedCount = useMemo(
    () => followedUsersList.length + activeAccount.followingCount,
    [followedUsersList.length, activeAccount.followingCount]
  );

  const searchedUsers = useMemo(() => {
    if (!userSearchQuery.trim() && userFilter === 'all') return [];
    return searchRubinoUsersById(directoryUsers, userSearchQuery, userFilter);
  }, [directoryUsers, userSearchQuery, userFilter]);

  const handleOpenGalleryPostModal = () => {
    setPickedMedia(null);
    setCreateStep('pick');
    setPostVisibilityScope('everyone');
    setNewCaption('');
    setNewHashtags('');
    setCreatePostError(null);
    setShowCreateModal(true);
  };

  const handleGalleryDeviceFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name);
    e.target.value = '';
    setCreatePostError(null);
    if (isVideo) {
      const itemId = `gal-rubino-${Date.now()}`;
      const blobUrl = URL.createObjectURL(file);
      const baseItem: DeviceGalleryItem = {
        id: itemId,
        mediaType: 'video',
        title: file.name.replace(/\.[^.]+$/, '') || 'ویدیو انتخاب‌شده',
        url: blobUrl,
        durationSec: 15,
        resolutionLabel: 'HD',
        addedAt: 'هم‌اکنون',
      };
      onAddDeviceGalleryItems?.([baseItem]);
      setPickedMedia(baseItem);

      void extractVideoMetadataAndPoster(file).then((meta) => {
        setPickedMedia((curr) =>
          curr?.id === itemId
            ? {
                ...curr,
                posterUrl: meta.posterUrl ?? curr.posterUrl,
                durationSec: meta.durationSec ?? curr.durationSec,
              }
            : curr
        );
      });

      void uploadMediaFileToServer(file, file.type || 'video/mp4')
        .then((serverUrl) => {
          if (!serverUrl) return;
          const updated: DeviceGalleryItem = { ...baseItem, url: serverUrl };
          onAddDeviceGalleryItems?.([updated]);
          setPickedMedia((curr) =>
            curr?.id === itemId ? { ...curr, url: serverUrl } : curr
          );
        })
        .catch(() => {});
      return;
    }

    void compressImageFileToWebP(file).then(async (compressed) => {
      const uploadedUrl = await uploadMediaDataUrlToServer(compressed.dataUrl).catch(
        () => compressed.dataUrl
      );
      const newItem: DeviceGalleryItem = {
        id: `gal-rubino-${Date.now()}`,
        mediaType: 'image',
        title: file.name.replace(/\.[^.]+$/, '') || 'تصویر انتخاب‌شده',
        url: uploadedUrl || compressed.dataUrl,
        resolutionLabel:
          compressed.width > 0
            ? `${compressed.width}×${compressed.height} WebP`
            : 'WebP 8K',
        addedAt: compressed.optimizationLabel || 'هم‌اکنون',
      };
      onAddDeviceGalleryItems?.([newItem]);
      setPickedMedia(newItem);
    });
  };

  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;
    void Promise.all(
      files.map((file) =>
        compressImageFileToWebP(file)
          .then((res) => res.dataUrl)
          .catch(() => null)
      )
    ).then((results) => {
      const validUrls = results.filter((u): u is string => Boolean(u));
      if (validUrls.length === 0) return;
      const merged = addProfilePhotos(editRubinoAvatarGallery, editRubinoAvatarUrl, validUrls);
      setEditRubinoAvatarUrl(merged.avatarUrl);
      setEditRubinoAvatarGallery(merged.avatarGallery);
    });
  };

  const handleSaveRubinoProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRubinoName.trim()) return;
    onUpdateRubinoProfile({
      name: editRubinoName.trim(),
      bio: editRubinoBio.trim(),
      avatarUrl: editRubinoAvatarUrl,
      avatarGallery: editRubinoAvatarGallery,
    });
    setShowRubinoEditModal(false);
    setProfileSaveToast('پروفایل روبینو با موفقیت به‌روزرسانی شد.');
    window.setTimeout(() => setProfileSaveToast(null), 3500);
  };

  const handleCommentSubmit = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (isBanned) return;
    const text = (commentInputs[postId] ?? '').trim();
    if (!text) return;
    const activeReply =
      replyingToComment && replyingToComment.postId === postId
        ? {
            parentCommentId: replyingToComment.commentId,
            replyToAuthorName: replyingToComment.authorName,
          }
        : undefined;
    onAddComment(postId, text, activeReply);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    if (activeReply) setReplyingToComment(null);
  };

  const handleCreatePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBanned || !pickedMedia) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setCreatePostError('اتصال اینترنت برقرار نیست. برای انتشار پست در روبینو آنلاین شوید.');
      return;
    }
    setCreatePostError(null);
    const cleanCaption = newCaption.trim();
    const normalizedInputTags = newHashtags
      .split(/[\s,،]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .join(' ');
    const mergedTags = extractHashtags(`${cleanCaption} ${normalizedInputTags}`);
    onCreatePost({
      caption: cleanCaption,
      hashtags: mergedTags,
      visibilityScope: postVisibilityScope,
      mediaType: pickedMedia.mediaType,
      imageUrl:
        pickedMedia.mediaType === 'video'
          ? pickedMedia.posterUrl || ''
          : pickedMedia.url,
      videoUrl: pickedMedia.mediaType === 'video' ? pickedMedia.url : undefined,
    });
    setPickedMedia(null);
    setCreateStep('pick');
    setNewCaption('');
    setNewHashtags('');
    setShowCreateModal(false);
  };

  const handleConfirmReportPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTargetPost) return;
    onReportPost(reportTargetPost, reportReason, reportDetails);
    setReportTargetPost(null);
    setReportDetails('');
    setReportToast('گزارش پست برای بررسی به پنل مدیر ارسال شد.');
    window.setTimeout(() => setReportToast(null), 4000);
  };

  const openUserRubinoProfile = (handle: string) => {
    setViewedRubinoHandle(handle);
    setShowProfileMenu(false);
    setShowPrivacyMenu(false);
    setProfileGridTab('posts');
    setDmError(null);
  };

  return (
    <div className="relative flex-1 h-full overflow-y-auto bg-white dark:bg-slate-950 pb-28 lg:pb-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-6">
        {viewedSummary ? (
          /* Rubino Profile Page (Own or Any Post Author / Contact) */
          <div className="space-y-5">
            {/* Top Profile Navigation & Row-by-Row Menu */}
            <div className="relative flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setViewedRubinoHandle(null);
                  setShowProfileMenu(false);
                  setShowPrivacyMenu(false);
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>بازگشت به روبینو</span>
              </button>

              {viewedSummary.isMe && (
                <div className="relative">
                  <button
                    type="button"
                    data-testid="rubino-profile-menu-btn"
                    onClick={() => setShowProfileMenu((v) => !v)}
                    aria-expanded={showProfileMenu}
                    aria-label="منوی صفحه روبینو"
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                      showProfileMenu
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Menu className="w-4 h-4" />
                    <span>منو</span>
                  </button>

                  {/* Row-by-Row Top Menu Dropdown */}
                  {showProfileMenu && (
                    <div
                      data-testid="rubino-profile-menu-dropdown"
                      role="menu"
                      className="absolute left-0 top-13 z-30 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="rubino-menu-edit-profile"
                        onClick={() => {
                          setShowProfileMenu(false);
                          setShowRubinoEditModal(true);
                        }}
                        className="w-full px-4 py-3.5 text-right flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                          <Edit3 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                            ویرایش پروفایل روبینو
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            تغییر عکس پروفایل، نام و بیوگرافی
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        data-testid="rubino-menu-privacy"
                        onClick={() => {
                          setShowProfileMenu(false);
                          setShowPrivacyMenu((v) => !v);
                        }}
                        className="w-full px-4 py-3.5 text-right flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                          <Shield className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                            حریم خصوصی روبینو
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            صفحه شخصی و کنترل پیام‌های ورودی
                          </p>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {profileSaveToast && (
              <div
                role="status"
                className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{profileSaveToast}</span>
              </div>
            )}

            {/* Sleek Next-Gen Glass Profile Hero Card (No Birthdate Chip) */}
            <section
              data-testid={viewedSummary.isMe ? 'rubino-my-profile-card' : 'rubino-user-profile-card'}
              className="rounded-[28px] bg-white dark:bg-slate-900/95 border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-[0_20px_50px_-18px_rgba(15,23,42,0.18)]"
            >
              <div className="h-28 sm:h-36 relative overflow-hidden bg-gradient-to-l from-cyan-500 via-sky-600 to-indigo-700 px-5 py-3.5 flex items-start justify-between">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-white/15 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 right-10 w-40 h-40 rounded-full bg-teal-300/20 blur-2xl"
                />
                <span className="relative z-10 text-[11px] font-black text-white bg-slate-950/35 backdrop-blur-md border border-white/15 px-3 py-1 rounded-xl">
                  {viewedSummary.isMe ? 'صفحه روبینو من' : 'پروفایل روبینو'}
                </span>
                {viewedSummary.isPrivate && (
                  <span className="relative z-10 text-[11px] font-bold text-amber-100 bg-slate-950/35 backdrop-blur-md border border-white/15 px-3 py-1 rounded-xl flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>صفحه خصوصی</span>
                  </span>
                )}
              </div>

              <div className="relative z-10 px-5 sm:px-7 pt-3 pb-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <button
                      type="button"
                      data-testid="rubino-profile-avatar-btn"
                      onClick={() => {
                        setLightboxZoom(1);
                        setAvatarLightboxUrl(viewedSummary.avatarUrl ?? '');
                      }}
                      aria-label="مشاهده تصویر بزرگ پروفایل"
                      className="relative z-10 -mt-14 sm:-mt-16 ring-4 ring-white dark:ring-slate-900 rounded-full w-fit shrink-0 bg-white dark:bg-slate-900 cursor-pointer hover:scale-[1.03] transition-transform shadow-xl"
                    >
                      <Avatar
                        initials={viewedSummary.avatarInitials}
                        bgClass={viewedSummary.avatarBg}
                        imageUrl={viewedSummary.avatarUrl}
                        size="lg"
                        isOnline={viewedSummary.isOnline}
                      />
                    </button>
                    <div className="pb-0.5 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                          {viewedSummary.name}
                        </h2>
                        {viewedSummary.isMe && profile.isPremium ? (
                          <PremiumBadge icon={profile.premiumBadgeIcon} size="md" />
                        ) : (
                          viewedSummary.isVerified && (
                            <BadgeCheck className="w-5 h-5 text-sky-500 shrink-0" aria-label="حساب تاییدشده" />
                          )
                        )}
                      </div>
                      <p dir="ltr" className="text-xs font-bold text-sky-600 dark:text-sky-400 text-right">
                        {viewedSummary.username}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                        {viewedSummary.bio}
                      </p>
                    </div>
                  </div>

                  {/* Unified Glass Metrics Ribbon (Post Count / Followers / Following) */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-2.5 text-center sm:min-w-[290px]">
                    <button
                      type="button"
                      onClick={() => setProfileGridTab('posts')}
                      className="py-2.5 px-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/75 border border-slate-200/80 dark:border-white/10 hover:border-sky-400 transition-colors cursor-pointer"
                    >
                      <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white tabular-nums">
                        {toPersianDigits(viewedSummary.postsCount)}
                      </p>
                      <p className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">پست ارسالی</p>
                    </button>

                    <button
                      type="button"
                      data-testid="rubino-followers-stat-btn"
                      onClick={() => setConnectionsModalTab('followers')}
                      className="py-2.5 px-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/75 border border-slate-200/80 dark:border-white/10 hover:border-sky-400 transition-colors cursor-pointer"
                    >
                      <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white tabular-nums">
                        {toPersianDigits(viewedSummary.followersCount.toLocaleString('en-US'))}
                      </p>
                      <p className="text-[10.5px] font-bold text-sky-600 dark:text-sky-400">
                        دنبال‌کننده
                      </p>
                    </button>

                    <button
                      type="button"
                      data-testid="rubino-following-stat-btn"
                      onClick={() => setConnectionsModalTab('following')}
                      className="py-2.5 px-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/75 border border-slate-200/80 dark:border-white/10 hover:border-sky-400 transition-colors cursor-pointer"
                    >
                      <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white tabular-nums">
                        {toPersianDigits(
                          (viewedSummary.isMe ? followedCount : viewedSummary.followingCount).toLocaleString('en-US')
                        )}
                      </p>
                      <p className="text-[10.5px] font-bold text-sky-600 dark:text-sky-400">
                        دنبال‌شونده
                      </p>
                    </button>
                  </div>
                </div>

                {/* Follow / Close Friend / Message Actions when viewing another user */}
                {!viewedSummary.isMe && viewedSummary.directoryUser && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {viewedSummary.directoryUser.isDeletedByUser ? (
                      <div className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold">
                        این کاربر حذف شده
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onToggleFollowUser(viewedSummary.directoryUser!.id)}
                          className={`min-h-[42px] px-5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                            viewedSummary.directoryUser.isFollowing
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                              : 'bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200'
                          }`}
                        >
                          {viewedSummary.directoryUser.isFollowing ? 'دنبال می‌کنید ✓' : 'دنبال کردن'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = onMessageDirectoryUser(viewedSummary.directoryUser!);
                            if (!res.ok) {
                              setDmError(res.error ?? 'امکان ارسال پیام وجود ندارد.');
                            }
                          }}
                          className="min-h-[42px] px-5 rounded-xl border border-teal-600 text-teal-700 dark:text-teal-300 text-xs font-extrabold hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer"
                        >
                          ارسال پیام مستقیم
                        </button>
                      </>
                    )}
                    {dmError && (
                      <p role="alert" className="w-full text-xs font-semibold text-rose-600 dark:text-rose-400">
                        {dmError}
                      </p>
                    )}
                  </div>
                )}

                {/* Privacy Drawer for Own Profile (opened via Top Menu -> حریم خصوصی روبینو) */}
                {viewedSummary.isMe && showPrivacyMenu && (
                  <div
                    data-testid="rubino-privacy-drawer"
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>تنظیمات حریم خصوصی صفحه روبینو</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowPrivacyMenu(false)}
                        aria-label="بستن تنظیمات حریم خصوصی"
                        className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <div className="flex items-center gap-2.5">
                        <Lock className="w-4 h-4 text-slate-500" />
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            شخصی کردن صفحه (حساب خصوصی)
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            فقط دنبال‌کنندگان تاییدشده امکان مشاهده پست‌های شما را دارند
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={profile.isPrivateRubino}
                        aria-label="تغییر وضعیت صفحه خصوصی"
                        onClick={() => onUpdatePrivacy({ isPrivateRubino: !profile.isPrivateRubino })}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                          profile.isPrivateRubino
                            ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {profile.isPrivateRubino ? 'شخصی (فعال)' : 'عمومی'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1 border-t border-slate-200 dark:border-slate-700 pt-3">
                      <div className="flex items-center gap-2.5">
                        <MessageSquareOff className="w-4 h-4 text-slate-500" />
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            غیرفعال‌سازی پیام‌های مستقیم
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            هیچ کاربری از طریق جستجوی آیدی نتواند به شما پیام ارسال کند
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={profile.disableIncomingMessages}
                        aria-label="غیرفعال‌سازی دریافت پیام"
                        onClick={() =>
                          onUpdatePrivacy({
                            disableIncomingMessages: !profile.disableIncomingMessages,
                          })
                        }
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                          profile.disableIncomingMessages
                            ? 'bg-rose-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {profile.disableIncomingMessages ? 'پیام‌ها مسدود' : 'دریافت آزاد'}
                      </button>
                    </div>

                    {/* Video 3: Account Type Selector (شخصی / فروشگاه / تولید محتوا) */}
                    <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            نوع صفحه روبینو
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            تغییر نوع حساب بین صفحه شخصی، فروشگاه آنلاین و تولیدکننده محتوا
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'personal', label: 'شخصی' },
                            { id: 'shop', label: 'فروشگاه' },
                            { id: 'creator', label: 'تولید محتوا' },
                          ] as const
                        ).map((acctType) => {
                          const active = (profile.rubinoAccountType ?? 'personal') === acctType.id;
                          return (
                            <button
                              key={acctType.id}
                              type="button"
                              data-testid={`rubino-account-type-${acctType.id}`}
                              onClick={() => onUpdatePrivacy({ rubinoAccountType: acctType.id })}
                              className={`min-h-[36px] rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                                active
                                  ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-xs'
                                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {acctType.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Video 3: Page Privacy Scopes (نظرات، پاسخ استوری، تگ‌ها) */}
                    <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2.5">
                      <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                        محدودیت تعامل کاربران در صفحه
                      </p>
                      {(
                        [
                          {
                            key: 'rubinoCommentScope' as const,
                            label: 'چه کسانی می‌توانند نظر بنویسند',
                            value: profile.rubinoCommentScope ?? 'everyone',
                          },
                          {
                            key: 'rubinoStoryReplyScope' as const,
                            label: 'چه کسانی می‌توانند به استوری پاسخ دهند',
                            value: profile.rubinoStoryReplyScope ?? 'everyone',
                          },
                          {
                            key: 'rubinoTagScope' as const,
                            label: 'چه کسانی می‌توانند شما را تگ کنند',
                            value: profile.rubinoTagScope ?? 'contacts',
                          },
                        ]
                      ).map((row) => (
                        <div
                          key={row.key}
                          className="flex flex-wrap items-center justify-between gap-2 bg-white/70 dark:bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700/60"
                        >
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            {row.label}
                          </span>
                          <div className="flex items-center gap-1">
                            {(
                              [
                                { id: 'everyone', label: 'همه' },
                                { id: 'contacts', label: 'مخاطبین' },
                                { id: 'nobody', label: 'هیچ‌کس' },
                              ] as const
                            ).map((scopeOpt) => (
                              <button
                                key={scopeOpt.id}
                                type="button"
                                data-testid={`rubino-scope-${row.key}-${scopeOpt.id}`}
                                onClick={() => onUpdatePrivacy({ [row.key]: scopeOpt.id })}
                                className={`min-h-[28px] px-2.5 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                                  row.value === scopeOpt.id
                                    ? 'bg-sky-600 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {scopeOpt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Video 3: Hide Post Stats Toggle */}
                    <div className="flex items-center justify-between gap-3 py-1 border-t border-slate-200 dark:border-slate-700 pt-3">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          پنهان کردن آمار و تعداد لایک پست‌ها
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          مخفی‌سازی شمارنده لایک و بازدید روی پست‌های صفحه شما
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        data-testid="rubino-hide-stats-toggle"
                        aria-checked={Boolean(profile.hidePostStats)}
                        aria-label="پنهان کردن آمار و تعداد لایک پست‌ها"
                        onClick={() => onUpdatePrivacy({ hidePostStats: !profile.hidePostStats })}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                          profile.hidePostStats
                            ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {profile.hidePostStats ? 'مخفی (فعال)' : 'نمایش آمار'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Posts Grid */}
            <section className="space-y-4">
              <div role="tablist" aria-label="بخش‌های پروفایل روبینو" className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  role="tab"
                  aria-selected={profileGridTab === 'posts'}
                  onClick={() => setProfileGridTab('posts')}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                    profileGridTab === 'posts'
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>
                    {viewedSummary.isMe ? 'پست‌های من' : 'پست‌ها'} ({toPersianDigits(viewedSummary.postsCount)})
                  </span>
                </button>
                {viewedSummary.isMe && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={profileGridTab === 'saved'}
                    onClick={() => setProfileGridTab('saved')}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                      profileGridTab === 'saved'
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>ذخیره‌شده‌ها ({toPersianDigits(savedPosts.length)})</span>
                  </button>
                )}
              </div>

              {(() => {
                const list =
                  viewedSummary.isMe && profileGridTab === 'saved'
                    ? savedPosts
                    : viewedSummary.posts;

                if (
                  !viewedSummary.isMe &&
                  viewedSummary.isPrivate &&
                  !viewedSummary.directoryUser?.isFollowing
                ) {
                  return (
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
                      <Lock className="w-8 h-8 text-amber-500 mx-auto" />
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        این صفحه روبینو خصوصی است
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        برای مشاهده پست‌های این کاربر، ابتدا او را دنبال کنید.
                      </p>
                    </div>
                  );
                }

                if (list.length === 0) {
                  return (
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
                      {viewedSummary.isMe && profileGridTab === 'saved'
                        ? 'هنوز پستی را ذخیره نکرده‌اید.'
                        : 'هنوز پستی در این صفحه روبینو منتشر نشده است.'}
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {list.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
                      >
                        <div className="relative aspect-4/3 bg-slate-100 dark:bg-slate-800">
                          {p.mediaType === 'video' && p.videoUrl ? (
                            <OptimizedVideo
                              src={p.videoUrl}
                              poster={p.imageUrl}
                              controls
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <OptimizedImage
                              src={p.imageUrl}
                              alt={p.caption}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="p-3 space-y-1.5">
                          <p className="text-xs text-slate-800 dark:text-slate-200 line-clamp-2">
                            {p.caption}
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>{p.createdAt}</span>
                            <span className="tabular-nums">
                              {toPersianDigits(p.likesCount)} پسند
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>
          </div>
        ) : (
          /* Brand-New Editorial Rubino UI (No filter clutter, clean studio bar & stream) */
          <>
            {/* New Minimalist Rubino Studio Top Bar */}
            <header className="pb-4 border-b border-slate-200/80 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    data-testid="rubino-header-camera-btn"
                    disabled={isBanned}
                    onClick={handleOpenGalleryPostModal}
                    aria-label="ثبت پست با دوربین یا گالری"
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  <div>
                    <span
                      dir="ltr"
                      className="block text-xl font-black tracking-tight text-slate-950 dark:text-white select-none leading-none"
                    >
                      Rubino
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      رویدادها و لحظه‌های اشتراکی
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="rubino-search-toggle-btn"
                    onClick={() => setShowExploreSearch((v) => !v)}
                    aria-label="جستجوی آیدی در روبینو"
                    aria-pressed={showExploreSearch}
                    className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-2xl transition-colors cursor-pointer ${
                      showExploreSearch
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Search className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    data-testid="rubino-activity-btn"
                    onClick={() => {
                      setShowActivityModal(true);
                      onMarkActivityRead?.();
                    }}
                    aria-label="رویدادها و لایک‌ها و دیدگاه‌ها"
                    title="رویدادها و فعالیت‌ها"
                    className="relative min-h-[42px] min-w-[42px] flex items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Heart className="w-5 h-5" />
                    {rubinoActivity.some((a) => !a.isRead) && (
                      <span
                        data-testid="rubino-activity-unread-badge"
                        className="absolute top-1 left-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center tabular-nums"
                      >
                        {toPersianDigits(rubinoActivity.filter((a) => !a.isRead).length)}
                      </span>
                    )}
                  </button>

                  {/* Person Icon at Top -> Enter Own Rubino Profile */}
                  <button
                    type="button"
                    data-testid="rubino-my-profile-btn"
                    onClick={() => openUserRubinoProfile(profile.username)}
                    aria-label="صفحه روبینو من"
                    title="صفحه روبینو من"
                    className="min-h-[42px] min-w-[42px] w-[42px] h-[42px] rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center hover:opacity-90 transition-opacity shrink-0 cursor-pointer overflow-hidden"
                  >
                    {activeRubinoAvatarUrl ? (
                      <img
                        src={activeRubinoAvatarUrl}
                        alt={profile.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {(showExploreSearch || userSearchQuery.trim().length > 0 || userFilter !== 'all') && (
                <div className="pt-2 space-y-2.5">
                  <div className="relative flex items-center">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
                    <input
                      type="search"
                      dir="auto"
                      value={userSearchQuery}
                      onChange={(e) => {
                        setUserSearchQuery(e.target.value);
                        setDmError(null);
                      }}
                      placeholder="جستجوی @آیدی در روبینو..."
                      aria-label="جستجوی کاربر با آیدی در روبینو"
                      className="w-full min-h-[42px] pr-10 pl-9 rounded-2xl bg-slate-100 dark:bg-slate-900 text-xs sm:text-sm text-right text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-white"
                    />
                    {userSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setUserSearchQuery('')}
                        aria-label="پاک کردن جستجوی آیدی"
                        className="absolute left-2 min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {USER_FILTERS.map((uf) => (
                      <button
                        key={uf.id}
                        type="button"
                        onClick={() => setUserFilter(uf.id)}
                        className={`min-h-[32px] px-3 rounded-xl text-[11px] font-semibold cursor-pointer ${
                          userFilter === uf.id
                            ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        {uf.label}
                      </button>
                    ))}
                  </div>

                  {dmError && (
                    <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {dmError}
                    </p>
                  )}

                  {(userSearchQuery.trim() || userFilter !== 'all') && (
                    <RubinoUserCardsGrid
                      users={searchedUsers}
                      onToggleFollow={onToggleFollowUser}
                      onMessageUser={onMessageDirectoryUser}
                      onOpenUserProfile={(handle) => {
                        setShowExploreSearch(false);
                        openUserRubinoProfile(handle);
                      }}
                      onError={setDmError}
                    />
                  )}
                </div>
              )}
            </header>

            {/* Clean Edge-to-Edge Story Strip (Zero Filter Clutter) */}
            {(() => {
              const isStoryOwnedByMe = (st: Story) =>
                Boolean(st.isMe) ||
                st.authorId === 'me' ||
                st.authorId === activeAccount.id ||
                st.authorName === 'استوری شما' ||
                st.authorName === 'استوری من' ||
                st.authorName === profile.name;

              const ownStories = stories.filter(isStoryOwnedByMe);
              const latestOwnStory = ownStories.reduce<Story | null>((best, curr) => {
                if (!best) return curr;
                return (curr.createdAtMs ?? 0) >= (best.createdAtMs ?? 0) ? curr : best;
              }, null);

              const seenAuthors = new Set<string>();
              const otherStories: Story[] = [];
              for (const st of stories) {
                if (isStoryOwnedByMe(st)) continue;
                const authorKey = (st.authorId || st.authorName).trim().toLowerCase();
                if (seenAuthors.has(authorKey)) continue;
                seenAuthors.add(authorKey);
                otherStories.push(st);
              }

              return (
                <section
                  data-testid="rubino-story-strip"
                  aria-label="استوری‌های روبینو"
                  className="pb-4 border-b border-slate-100 dark:border-slate-900"
                >
                  <div className="overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-4 min-w-max py-1">
                      <div
                        data-testid="rubino-my-story-slot"
                        className="relative flex flex-col items-center gap-1.5 w-16 shrink-0"
                      >
                        <button
                          type="button"
                          data-testid={latestOwnStory ? `rubino-story-item-${latestOwnStory.id}` : undefined}
                          onClick={() =>
                            latestOwnStory ? onOpenStory?.(latestOwnStory.id) : onOpenAddStory?.()
                          }
                          aria-label={latestOwnStory ? 'مشاهده استوری شما' : 'ثبت استوری شما'}
                          className="flex flex-col items-center gap-1.5 w-16 cursor-pointer group"
                        >
                          <div
                            className={`p-0.5 rounded-full ${
                              latestOwnStory
                                ? latestOwnStory.viewed
                                  ? 'bg-slate-300 dark:bg-slate-700'
                                  : 'bg-gradient-to-tr from-teal-500 via-sky-500 to-indigo-500'
                                : 'bg-transparent'
                            }`}
                          >
                            <div className="p-0.5 rounded-full bg-white dark:bg-slate-950">
                              <Avatar
                                initials={profile.avatarInitials}
                                bgClass={activeAccount.avatarBg || 'bg-teal-600'}
                                imageUrl={activeRubinoAvatarUrl}
                                size="md"
                              />
                            </div>
                          </div>
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate w-full text-center">
                            استوری شما
                          </span>
                        </button>

                        {latestOwnStory?.mediaType === 'text' && (
                          <span className="absolute top-9 -right-0.5 px-1 rounded-md bg-slate-900 text-white text-[9px] font-extrabold border border-white dark:border-slate-950 pointer-events-none">
                            متنی
                          </span>
                        )}

                        <button
                          type="button"
                          data-testid="rubino-add-story-btn"
                          onClick={() => onOpenAddStory?.()}
                          aria-label="ثبت استوری جدید"
                          className="absolute top-9 -left-0.5 w-5 h-5 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-2 border-white dark:border-slate-950 flex items-center justify-center shadow cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {otherStories.map((st) => {
                        return (
                          <button
                            key={st.id}
                            type="button"
                            data-testid={`rubino-story-item-${st.id}`}
                            onClick={() => onOpenStory?.(st.id)}
                            className="relative flex flex-col items-center gap-1.5 w-16 shrink-0 cursor-pointer group"
                          >
                            <div
                              className={`p-0.5 rounded-full ${
                                st.viewed
                                  ? 'bg-slate-300 dark:bg-slate-700'
                                  : 'bg-gradient-to-tr from-teal-500 via-sky-500 to-indigo-500'
                              }`}
                            >
                              <div className="p-0.5 rounded-full bg-white dark:bg-slate-950">
                                <Avatar
                                  initials={st.avatarInitials}
                                  bgClass={st.avatarBg}
                                  imageUrl={undefined}
                                  size="md"
                                />
                              </div>
                            </div>
                            {st.mediaType === 'text' && (
                              <span className="absolute top-9 -right-0.5 px-1 rounded-md bg-slate-900 text-white text-[9px] font-extrabold border border-white dark:border-slate-950">
                                متنی
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate w-full text-center">
                              {st.authorName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })()}

            {isBanned && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>حساب شما به مدت ۲۴ ساعت مسدود شده است؛ ارسال پست و دیدگاه موقتاً غیرفعال است.</span>
              </div>
            )}

            {reportToast && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-200">
                {reportToast}
              </div>
            )}

            {activeHashtagFilter && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-200">
                <div className="flex items-center gap-1.5">
                  <Hash className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>فیلتر بر اساس هشتگ: {activeHashtagFilter}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHashtagFilter('')}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-700 text-[11px] font-extrabold text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  حذف فیلتر
                </button>
              </div>
            )}

            {/* Editorial Posts Feed */}
            {displayedPosts.length === 0 ? (
              <div className="p-12 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
                <ImageIcon className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  هنوز پستی در روبینو منتشر نشده است
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  با دکمه دوربین یا علامت + اولین عکس یا ویدیوی خود را منتشر کنید.
                </p>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {displayedPosts.map((post) => {
                const commentsExpanded = openCommentsId === post.id;
                const isSelfPost =
                  normalizeRubinoHandle(post.authorHandle) ===
                  normalizeRubinoHandle(profile.username);

                return (
                  <article
                    key={post.id}
                    className="rounded-3xl bg-slate-50/70 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800/80 overflow-hidden"
                  >
                    {/* Clickable Post Author Header -> Opens Author's Rubino Profile */}
                    <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        data-testid={`rubino-post-author-${post.id}`}
                        onClick={() => openUserRubinoProfile(post.authorHandle)}
                        aria-label={`مشاهده پروفایل روبینو ${post.authorName}`}
                        className="flex items-center gap-3 min-w-0 text-right hover:opacity-80 transition-opacity cursor-pointer"
                      >
                        <Avatar
                          initials={post.avatarInitials}
                          bgClass={post.avatarBg}
                          imageUrl={isSelfPost ? activeRubinoAvatarUrl : post.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {post.authorName}
                            </span>
                            {isSelfPost && profile.isPremium ? (
                              <PremiumBadge icon={profile.premiumBadgeIcon} size="sm" />
                            ) : (
                              post.isVerified && <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{post.location}</span>
                            <span aria-hidden="true">·</span>
                            <span className="shrink-0">{post.createdAt}</span>
                            {!(isSelfPost && profile.hidePostStats) && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="shrink-0 tabular-nums">
                                  {toPersianDigits((post.viewsCount ?? 0).toLocaleString('en-US'))} بازدید
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isSelfPost && (() => {
                          const authorDirUser = directoryUsers.find(
                            (u) =>
                              normalizeRubinoHandle(u.username) ===
                              normalizeRubinoHandle(post.authorHandle)
                          );
                          if (!authorDirUser) return null;
                          return (
                            <button
                              type="button"
                              data-testid={`rubino-feed-follow-${post.id}`}
                              onClick={() => onToggleFollowUser(authorDirUser.id)}
                              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                authorDirUser.isFollowing
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                  : 'bg-sky-500 hover:bg-sky-600 text-white'
                              }`}
                            >
                              {authorDirUser.isFollowing ? 'دنبال‌شده' : 'دنبال کردن'}
                            </button>
                          );
                        })()}
                        {(isSelfPost || isAppOwner(profile)) && onDeletePost && (
                          <button
                            type="button"
                            data-testid={`rubino-delete-post-${post.id}`}
                            onClick={() => onDeletePost(post.id)}
                            aria-label={`حذف پست ${post.authorName}`}
                            title="حذف پست"
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReportTargetPost(post)}
                          aria-label={`گزارش پست ${post.authorName}`}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Post Image or Video */}
                    <div className="relative aspect-4/3 bg-slate-100 dark:bg-slate-800 overflow-hidden select-none">
                      {post.mediaType === 'video' && post.videoUrl ? (
                        <OptimizedVideo
                          src={post.videoUrl}
                          poster={post.imageUrl}
                          controls
                          className="w-full h-full object-cover"
                        />
                      ) : brokenImages[post.id] ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                          <ImageIcon className="w-8 h-8" />
                          <span className="text-xs">{post.caption}</span>
                        </div>
                      ) : (
                        <OptimizedImage
                          src={post.imageUrl}
                          alt={post.caption}
                          referrerPolicy="no-referrer"
                          onDoubleClick={() => triggerLikeWithBurst(post, true)}
                          onError={() => setBrokenImages((prev) => ({ ...prev, [post.id]: true }))}
                          className="w-full h-full object-cover cursor-pointer"
                        />
                      )}

                      {/* Center Heart-Burst Overlay on Like / Double-Tap */}
                      <AnimatePresence>
                        {heartBursts[post.id] && (
                          <motion.div
                            key={heartBursts[post.id]}
                            initial={{ opacity: 0, scale: 0.35 }}
                            animate={{ opacity: [0, 1, 1, 0], scale: [0.35, 1.25, 1.05, 1.45] }}
                            transition={{ duration: 0.72, ease: 'easeOut' }}
                            onAnimationComplete={() =>
                              setHeartBursts((prev) => {
                                if (!prev[post.id]) return prev;
                                const copy = { ...prev };
                                delete copy[post.id];
                                return copy;
                              })
                            }
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
                          >
                            <div className="relative flex items-center justify-center">
                              <Heart className="w-20 h-20 text-rose-500 fill-rose-500 drop-shadow-[0_10px_24px_rgba(244,63,94,0.6)]" />
                              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                                <motion.span
                                  key={deg}
                                  initial={{ opacity: 1, x: 0, y: 0, scale: 0.6 }}
                                  animate={{
                                    opacity: 0,
                                    x: Math.cos((deg * Math.PI) / 180) * 56,
                                    y: Math.sin((deg * Math.PI) / 180) * 56,
                                    scale: 1.15,
                                  }}
                                  transition={{ duration: 0.65, ease: 'easeOut' }}
                                  className="absolute w-2.5 h-2.5 rounded-full bg-rose-400"
                                />
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Actions & Caption */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center rounded-xl overflow-visible bg-slate-50 dark:bg-slate-800/60">
                            <button
                              type="button"
                              data-testid={`rubino-like-btn-${post.id}`}
                              onClick={() => triggerLikeWithBurst(post, false)}
                              aria-label={`پسندیدن پست ${post.authorName}`}
                              aria-pressed={post.likedByMe}
                              className={`relative min-h-[44px] px-2.5 rounded-r-xl flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                post.likedByMe
                                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <motion.span
                                key={post.likedByMe ? `liked-${heartBursts[post.id] ?? 0}` : 'unliked'}
                                initial={post.likedByMe ? { scale: 0.6 } : false}
                                animate={post.likedByMe ? { scale: [0.7, 1.38, 1] } : { scale: 1 }}
                                transition={{ duration: 0.35, ease: 'easeOut' }}
                                className="inline-flex items-center justify-center"
                              >
                                <Heart className={`w-5 h-5 ${post.likedByMe ? 'fill-current' : ''}`} />
                              </motion.span>
                              {heartBursts[post.id] && (
                                <span
                                  data-testid={`rubino-heart-burst-${post.id}`}
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                                >
                                  {[0, 60, 120, 180, 240, 300].map((deg) => (
                                    <motion.span
                                      key={deg}
                                      initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
                                      animate={{
                                        opacity: 0,
                                        x: Math.cos((deg * Math.PI) / 180) * 22,
                                        y: Math.sin((deg * Math.PI) / 180) * 22,
                                        scale: 1,
                                      }}
                                      transition={{ duration: 0.55, ease: 'easeOut' }}
                                      className="absolute text-[10px] text-rose-500"
                                    >
                                      ♥
                                    </motion.span>
                                  ))}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              data-testid={`rubino-open-likers-${post.id}`}
                              onClick={() => setLikesModalPostId(post.id)}
                              aria-label={`مشاهده لیست لایک‌کنندگان پست ${post.authorName}`}
                              className="min-h-[44px] px-2.5 rounded-l-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 tabular-nums cursor-pointer"
                            >
                              {isSelfPost && profile.hidePostStats
                                ? 'تعداد لایک مخفی'
                                : `${toPersianDigits(post.likesCount.toLocaleString('en-US'))} پسند`}
                            </button>
                          </div>

                          <button
                            type="button"
                            data-testid={`rubino-open-comments-${post.id}`}
                            onClick={() => setCommentsModalPostId(post.id)}
                            aria-label={`دیدگاه‌های پست ${post.authorName}`}
                            className="min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-5 h-5" />
                            <span className="tabular-nums">{toPersianDigits(post.comments.length)} دیدگاه</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSharePostToChat(post)}
                            aria-label={`اشتراک‌گذاری پست ${post.authorName} در گفتگو`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Share2 className="w-5 h-5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleSave(post.id)}
                          aria-label={post.savedByMe ? 'حذف از نشان‌شده‌ها' : 'ذخیره پست'}
                          aria-pressed={post.savedByMe}
                          className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                            post.savedByMe
                              ? 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Bookmark className={`w-5 h-5 ${post.savedByMe ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                        <button
                          type="button"
                          dir="ltr"
                          onClick={() => openUserRubinoProfile(post.authorHandle)}
                          className="inline-block font-bold ml-1.5 text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                        >
                          {post.authorHandle}
                        </button>
                        {post.caption}
                      </p>

                      {(() => {
                        const tags =
                          post.hashtags && post.hashtags.length > 0
                            ? post.hashtags
                            : extractHashtags(post.caption);
                        if (tags.length === 0) return null;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {tags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  setActiveHashtagFilter((curr) => (curr === tag ? '' : tag))
                                }
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                  activeHashtagFilter.toLowerCase() === tag.toLowerCase()
                                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                                    : 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50'
                                }`}
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Comments Drawer with Nested Replies */}
                      {commentsExpanded && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                          {post.comments.length === 0 ? (
                            <p className="text-xs text-slate-400">هنوز دیدگاهی ثبت نشده است. اولین نفر باشید!</p>
                          ) : (
                            <div className="space-y-2.5 max-h-60 overflow-y-auto pl-1">
                              {getThreadedComments(post.comments).map(({ comment, replies }) => {
                                const cInitials =
                                  comment.avatarInitials ||
                                  comment.authorName.trim().slice(0, 2) ||
                                  'ک';
                                const cBg = comment.avatarBg || 'bg-teal-600';
                                return (
                                <div key={comment.id} className="space-y-1.5">
                                  <div className="text-xs text-slate-700 dark:text-slate-300 flex items-start justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-xl">
                                    <div className="flex items-start gap-2 min-w-0">
                                      <Avatar initials={cInitials} bgClass={cBg} size="sm" />
                                      <div className="min-w-0 pt-0.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="font-bold text-slate-900 dark:text-slate-100">
                                            {comment.authorName}
                                          </span>
                                          {comment.authorHandle && (
                                            <span dir="ltr" className="text-[10px] text-teal-600 dark:text-teal-400">
                                              {comment.authorHandle}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">
                                          {comment.text}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 pt-0.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setReplyingToComment({
                                            postId: post.id,
                                            commentId: comment.id,
                                            authorName: comment.authorName,
                                          })
                                        }
                                        className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                                      >
                                        پاسخ
                                      </button>
                                      <span className="text-[10px] text-slate-400">{comment.createdAt}</span>
                                    </div>
                                  </div>

                                  {replies.length > 0 && (
                                    <div className="pr-5 space-y-1.5 border-r-2 border-teal-500/30 mr-2">
                                      {replies.map((rep) => (
                                        <div
                                          key={rep.id}
                                          className="text-xs text-slate-700 dark:text-slate-300 flex items-start justify-between gap-2 bg-teal-50/50 dark:bg-teal-950/30 px-3 py-2 rounded-xl"
                                        >
                                          <div className="flex items-start gap-2 min-w-0">
                                            <Avatar
                                              initials={rep.avatarInitials || rep.authorName.trim().slice(0, 2) || 'ک'}
                                              bgClass={rep.avatarBg || 'bg-sky-600'}
                                              size="sm"
                                            />
                                            <div className="min-w-0 pt-0.5">
                                              <span className="font-bold text-slate-900 dark:text-slate-100 ml-1">
                                                {rep.authorName}
                                              </span>
                                              {rep.replyToAuthorName && (
                                                <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold ml-1">
                                                  در پاسخ به {rep.replyToAuthorName}:
                                                </span>
                                              )}
                                              <span className="leading-relaxed">{rep.text}</span>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2 shrink-0 pt-0.5">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setReplyingToComment({
                                                  postId: post.id,
                                                  commentId: comment.id,
                                                  authorName: rep.authorName,
                                                })
                                              }
                                              className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                                            >
                                              پاسخ
                                            </button>
                                            <span className="text-[10px] text-slate-400">{rep.createdAt}</span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                );
                              })}
                            </div>
                          )}

                          {replyingToComment && replyingToComment.postId === post.id && (
                            <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                              <span>در حال پاسخ به دیدگاه {replyingToComment.authorName}</span>
                              <button
                                type="button"
                                onClick={() => setReplyingToComment(null)}
                                className="text-rose-600 hover:underline cursor-pointer"
                              >
                                لغو
                              </button>
                            </div>
                          )}

                          <form onSubmit={(e) => handleCommentSubmit(post.id, e)} className="flex items-center gap-2">
                            <input
                              type="text"
                              disabled={isBanned}
                              value={commentInputs[post.id] ?? ''}
                              onChange={(e) =>
                                setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                              }
                              placeholder={
                                isBanned
                                  ? 'ارسال دیدگاه مسدود است'
                                  : replyingToComment?.postId === post.id
                                  ? `پاسخ به ${replyingToComment.authorName}...`
                                  : 'دیدگاه خود را بنویسید...'
                              }
                              aria-label={`دیدگاه برای پست ${post.authorName}`}
                              className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                            />
                            <button
                              type="submit"
                              disabled={isBanned}
                              aria-label="ارسال دیدگاه"
                              className="min-h-[42px] px-3.5 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>ثبت</span>
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            )}
          </>
        )}
      </div>

      {/* Elevated Floating + Button -> Opens Gallery (Photo & Video Picker) */}
      {!viewedSummary && (
        <button
          type="button"
          data-testid="rubino-fab-create"
          disabled={isBanned}
          onClick={handleOpenGalleryPostModal}
          aria-label="انتشار پست از گالری"
          title="انتخاب عکس یا ویدیو از گالری"
          className="fixed bottom-24 lg:bottom-7 left-5 z-30 w-14 h-14 rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-xl shadow-slate-950/30 hover:scale-105 active:scale-95 disabled:opacity-50 transition-transform flex items-center justify-center cursor-pointer"
        >
          <Plus className="w-7 h-7" />
        </button>
      )}

      {/* Fresh 2-Step Rubino Post Creator (Zero Previous Gallery History / No Category or Location) */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-post-title"
          data-testid="rubino-gallery-post-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4"
        >
          <div className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 id="create-post-title" className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {createStep === 'pick' ? 'انتخاب عکس یا ویدیو برای پست' : 'جزئیات و تنظیم حریم نمایش پست'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {createStep === 'pick'
                    ? 'یک عکس یا فیلم جدید از دستگاه انتخاب کرده و تایید کنید'
                    : 'توضیحات اختیاری است؛ مشخص کنید چه کسانی پست را ببینند'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="بستن"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePostSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              <input
                ref={galleryUploadRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleGalleryDeviceFiles}
                aria-label="انتخاب فایل عکس یا فیلم از حافظه دستگاه"
                className="hidden"
              />

              {createStep === 'pick' ? (
                <div className="space-y-4">
                  {!pickedMedia ? (
                    <div className="rounded-3xl border-2 border-dashed border-sky-300/70 dark:border-sky-500/35 bg-gradient-to-b from-sky-50/70 to-white dark:from-slate-800/60 dark:to-slate-900 p-8 text-center space-y-3">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                        <ImageIcon className="w-7 h-7" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-black text-slate-900 dark:text-white">
                          انتخاب از گالری دستگاه
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          فقط فایل تازه انتخاب‌شده نمایش داده می‌شود و تاریخچه قبلی اینجا نشان داده نمی‌شود.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="rubino-empty-gallery-pick-btn"
                        onClick={() => galleryUploadRef.current?.click()}
                        className="min-h-[44px] px-5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-105 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-lg cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>انتخاب عکس یا ویدیو از دستگاه</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-16/9 relative">
                        {brokenGalleryIds[pickedMedia.id] ? (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-300 p-4">
                            {pickedMedia.mediaType === 'video' ? (
                              <Film className="w-8 h-8 text-cyan-400" />
                            ) : (
                              <ImageIcon className="w-8 h-8 text-slate-400" />
                            )}
                            <span className="text-xs font-semibold truncate max-w-full">
                              {pickedMedia.title}
                            </span>
                          </div>
                        ) : pickedMedia.mediaType === 'video' ? (
                          <video
                            src={
                              pickedMedia.url.includes('#')
                                ? pickedMedia.url
                                : `${pickedMedia.url}#t=0.1`
                            }
                            poster={pickedMedia.posterUrl}
                            controls
                            playsInline
                            preload="metadata"
                            onError={() =>
                              setBrokenGalleryIds((prev) => ({ ...prev, [pickedMedia.id]: true }))
                            }
                            className="w-full h-full object-contain bg-slate-950"
                          />
                        ) : (
                          <img
                            src={pickedMedia.url}
                            alt={pickedMedia.title}
                            onError={() =>
                              setBrokenGalleryIds((prev) => ({ ...prev, [pickedMedia.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => galleryUploadRef.current?.click()}
                          className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>تغییر فایل</span>
                        </button>
                        <button
                          type="button"
                          data-testid="rubino-gallery-confirm-btn"
                          onClick={() => setCreateStep('details')}
                          className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>تایید و ادامه</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {pickedMedia && (
                    <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-900 shrink-0">
                        {pickedMedia.mediaType === 'video' ? (
                          <video
                            src={pickedMedia.url}
                            poster={pickedMedia.posterUrl}
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={pickedMedia.url}
                            alt={pickedMedia.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {pickedMedia.title}
                        </p>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {pickedMedia.mediaType === 'video' ? 'ویدیو' : 'تصویر'} · آماده انتشار
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCreateStep('pick')}
                        className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        تغییر رسانه
                      </button>
                    </div>
                  )}

                  <div>
                    <label htmlFor="post-caption" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      توضیحات (اختیاری)
                    </label>
                    <textarea
                      id="post-caption"
                      rows={2}
                      value={newCaption}
                      onChange={(e) => setNewCaption(e.target.value)}
                      placeholder="اگر مایلید توضیحی برای پست بنویسید (اختیاری)..."
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="post-hashtags" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      هشتگ‌ها (اختیاری)
                    </label>
                    <input
                      id="post-hashtags"
                      type="text"
                      value={newHashtags}
                      onChange={(e) => setNewHashtags(e.target.value)}
                      placeholder="مثلاً #طبیعت #لحظه‌ها"
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      چه کسی محتوای من را ببیند؟
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'everyone', label: 'همه' },
                          { id: 'contacts', label: 'مخاطبین' },
                          { id: 'nobody', label: 'هیچ‌کس' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`rubino-post-visibility-${opt.id}`}
                          onClick={() => setPostVisibilityScope(opt.id)}
                          className={`min-h-[38px] rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                            postVisibilityScope === opt.id
                              ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white shadow-xs'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {createPostError && (
                    <div
                      role="alert"
                      data-testid="rubino-create-error"
                      className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300"
                    >
                      {createPostError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!pickedMedia}
                    className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-sm font-black hover:brightness-105 disabled:opacity-50 transition-all cursor-pointer shadow-md"
                  >
                    انتشار در روبینو
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* In-Place Rubino Profile Editor Modal (Photo & Bio & Display Name — stays inside Rubino) */}
      {showRubinoEditModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rubino-edit-profile-title"
          data-testid="rubino-edit-profile-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 id="rubino-edit-profile-title" className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  ویرایش پروفایل صفحه روبینو
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  تغییر تصویر پروفایل، نام نمایشی و بیوگرافی صفحه روبینو
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRubinoEditModal(false)}
                aria-label="بستن ویرایش پروفایل روبینو"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRubinoProfile} className="space-y-4">
              {/* Rubino Unlimited Avatar Gallery Picker */}
              <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                <Avatar
                  initials={profile.avatarInitials}
                  bgClass={activeAccount.avatarBg || 'bg-teal-600'}
                  imageUrl={editRubinoAvatarUrl}
                  size="xl"
                  isOnline
                />

                {editRubinoAvatarGallery.length > 0 && (
                  <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-1">
                    {editRubinoAvatarGallery.map((url, idx) => {
                      const isActive = url === editRubinoAvatarUrl;
                      return (
                        <div key={`${url.slice(0, 24)}-${idx}`} className="relative group">
                          <button
                            type="button"
                            onClick={() => {
                              const next = selectProfilePhoto(editRubinoAvatarGallery, url);
                              setEditRubinoAvatarUrl(next.avatarUrl);
                              setEditRubinoAvatarGallery(next.avatarGallery);
                            }}
                            aria-label={`انتخاب عکس پروفایل ${idx + 1}`}
                            className={`w-11 h-11 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                              isActive
                                ? 'border-teal-500 ring-2 ring-teal-400/40 scale-105'
                                : 'border-slate-300 dark:border-slate-700 opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img src={url} alt="" className="w-full h-full object-cover" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = removeProfilePhoto(
                                editRubinoAvatarGallery,
                                editRubinoAvatarUrl,
                                url
                              );
                              setEditRubinoAvatarUrl(next.avatarUrl);
                              setEditRubinoAvatarGallery(next.avatarGallery);
                            }}
                            aria-label={`حذف عکس پروفایل ${idx + 1}`}
                            className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => rubinoAvatarUploadRef.current?.click()}
                    className="min-h-[38px] px-3.5 rounded-xl bg-slate-950 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>افزودن عکس پروفایل (نامحدود)</span>
                  </button>
                  {(editRubinoAvatarUrl || editRubinoAvatarGallery.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = removeProfilePhoto(
                          editRubinoAvatarGallery,
                          editRubinoAvatarUrl
                        );
                        setEditRubinoAvatarUrl(next.avatarUrl);
                        setEditRubinoAvatarGallery(next.avatarGallery);
                      }}
                      className="min-h-[38px] px-3 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف عکس فعلی</span>
                    </button>
                  )}
                  <input
                    ref={rubinoAvatarUploadRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleAvatarFileUpload}
                    aria-label="آپلود تصویر پروفایل روبینو"
                    className="hidden"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rubino-edit-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  نام صفحه روبینو
                </label>
                <input
                  id="rubino-edit-name"
                  type="text"
                  required
                  value={editRubinoName}
                  onChange={(e) => setEditRubinoName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label htmlFor="rubino-edit-bio" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  بیوگرافی صفحه روبینو
                </label>
                <textarea
                  id="rubino-edit-bio"
                  rows={3}
                  value={editRubinoBio}
                  onChange={(e) => setEditRubinoBio(e.target.value)}
                  placeholder="درباره خودتان و صفحه روبینو بنویسید..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRubinoEditModal(false)}
                  className="min-h-[42px] px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  data-testid="rubino-save-profile-btn"
                  className="min-h-[42px] px-5 rounded-xl bg-slate-950 text-white text-xs sm:text-sm font-extrabold hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 cursor-pointer"
                >
                  ذخیره تغییرات روبینو
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Post Modal */}
      {reportTargetPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-post-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="report-post-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                گزارش تخلف پست روبینو
              </h3>
              <button
                type="button"
                onClick={() => setReportTargetPost(null)}
                aria-label="بستن"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmReportPost} className="space-y-3">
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
                placeholder="توضیحات برای مدیر برنامه (اختیاری)..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
              >
                ارسال گزارش به پنل مدیریت
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Followers / Following Interactive Modal */}
      {connectionsModalTab && viewedConnections && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="connections-modal-title"
          data-testid="rubino-connections-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="connections-modal-title" className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {connectionsModalTab === 'followers'
                      ? viewedConnections.isSelf
                        ? 'فهرست دنبال‌کنندگان شما'
                        : `دنبال‌کنندگان ${viewedConnections.targetName}`
                      : viewedConnections.isSelf
                        ? 'فهرست دنبال‌شوندگان'
                        : `دنبال‌شوندگان ${viewedConnections.targetName}`}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {connectionsModalTab === 'followers'
                      ? `${toPersianDigits(viewedConnections.followersCount.toLocaleString('en-US'))} دنبال‌کننده`
                      : `${toPersianDigits(viewedConnections.followingCount.toLocaleString('en-US'))} دنبال‌شونده`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConnectionsModalTab(null)}
                aria-label="بستن فهرست"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 pt-3 flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConnectionsModalTab('followers')}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                  connectionsModalTab === 'followers'
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                دنبال‌کنندگان ({toPersianDigits(viewedConnections.followers.length)})
              </button>
              <button
                type="button"
                onClick={() => setConnectionsModalTab('following')}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                  connectionsModalTab === 'following'
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                دنبال‌شوندگان ({toPersianDigits(viewedConnections.following.length)})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {(connectionsModalTab === 'followers'
                ? viewedConnections.followers
                : viewedConnections.following
              ).length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-8">
                  در حال حاضر کاربری در این فهرست نیست.
                </p>
              ) : (
                (connectionsModalTab === 'followers'
                  ? viewedConnections.followers
                  : viewedConnections.following
                ).map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setConnectionsModalTab(null);
                        openUserRubinoProfile(u.username);
                      }}
                      className="flex items-center gap-3 min-w-0 text-right hover:opacity-80 cursor-pointer"
                    >
                      <Avatar
                        initials={u.avatarInitials}
                        bgClass={u.avatarBg}
                        imageUrl={u.avatarUrl}
                        size="sm"
                        isOnline={u.isOnline}
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {u.name}
                        </p>
                        <p dir="ltr" className="text-[11px] text-teal-600 dark:text-teal-400 truncate text-right">
                          {u.username}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFollowUser(u.id)}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                          u.isFollowing
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                            : 'bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200'
                        }`}
                      >
                        {u.isFollowing ? 'دنبال می‌کنید' : 'دنبال کردن'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = onMessageDirectoryUser(u);
                          if (!res.ok) {
                            setDmError(res.error ?? 'امکان ارسال پیام وجود ندارد.');
                          } else {
                            setConnectionsModalTab(null);
                          }
                        }}
                        aria-label={`پیام به ${u.name}`}
                        className="min-h-[36px] px-3 rounded-xl border border-teal-600 text-teal-700 dark:text-teal-300 text-xs font-bold hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer"
                      >
                        پیام
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Rubino Activity Modal (Who Liked / Commented on Posts) */}
      {showActivityModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rubino-activity-title"
          data-testid="rubino-activity-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <Heart className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="rubino-activity-title" className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                    رویدادها و فعالیت‌های روبینو
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {toPersianDigits(rubinoActivity.length)} اعلان تعامل (لایک و دیدگاه)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowActivityModal(false)}
                aria-label="بستن رویدادهای روبینو"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 pt-3 flex items-center gap-2 shrink-0">
              {(
                [
                  { id: 'all', label: 'همه' },
                  { id: 'like', label: 'لایک‌ها' },
                  { id: 'comment', label: 'دیدگاه‌ها' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivityFilter(tab.id)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                    activityFilter === tab.id
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {rubinoActivity.filter((ev) => activityFilter === 'all' || ev.type === activityFilter).length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-8">
                  هنوز فعالیتی در این بخش ثبت نشده است.
                </p>
              ) : (
                rubinoActivity
                  .filter((ev) => activityFilter === 'all' || ev.type === activityFilter)
                  .map((ev) => (
                    <div
                      key={ev.id}
                      data-testid={`rubino-activity-item-${ev.id}`}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowActivityModal(false);
                          openUserRubinoProfile(ev.actorHandle);
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-right hover:opacity-85 cursor-pointer"
                      >
                        <Avatar
                          initials={ev.actorInitials}
                          bgClass={ev.actorBg}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-relaxed">
                            <span className="font-extrabold">{ev.actorName}</span>{' '}
                            {ev.type === 'like' ? 'پست شما را پسندید ❤️' : 'دیدگاه جدیدی ثبت کرد 💬'}
                          </p>
                          {ev.commentText ? (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                              «{ev.commentText}»
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {ev.postCaption}
                            </p>
                          )}
                          <span className="text-[10px] text-slate-400">{ev.createdAt}</span>
                        </div>
                      </button>

                      {ev.postImageUrl && (
                        <img
                          src={ev.postImageUrl}
                          alt={ev.postCaption}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                      )}
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rubino Post Likers Popup Modal */}
      {likesModalPostId && (() => {
        const targetPost = posts.find((p) => p.id === likesModalPostId);
        if (!targetPost) return null;
        const explicitLikers = targetPost.likedByUsers ?? [];
        const fallbackLikers =
          explicitLikers.length > 0
            ? explicitLikers
            : targetPost.likesCount > 0
              ? directoryUsers.slice(0, Math.min(directoryUsers.length, Math.max(1, targetPost.likesCount))).map((u) => ({
                  id: u.id,
                  name: u.name,
                  username: u.username,
                  avatarInitials: u.avatarInitials,
                  avatarBg: u.avatarBg,
                  avatarUrl: u.avatarUrl,
                  likedAt: 'اخیراً',
                }))
              : [];
        const likers = targetPost.likedByMe && !fallbackLikers.some((l) => l.username.toLowerCase() === profile.username.toLowerCase())
          ? [
              {
                id: activeAccount.id,
                name: profile.name,
                username: profile.username,
                avatarInitials: profile.avatarInitials,
                avatarBg: activeAccount.avatarBg || 'bg-teal-600',
                avatarUrl: activeRubinoAvatarUrl,
                likedAt: 'هم‌اکنون',
              },
              ...fallbackLikers,
            ]
          : fallbackLikers;
        return (
          <div
            role="dialog"
            aria-modal="true"
            data-testid="rubino-likers-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          >
            <div className="w-full max-w-md max-h-[80dvh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                    <Heart className="w-5 h-5 fill-current" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      پسندکنندگان پست
                    </h3>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      مجموع {toPersianDigits(targetPost.likesCount.toLocaleString('en-US'))} پسند
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLikesModalPostId(null)}
                  aria-label="بستن لیست پسندکنندگان"
                  className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {likers.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500">
                    هنوز کاربری این پست را نپسندیده است.
                  </p>
                ) : (
                  likers.map((u) => (
                    <button
                      key={u.id + u.username}
                      type="button"
                      onClick={() => {
                        setLikesModalPostId(null);
                        openUserRubinoProfile(u.username);
                      }}
                      className="w-full p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-3 text-right cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          initials={u.avatarInitials}
                          bgClass={u.avatarBg}
                          imageUrl={u.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {u.name}
                          </p>
                          <p dir="ltr" className="text-[11px] text-teal-600 dark:text-teal-400 truncate text-right">
                            {u.username}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {u.likedAt || 'اخیراً'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Rubino Post Comments Popup Modal */}
      {commentsModalPostId && (() => {
        const targetPost = posts.find((p) => p.id === commentsModalPostId);
        if (!targetPost) return null;
        const threaded = getThreadedComments(targetPost.comments);
        return (
          <div
            role="dialog"
            aria-modal="true"
            data-testid="rubino-comments-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          >
            <div className="w-full max-w-lg max-h-[84dvh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      دیدگاه‌ها و نظرات کاربران
                    </h3>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {toPersianDigits(targetPost.comments.length)} دیدگاه برای پست {targetPost.authorName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCommentsModalPostId(null)}
                  aria-label="بستن لیست دیدگاه‌ها"
                  className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {threaded.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500">
                    هنوز دیدگاهی ثبت نشده است. اولین نفر باشید!
                  </p>
                ) : (
                  threaded.map(({ comment, replies }) => {
                    const cInitials =
                      comment.avatarInitials ||
                      comment.authorName.trim().slice(0, 2) ||
                      'ک';
                    const cBg = comment.avatarBg || 'bg-teal-600';
                    const matchedUser = directoryUsers.find(
                      (u) =>
                        u.name === comment.authorName ||
                        (comment.authorHandle &&
                          u.username.toLowerCase() === comment.authorHandle.toLowerCase())
                    );
                    const targetHandle =
                      comment.authorHandle || matchedUser?.username || '';
                    return (
                      <div key={comment.id} className="space-y-2">
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (!targetHandle) return;
                                setCommentsModalPostId(null);
                                openUserRubinoProfile(targetHandle);
                              }}
                              className="shrink-0 cursor-pointer"
                              aria-label={`مشاهده پروفایل ${comment.authorName}`}
                            >
                              <Avatar
                                initials={cInitials}
                                bgClass={cBg}
                                imageUrl={matchedUser?.avatarUrl}
                                size="sm"
                              />
                            </button>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                  {comment.authorName}
                                </span>
                                {targetHandle && (
                                  <span dir="ltr" className="text-[10px] text-teal-600 dark:text-teal-400">
                                    {targetHandle}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                                {comment.text}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="text-[10px] text-slate-400">{comment.createdAt}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setReplyingToComment({
                                  postId: targetPost.id,
                                  commentId: comment.id,
                                  authorName: comment.authorName,
                                })
                              }
                              className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                            >
                              پاسخ
                            </button>
                          </div>
                        </div>

                        {replies.length > 0 && (
                          <div className="pr-5 space-y-2 border-r-2 border-teal-500/30 mr-2">
                            {replies.map((rep) => {
                              const repMatched = directoryUsers.find(
                                (u) =>
                                  u.name === rep.authorName ||
                                  (rep.authorHandle &&
                                    u.username.toLowerCase() === rep.authorHandle.toLowerCase())
                              );
                              return (
                                <div
                                  key={rep.id}
                                  className="p-2.5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200/50 dark:border-teal-800/50 flex items-start justify-between gap-2"
                                >
                                  <div className="flex items-start gap-2 min-w-0">
                                    <Avatar
                                      initials={rep.avatarInitials || rep.authorName.trim().slice(0, 2) || 'ک'}
                                      bgClass={rep.avatarBg || 'bg-sky-600'}
                                      imageUrl={repMatched?.avatarUrl}
                                      size="sm"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1">
                                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                                          {rep.authorName}
                                        </span>
                                        {rep.replyToAuthorName && (
                                          <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold">
                                            در پاسخ به {rep.replyToAuthorName}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">
                                        {rep.text}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="text-[10px] text-slate-400 shrink-0">
                                    {rep.createdAt}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-2">
                {replyingToComment && replyingToComment.postId === targetPost.id && (
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                    <span>در حال پاسخ به {replyingToComment.authorName}</span>
                    <button
                      type="button"
                      onClick={() => setReplyingToComment(null)}
                      className="text-rose-600 hover:underline cursor-pointer"
                    >
                      لغو
                    </button>
                  </div>
                )}
                <form onSubmit={(e) => handleCommentSubmit(targetPost.id, e)} className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled={isBanned}
                    value={commentInputs[targetPost.id] ?? ''}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({ ...prev, [targetPost.id]: e.target.value }))
                    }
                    placeholder={
                      isBanned
                        ? 'ارسال دیدگاه مسدود است'
                        : replyingToComment?.postId === targetPost.id
                        ? `پاسخ به ${replyingToComment.authorName}...`
                        : 'دیدگاه جدید بنویسید...'
                    }
                    aria-label="افزودن دیدگاه جدید"
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="submit"
                    disabled={isBanned}
                    aria-label="ارسال دیدگاه"
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ثبت</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Upgraded Fullscreen Profile Avatar Viewer (Zoom + Delete + Download) */}
      {avatarLightboxUrl !== null && viewedSummary && (() => {
        const galleryUrls = viewedSummary.isMe
          ? rubinoAvatarGallery
          : viewedSummary.avatarUrl
            ? [viewedSummary.avatarUrl]
            : [];
        const activePhotoUrl =
          avatarLightboxUrl || galleryUrls[0] || viewedSummary.avatarUrl || '';
        const handleDeleteActivePhoto = () => {
          if (!viewedSummary.isMe || !activePhotoUrl) return;
          const next = removeProfilePhoto(galleryUrls, activeRubinoAvatarUrl, activePhotoUrl);
          onUpdateRubinoProfile({
            name: profile.name,
            bio: profile.bio,
            avatarUrl: next.avatarUrl,
            avatarGallery: next.avatarGallery,
          });
          setLightboxZoom(1);
          setAvatarLightboxUrl(next.avatarUrl ?? null);
        };
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="نمایش بزرگ تصویر پروفایل"
            data-testid="rubino-avatar-lightbox-modal"
            className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.16),#020617_70%)] backdrop-blur-2xl p-4"
          >
            <div className="w-full max-w-2xl rounded-2xl bg-slate-900/75 border border-white/15 backdrop-blur-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar
                  initials={viewedSummary.avatarInitials}
                  bgClass={viewedSummary.avatarBg}
                  imageUrl={activePhotoUrl || undefined}
                  size="sm"
                />
                <div className="min-w-0 text-right">
                  <p className="text-sm font-extrabold text-white truncate">
                    {viewedSummary.name}
                  </p>
                  <p dir="ltr" className="text-[11px] text-sky-300 truncate text-right">
                    {viewedSummary.username}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {activePhotoUrl && (
                  <div className="flex items-center gap-1 rounded-xl bg-white/10 border border-white/15 px-1.5 py-1">
                    <button
                      type="button"
                      data-testid="rubino-avatar-zoom-out-btn"
                      onClick={() => setLightboxZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                      aria-label="کوچک‌نمایی"
                      className="w-7 h-7 rounded-lg hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxZoom(1)}
                      className="px-1.5 text-[11px] font-black text-sky-200 tabular-nums cursor-pointer"
                    >
                      {toPersianDigits(Math.round(lightboxZoom * 100))}%
                    </button>
                    <button
                      type="button"
                      data-testid="rubino-avatar-zoom-in-btn"
                      onClick={() => setLightboxZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                      aria-label="بزرگ‌نمایی"
                      className="w-7 h-7 rounded-lg hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {viewedSummary.isMe && activePhotoUrl && (
                  <button
                    type="button"
                    data-testid="rubino-avatar-lightbox-delete-btn"
                    onClick={handleDeleteActivePhoto}
                    className="min-h-[36px] px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-200 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>پاک کردن</span>
                  </button>
                )}

                {activePhotoUrl && (
                  <a
                    href={activePhotoUrl}
                    download={`rubino-avatar-${viewedSummary.username.replace(/^@/, '') || 'profile'}.png`}
                    data-testid="rubino-avatar-lightbox-download"
                    className="min-h-[36px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ذخیره</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setLightboxZoom(1);
                    setAvatarLightboxUrl(null);
                  }}
                  aria-label="بستن تصویر بزرگ پروفایل"
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              onDoubleClick={() => setLightboxZoom((z) => (z > 1 ? 1 : 2))}
              className="flex-1 w-full max-w-2xl flex items-center justify-center my-4 overflow-auto"
            >
              {activePhotoUrl ? (
                <img
                  src={activePhotoUrl}
                  alt={viewedSummary.name}
                  style={{ transform: `scale(${lightboxZoom})` }}
                  className="max-h-[65dvh] max-w-full rounded-3xl object-contain shadow-[0_24px_80px_rgba(0,0,0,0.8)] border border-white/15 transition-transform duration-200 origin-center"
                />
              ) : (
                <div className="w-52 h-52 rounded-full bg-gradient-to-br from-teal-600 to-sky-600 flex items-center justify-center text-white text-5xl font-black shadow-2xl border-4 border-white/20">
                  {viewedSummary.avatarInitials}
                </div>
              )}
            </div>

            {galleryUrls.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pb-2 max-w-2xl">
                {galleryUrls.map((url, idx) => (
                  <button
                    key={`${url.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => {
                      setLightboxZoom(1);
                      setAvatarLightboxUrl(url);
                    }}
                    aria-label={`تصویر پروفایل ${toPersianDigits(idx + 1)}`}
                    className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activePhotoUrl === url
                        ? 'border-sky-400 scale-105 ring-2 ring-sky-400/50'
                        : 'border-white/25 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};

