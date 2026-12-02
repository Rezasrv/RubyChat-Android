import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignRight,
  BarChart2,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Palette,
  Plus,
  Send,
  Trash2,
  Type,
  Upload,
  UserCheck,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  DeviceGalleryItem,
  DirectoryUser,
  PollData,
  Story,
  StoryAudienceScope,
  StoryFontId,
  StoryTopicCategory,
} from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import { calculatePollOptionStats, createPollData } from '../utils/pollLogic';
import {
  STORY_AUDIENCE_FILTERS,
  TEXT_STORY_BACKGROUNDS,
  TEXT_STORY_FONTS,
  formatStoryRemainingTime,
  formatStoryViewsCount,
  getStoryFontCss,
  getStoryViewCount,
  getStoryViewerBreakdown,
} from '../utils/storyLogic';
import {
  compressImageFileToWebP,
  extractVideoMetadataAndPoster,
  uploadMediaDataUrlToServer,
  uploadMediaFileToServer,
} from '../utils/mediaUpload';
import { Avatar } from './Avatar';

interface StoryViewerModalProps {
  stories: Story[];
  activeStoryId: string | null;
  directoryUsers?: DirectoryUser[];
  currentVoterId?: string;
  onClose: () => void;
  onSelectStory: (storyId: string) => void;
  onReplyToStory: (story: Story, replyText: string) => void;
  onDeleteStory?: (storyId: string) => void;
  onVoteStoryPoll?: (storyId: string, optionId: string) => void;
}

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  stories,
  activeStoryId,
  directoryUsers = [],
  currentVoterId = 'me',
  onClose,
  onSelectStory,
  onReplyToStory,
  onDeleteStory,
  onVoteStoryPoll,
}) => {
  const [replyText, setReplyText] = useState('');
  const [replySent, setReplySent] = useState(false);
  const [showViewersDrawer, setShowViewersDrawer] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const currentIndex = stories.findIndex((s) => s.id === activeStoryId);
  const currentStory = currentIndex >= 0 ? stories[currentIndex] : null;

  useEffect(() => {
    setReplyText('');
    setReplySent(false);
    setShowViewersDrawer(false);
    setShowDeleteConfirm(false);
  }, [activeStoryId]);

  if (!currentStory) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < stories.length - 1;
  const viewersList = currentStory.viewers ?? [];
  const totalViews = getStoryViewCount(currentStory);
  const breakdown = getStoryViewerBreakdown(currentStory, directoryUsers);

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = replyText.trim();
    if (!clean) return;
    onReplyToStory(currentStory, clean);
    setReplyText('');
    setReplySent(true);
    window.setTimeout(() => setReplySent(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`استوری ${currentStory.authorName}`}
      className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-0 sm:p-4"
    >
      <div className="relative w-full max-w-md h-full sm:h-[680px] sm:rounded-3xl overflow-hidden bg-slate-900 flex flex-col justify-between shadow-2xl">
        {/* Background Media (Text / Video / Image / Gradient) */}
        {currentStory.mediaType === 'text' ? (
          <div
            data-testid="story-viewer-text-stage"
            className="absolute inset-0 flex items-center justify-center px-8 sm:px-10 py-24"
            style={{
              background:
                currentStory.textBgColor || TEXT_STORY_BACKGROUNDS[0].cssGradient,
            }}
          >
            <p
              className="w-full text-2xl sm:text-3xl font-extrabold leading-relaxed whitespace-pre-wrap break-words drop-shadow-sm"
              style={{
                fontFamily: getStoryFontCss(currentStory.textFontId),
                color: currentStory.textColor || '#ffffff',
                textAlign: currentStory.textAlign || 'center',
              }}
            >
              {currentStory.caption}
            </p>
          </div>
        ) : currentStory.mediaType === 'video' && currentStory.videoUrl ? (
          <video
            src={currentStory.videoUrl}
            poster={currentStory.imageUrl}
            autoPlay
            loop
            playsInline
            controls
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : currentStory.imageUrl ? (
          <img
            src={currentStory.imageUrl}
            alt={currentStory.caption}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${
              currentStory.gradientBg ?? 'from-slate-800 to-slate-950'
            }`}
          />
        )}
        <div
          className={`absolute inset-0 pointer-events-none ${
            currentStory.mediaType === 'text'
              ? 'bg-gradient-to-t from-black/55 via-transparent to-black/45'
              : 'bg-gradient-to-t from-black/85 via-black/15 to-black/60'
          }`}
        />

        {/* Header */}
        <div className="relative z-10 p-4 space-y-3">
          <div className="flex items-center gap-1.5">
            {stories.map((st, idx) => (
              <div
                key={st.id}
                className={`h-1 flex-1 rounded-full ${
                  idx <= currentIndex ? 'bg-white' : 'bg-white/30'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar
                initials={currentStory.avatarInitials}
                bgClass={currentStory.avatarBg}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{currentStory.authorName}</p>
                <p
                  data-testid="story-expiry-countdown"
                  className="text-[11px] text-white/80 flex flex-wrap items-center gap-1.5"
                >
                  <span>{currentStory.postedAt}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatStoryRemainingTime(currentStory)}</span>
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {currentStory.isMe && onDeleteStory && (
                <button
                  type="button"
                  data-testid="story-delete-btn"
                  onClick={() => setShowDeleteConfirm(true)}
                  aria-label="حذف استوری من"
                  title="حذف استوری"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-rose-600/85 text-white hover:bg-rose-600 cursor-pointer shadow-sm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن استوری"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Controls (Prev / Next User & Story) */}
        {(() => {
          const authorKeyOf = (st: Story) => (st.authorId || st.authorName).trim().toLowerCase();
          const currentAuthorKey = authorKeyOf(currentStory);

          let prevTarget: Story | null = null;
          for (let i = currentIndex - 1; i >= 0; i -= 1) {
            if (authorKeyOf(stories[i]) !== currentAuthorKey) {
              const targetKey = authorKeyOf(stories[i]);
              let firstOfAuthor = stories[i];
              for (let j = i - 1; j >= 0; j -= 1) {
                if (authorKeyOf(stories[j]) === targetKey) {
                  firstOfAuthor = stories[j];
                } else {
                  break;
                }
              }
              prevTarget = firstOfAuthor;
              break;
            }
          }
          if (!prevTarget && hasPrev) {
            prevTarget = stories[currentIndex - 1];
          }

          let nextTarget: Story | null = null;
          for (let i = currentIndex + 1; i < stories.length; i += 1) {
            if (authorKeyOf(stories[i]) !== currentAuthorKey) {
              nextTarget = stories[i];
              break;
            }
          }
          if (!nextTarget && hasNext) {
            nextTarget = stories[currentIndex + 1];
          }

          return (
            <div className="relative z-10 mt-auto mb-1 flex items-center justify-between px-4 pointer-events-none">
              <button
                type="button"
                data-testid="story-prev-user-btn"
                disabled={!prevTarget}
                onClick={() => prevTarget && onSelectStory(prevTarget.id)}
                aria-label="استوری کاربر قبلی"
                className="pointer-events-auto min-h-[42px] px-3 rounded-full bg-black/45 backdrop-blur-xs border border-white/20 text-white text-xs font-extrabold flex items-center gap-1 hover:bg-black/65 disabled:opacity-30 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4 shrink-0" />
                <span>قبلی</span>
              </button>
              <button
                type="button"
                data-testid="story-next-user-btn"
                disabled={!nextTarget}
                onClick={() => nextTarget && onSelectStory(nextTarget.id)}
                aria-label="استوری کاربر بعدی"
                className="pointer-events-auto min-h-[42px] px-3 rounded-full bg-black/45 backdrop-blur-xs border border-white/20 text-white text-xs font-extrabold flex items-center gap-1 hover:bg-black/65 disabled:opacity-30 cursor-pointer transition-colors"
              >
                <span>بعدی</span>
                <ChevronLeft className="w-4 h-4 shrink-0" />
              </button>
            </div>
          );
        })()}

        {/* Caption, Interactive Poll, Live View Count & Reply */}
        <div className="relative z-10 p-4 space-y-3">
          {currentStory.poll && (
            <div
              data-testid="story-viewer-poll-card"
              className="rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/20 p-3.5 space-y-2 shadow-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5">
                  <BarChart2 className="w-4 h-4 text-teal-300 shrink-0" />
                  <span>{currentStory.poll.question}</span>
                </p>
                <span className="text-[10px] font-bold text-white/75 tabular-nums shrink-0">
                  {toPersianDigits(
                    calculatePollOptionStats(currentStory.poll, currentVoterId).uniqueVoters
                  )}{' '}
                  رأی
                </span>
              </div>
              <div className="space-y-1.5">
                {calculatePollOptionStats(currentStory.poll, currentVoterId).options.map(
                  (opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`story-poll-option-${opt.id}`}
                      onClick={() => onVoteStoryPoll?.(currentStory.id, opt.id)}
                      className={`relative w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-right overflow-hidden flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        opt.selectedByMe
                          ? 'border-teal-400 bg-teal-500/25 text-white'
                          : 'border-white/20 bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 right-0 bg-teal-400/25 transition-all"
                        style={{ width: `${opt.percentage}%` }}
                      />
                      <span className="relative z-10 text-xs font-bold flex items-center gap-1.5">
                        {opt.selectedByMe && <Check className="w-3.5 h-3.5 text-teal-300 shrink-0" />}
                        <span>{opt.text}</span>
                      </span>
                      <span className="relative z-10 text-[11px] font-extrabold tabular-nums">
                        {toPersianDigits(opt.percentage)}٪
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {currentStory.mediaType !== 'text' && (
            <p className="text-sm text-white leading-relaxed">{currentStory.caption}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              data-testid="story-views-btn"
              onClick={() => setShowViewersDrawer((v) => !v)}
              aria-expanded={showViewersDrawer}
              aria-label="مشاهده آمار و فهرست بازدیدکنندگان استوری"
              className="min-h-[38px] px-3.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-xs font-bold text-white flex items-center gap-2 hover:bg-white/25 transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              <Eye className="w-4 h-4 text-teal-300" />
              <span className="tabular-nums">{formatStoryViewsCount(currentStory)}</span>
              <span className="text-[11px] text-white/85 tabular-nums">
                · {toPersianDigits(breakdown.contactsCount)} مخاطب / {toPersianDigits(breakdown.otherCount)} سایر
              </span>
            </button>
          </div>

          {!currentStory.isMe && (
            <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={replySent ? 'پاسخ ارسال شد!' : `پاسخ به ${currentStory.authorName}...`}
                aria-label="پاسخ به استوری"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-sm text-white placeholder:text-white/75 focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
              <button
                type="submit"
                aria-label="ارسال پاسخ به استوری"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-950 text-white border border-white/20 flex items-center justify-center hover:bg-slate-800 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Live Viewers Breakdown & List Drawer */}
        {showViewersDrawer && (
          <div
            data-testid="story-viewers-drawer"
            className="absolute inset-x-0 bottom-0 z-30 max-h-[70%] flex flex-col rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  بازدیدکنندگان زنده ({toPersianDigits(totalViews)})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowViewersDrawer(false)}
                aria-label="بستن فهرست بازدیدکنندگان"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              data-testid="story-viewer-breakdown"
              className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-center shrink-0"
            >
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100 tabular-nums">
                  {toPersianDigits(breakdown.totalViews)}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">کل بازدید</p>
              </div>
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-teal-200/80 dark:border-teal-800/60">
                <p className="text-xs font-black text-teal-600 dark:text-teal-400 tabular-nums">
                  {toPersianDigits(breakdown.contactsCount)}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">مخاطبین و دنبال‌شده</p>
              </div>
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <p className="text-xs font-black text-sky-600 dark:text-sky-400 tabular-nums">
                  {toPersianDigits(breakdown.otherCount)}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">سایر بازدیدکنندگان</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {viewersList.length === 0 ? (
                <div className="py-6 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                    مجموع بازدید ثبت‌شده: {formatStoryViewsCount(currentStory)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    هنوز جزئیات بازدیدکنندگان فردی برای این استوری ثبت نشده است.
                  </p>
                </div>
              ) : (
                viewersList.map((viewer) => {
                  const isKnownContact = directoryUsers.some(
                    (u) => u.id === viewer.id || u.username.toLowerCase() === viewer.username.toLowerCase()
                  );
                  return (
                    <div
                      key={viewer.id}
                      data-testid={`story-viewer-${viewer.id}`}
                      className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          initials={viewer.avatarInitials}
                          bgClass={viewer.avatarBg}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {viewer.name}
                            </p>
                            {isKnownContact && (
                              <UserCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                            )}
                          </div>
                          <p
                            dir="ltr"
                            className="text-[11px] text-slate-500 dark:text-slate-400 truncate text-right"
                          >
                            {viewer.username}
                          </p>
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        <span className="block text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                          {viewer.viewedAt}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {isKnownContact ? 'مخاطب' : 'عمومی'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Story Delete Confirmation Overlay */}
        {showDeleteConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            data-testid="story-delete-confirm-modal"
            className="absolute inset-0 z-30 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <div className="w-full max-w-xs rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  آیا از حذف این استوری مطمئن هستید؟
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  پس از حذف، این استوری برای همیشه از روبینو پاک می‌شود.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="story-delete-cancel-btn"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="min-h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold cursor-pointer"
                >
                  خیر
                </button>
                <button
                  type="button"
                  data-testid="story-delete-confirm-btn"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    onDeleteStory?.(currentStory.id);
                    onClose();
                  }}
                  className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  بله، حذف شود
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface AddStoryModalProps {
  open: boolean;
  storyDurationHours?: number;
  authorName?: string;
  avatarInitials?: string;
  avatarBg?: string;
  avatarUrl?: string;
  deviceGalleryItems?: DeviceGalleryItem[];
  onAddDeviceGalleryItems?: (items: DeviceGalleryItem[]) => void;
  onClose: () => void;
  onCreateStory: (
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
  ) => void;
}

interface GalleryMediaOption {
  id: string;
  mediaType: 'image' | 'video';
  label: string;
  url: string;
  posterUrl?: string;
  sourceLabel: string;
}

const TEXT_STORY_COLORS = ['#ffffff', '#1e293b', '#fef08a', '#e2e8f0'];

export const AddStoryModal: React.FC<AddStoryModalProps> = ({
  open,
  storyDurationHours = 24,
  authorName = 'استوری من',
  avatarInitials = 'RZ',
  avatarBg = 'bg-slate-900',
  avatarUrl,
  onAddDeviceGalleryItems,
  onClose,
  onCreateStory,
}) => {
  const [sourceTab, setSourceTab] = useState<'gallery' | 'camera' | 'text'>('gallery');
  const [caption, setCaption] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<GalleryMediaOption | null>(null);
  const [storyText, setStoryText] = useState('');
  const [textBgId, setTextBgId] = useState(TEXT_STORY_BACKGROUNDS[0].id);
  const [textFontId, setTextFontId] = useState<StoryFontId>('vazirmatn');
  const [textColor, setTextColor] = useState('#ffffff');
  const [textAlign, setTextAlign] = useState<'right' | 'center'>('center');
  const [audienceScope, setAudienceScope] = useState<StoryAudienceScope>('all');
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['عالیه', 'خوبه']);
  const [pollError, setPollError] = useState<string | null>(null);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCameraStream();
      setSourceTab('gallery');
      setCameraError(null);
      setPollError(null);
      setOfflineError(null);
      setPreviewBroken(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || sourceTab !== 'camera') {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setCameraError(null);
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('مرورگر این دستگاه دسترسی مستقیم به دوربین زنده را پشتیبانی نمی‌کند؛ می‌توانید عکس یا فیلم واقعی را از گالری دستگاه انتخاب کنید.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setCameraActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (!cancelled) {
          setCameraError('دسترسی به دوربین محدود شده است. لطفاً مجوز دوربین را تایید کنید یا مستقیماً از گالری دستگاه عکس یا فیلم انتخاب کنید.');
          setCameraActive(false);
        }
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [open, sourceTab]);

  if (!open) return null;

  const handleCaptureCameraPhoto = () => {
    const video = videoRef.current;
    if (!video || !cameraActive) return;
    const w = video.videoWidth || 1080;
    const h = video.videoHeight || 1920;
    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = w;
    snapCanvas.height = h;
    const ctx = snapCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = snapCanvas.toDataURL('image/jpeg', 0.95);
    const captured: GalleryMediaOption = {
      id: `story-cam-${Date.now()}`,
      mediaType: 'image',
      label: 'ثبت با دوربین زنده',
      url: dataUrl,
      sourceLabel: 'هم‌اکنون (دوربین)',
    };
    setSelectedMedia(captured);
    onAddDeviceGalleryItems?.([
      {
        id: captured.id,
        mediaType: 'image',
        title: captured.label,
        url: dataUrl,
        resolutionLabel: 'Full HD',
        addedAt: 'هم‌اکنون (دوربین)',
      },
    ]);
    setSourceTab('gallery');
  };

  const handleUploadMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setOfflineError('اتصال اینترنت برقرار نیست. برای آپلود عکس یا ویدیو آنلاین شوید.');
      e.target.value = '';
      return;
    }
    setOfflineError(null);
    setPreviewBroken(false);
    const isVideo = file.type.startsWith('video/');
    e.target.value = '';

    if (isVideo) {
      void (async () => {
        const meta = await extractVideoMetadataAndPoster(file);
        const uploadedUrl = await uploadMediaFileToServer(file, file.type || 'video/mp4');
        const posterUploaded = meta.posterUrl
          ? await uploadMediaDataUrlToServer(meta.posterUrl)
          : undefined;
        let finalVideoUrl = uploadedUrl;
        if (!finalVideoUrl) {
          finalVideoUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
          });
        }
        if (!finalVideoUrl) return;
        const nextItem: GalleryMediaOption = {
          id: `story-dev-${Date.now()}`,
          mediaType: 'video',
          label: file.name || 'ویدیو گالری',
          url: finalVideoUrl,
          posterUrl: posterUploaded,
          sourceLabel: 'گالری دستگاه',
        };
        setSelectedMedia(nextItem);
        onAddDeviceGalleryItems?.([
          {
            id: nextItem.id,
            mediaType: 'video',
            title: nextItem.label,
            url: finalVideoUrl,
            posterUrl: posterUploaded,
            durationSec: meta.durationSec ?? 15,
            resolutionLabel: 'HD Video',
            addedAt: 'انتخاب‌شده از دستگاه',
          },
        ]);
        setSourceTab('gallery');
      })();
      return;
    }

    void compressImageFileToWebP(file).then(async (compressed) => {
      const persistedUrl = await uploadMediaDataUrlToServer(compressed.dataUrl);
      const nextItem: GalleryMediaOption = {
        id: `story-dev-${Date.now()}`,
        mediaType: 'image',
        label: file.name || 'تصویر گالری',
        url: persistedUrl,
        sourceLabel: compressed.optimizationLabel || 'گالری دستگاه (WebP)',
      };
      setSelectedMedia(nextItem);
      onAddDeviceGalleryItems?.([
        {
          id: nextItem.id,
          mediaType: 'image',
          title: nextItem.label,
          url: persistedUrl,
          resolutionLabel:
            compressed.width > 0
              ? `${compressed.width}×${compressed.height} WebP`
              : 'WebP 8K',
          addedAt: compressed.optimizationLabel || 'انتخاب‌شده از دستگاه',
        },
      ]);
      setSourceTab('gallery');
    });
  };

  const activeTextBg =
    TEXT_STORY_BACKGROUNDS.find((bg) => bg.id === textBgId) ?? TEXT_STORY_BACKGROUNDS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setOfflineError('اتصال اینترنت برقرار نیست. برای انتشار استوری آنلاین باید به اینترنت متصل باشید.');
      return;
    }
    setOfflineError(null);
    const isTextStory = sourceTab === 'text';
    if (isTextStory) {
      if (!storyText.trim()) return;
    } else if (!selectedMedia) {
      return;
    }

    let builtPoll: PollData | undefined;
    if (pollEnabled) {
      const pollRes = createPollData({
        question: pollQuestion,
        options: pollOptions,
        createdBy: authorName,
      });
      if (!pollRes.ok || !pollRes.poll) {
        setPollError(pollRes.error ?? 'لطفاً پرسش و گزینه‌های نظرسنجی را تکمیل کنید.');
        return;
      }
      builtPoll = pollRes.poll;
    }

    setPollError(null);
    if (isTextStory) {
      onCreateStory(storyText.trim(), undefined, {
        mediaType: 'text',
        audienceScope,
        textBgColor: activeTextBg.cssGradient,
        textFontId,
        textColor,
        textAlign,
        poll: builtPoll,
      });
    } else if (selectedMedia) {
      const cleanCaption = caption.trim() || 'استوری جدید من';
      onCreateStory(
        cleanCaption,
        selectedMedia.mediaType === 'image' ? selectedMedia.url : selectedMedia.posterUrl,
        {
          mediaType: selectedMedia.mediaType,
          videoUrl: selectedMedia.mediaType === 'video' ? selectedMedia.url : undefined,
          audienceScope,
          poll: builtPoll,
        }
      );
    }

    setCaption('');
    setStoryText('');
    setSelectedMedia(null);
    setPollEnabled(false);
    setPollQuestion('');
    setPollOptions(['عالیه', 'خوبه']);
    stopCameraStream();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-story-title"
      data-testid="add-story-gallery-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4"
    >
      <div className="w-full max-w-4xl max-h-[94dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#0d1322] text-slate-100 border border-sky-400/20 shadow-[0_24px_80px_rgba(2,6,23,0.9)] overflow-hidden">
        {/* Midnight Glass Story Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#131b2e]/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(56,189,248,0.4)]">
              {sourceTab === 'camera' ? (
                <Camera className="w-4 h-4" />
              ) : sourceTab === 'text' ? (
                <Type className="w-4 h-4" />
              ) : (
                <FolderOpen className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h3
                id="add-story-title"
                className="text-sm sm:text-base font-black text-white truncate"
              >
                ثبت استوری جدید
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                استودیو مدرن گالری، دوربین یا متن رنگی · {toPersianDigits(storyDurationHours)} ساعته
              </p>
            </div>
          </div>

          {/* 3-Tab Switcher: گالری | دوربین | استوری متنی */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="tablist"
              aria-label="روش ثبت استوری"
              className="flex items-center gap-1 p-1 rounded-xl bg-[#090e1a] border border-white/10"
            >
              <button
                type="button"
                role="tab"
                data-testid="story-source-gallery-tab"
                aria-selected={sourceTab === 'gallery'}
                onClick={() => setSourceTab('gallery')}
                className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'gallery'
                    ? 'bg-sky-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>گالری</span>
              </button>
              <button
                type="button"
                role="tab"
                data-testid="story-source-camera-tab"
                aria-selected={sourceTab === 'camera'}
                onClick={() => setSourceTab('camera')}
                className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'camera'
                    ? 'bg-sky-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>دوربین</span>
              </button>
              <button
                type="button"
                role="tab"
                data-testid="story-source-text-tab"
                aria-selected={sourceTab === 'text'}
                onClick={() => setSourceTab('text')}
                className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  sourceTab === 'text'
                    ? 'bg-sky-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>استوری متنی</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                onClose();
              }}
              aria-label="بستن گالری استوری"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
        >
          <div className="lg:col-span-7 space-y-4">
            {offlineError && (
              <div
                role="alert"
                data-testid="story-offline-warning"
                className="rounded-2xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs font-bold text-rose-200 flex items-center gap-2"
              >
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>{offlineError}</span>
              </div>
            )}

            {sourceTab === 'text' ? (
              <div
                data-testid="add-story-text-panel"
                className="space-y-3.5 rounded-2xl bg-[#131b2e]/90 border border-white/10 p-4"
              >
                <div>
                  <label
                    htmlFor="text-story-body"
                    className="block text-xs font-extrabold text-slate-200 mb-1.5"
                  >
                    متن استوری شما
                  </label>
                  <textarea
                    id="text-story-body"
                    data-testid="text-story-input"
                    rows={4}
                    maxLength={280}
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                    placeholder="پیام، حس و حال یا متن خود را برای انتشار روی پس‌زمینه رنگی بنویسید..."
                    className="w-full p-3 rounded-xl border border-white/15 bg-[#090e1a] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>

                {/* Gradient Background Picker */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-sky-400" />
                    <span>انتخاب رنگ پس‌زمینه</span>
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {TEXT_STORY_BACKGROUNDS.map((bg) => {
                      const active = textBgId === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          data-testid={`text-story-bg-${bg.id}`}
                          onClick={() => {
                            setTextBgId(bg.id);
                            setTextColor(bg.defaultTextColor);
                          }}
                          aria-label={bg.label}
                          title={bg.label}
                          style={{ background: bg.cssGradient }}
                          className={`h-11 rounded-xl border-2 flex items-center justify-center cursor-pointer transition-transform ${
                            active
                              ? 'border-white scale-105 ring-2 ring-sky-400/50'
                              : 'border-white/25'
                          }`}
                        >
                          {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Selector */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Type className="w-3.5 h-3.5 text-sky-400" />
                    <span>انتخاب فونت متن</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {TEXT_STORY_FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`text-story-font-${f.id}`}
                        onClick={() => setTextFontId(f.id)}
                        style={{ fontFamily: f.cssFamily }}
                        className={`min-h-[34px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          textFontId === f.id
                            ? 'border-sky-400 bg-sky-400 text-slate-950 font-black'
                            : 'border-white/10 bg-[#090e1a] text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text Color & Alignment */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-300">
                      رنگ متن:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {TEXT_STORY_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setTextColor(c)}
                          aria-label={`رنگ متن ${c}`}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-full border cursor-pointer ${
                            textColor === c
                              ? 'border-white ring-2 ring-sky-400/60 scale-110'
                              : 'border-white/30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-[#090e1a] p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setTextAlign('center')}
                      aria-label="وسط‌چین"
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        textAlign === 'center'
                          ? 'bg-sky-400 text-slate-950 font-black'
                          : 'text-slate-300'
                      }`}
                    >
                      <AlignCenter className="w-3.5 h-3.5" />
                      <span>وسط</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextAlign('right')}
                      aria-label="راست‌چین"
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        textAlign === 'right'
                          ? 'bg-sky-400 text-slate-950 font-black'
                          : 'text-slate-300'
                      }`}
                    >
                      <AlignRight className="w-3.5 h-3.5" />
                      <span>راست</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : sourceTab === 'camera' ? (
              <div
                data-testid="add-story-camera-panel"
                className="rounded-2xl overflow-hidden bg-[#060911] border border-white/15 aspect-4/3 relative flex flex-col items-center justify-center p-4 text-center"
              >
                {cameraActive ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="relative z-10 mt-auto flex items-center gap-3">
                      <button
                        type="button"
                        data-testid="story-camera-capture-btn"
                        onClick={handleCaptureCameraPhoto}
                        className="min-h-[46px] px-5 rounded-full bg-sky-400 text-slate-950 text-xs font-black flex items-center gap-2 shadow-xl hover:brightness-105 cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>ثبت عکس باکیفیت</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3 max-w-sm">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-500/15 border border-sky-400/25 text-sky-400 flex items-center justify-center">
                      <Camera className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-slate-200 leading-relaxed">
                      {cameraError ?? 'در حال اتصال به دوربین باکیفیت دستگاه...'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => uploadInputRef.current?.click()}
                        className="min-h-[40px] px-4 rounded-xl bg-sky-400 hover:brightness-105 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>انتخاب عکس یا فیلم از گالری</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSourceTab('gallery')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        بازگشت به گالری
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-200 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-sky-400" />
                    <span>انتخاب عکس یا فیلم از دستگاه</span>
                  </span>

                  <button
                    type="button"
                    data-testid="story-gallery-upload-btn"
                    onClick={() => uploadInputRef.current?.click()}
                    className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 hover:brightness-105 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{selectedMedia ? 'تغییر فایل انتخابی' : 'انتخاب عکس یا فیلم'}</span>
                  </button>
                </div>

                {!selectedMedia ? (
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="w-full py-10 px-4 rounded-2xl border-2 border-dashed border-sky-400/25 hover:border-sky-400/60 bg-[#131b2e]/70 flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer transition-colors"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-extrabold text-slate-100">
                      برای ثبت استوری، عکس یا ویدیو را از دستگاه انتخاب کنید
                    </p>
                    <p className="text-[11px] text-slate-400">
                      تصاویر WebP و ویدیوها بدون به‌هم‌ریختگی روی سرور ذخیره می‌شوند
                    </p>
                  </button>
                ) : (
                  <div className="rounded-2xl overflow-hidden border border-sky-400/30 bg-[#131b2e]/90 p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-950 border border-white/10 shrink-0 flex items-center justify-center">
                        {previewBroken ? (
                          <Film className="w-6 h-6 text-sky-400" />
                        ) : selectedMedia.mediaType === 'video' ? (
                          <video
                            src={`${selectedMedia.url}#t=0.1`}
                            poster={selectedMedia.posterUrl}
                            muted
                            playsInline
                            preload="metadata"
                            onError={() => setPreviewBroken(true)}
                            className="w-full h-full object-cover bg-slate-950"
                          />
                        ) : (
                          <img
                            src={selectedMedia.url}
                            alt={selectedMedia.label}
                            referrerPolicy="no-referrer"
                            onError={() => setPreviewBroken(true)}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-white truncate">
                          {selectedMedia.label}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {selectedMedia.sourceLabel}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMedia(null);
                        setPreviewBroken(false);
                      }}
                      aria-label="حذف فایل انتخابی"
                      className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 text-xs font-bold cursor-pointer shrink-0"
                    >
                      حذف
                    </button>
                  </div>
                )}
              </div>
            )}

            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleUploadMedia}
              aria-label="انتخاب عکس یا ویدیو برای استوری"
              className="hidden"
            />

            {/* Audience Scope (Followers / All) */}
            <div className="space-y-2.5 rounded-2xl bg-[#131b2e]/90 border border-white/10 p-3.5">
              <span className="text-xs font-bold text-slate-300 block">
                مخاطبان مجاز برای مشاهده استوری
              </span>
              <div className="grid grid-cols-2 gap-2">
                {STORY_AUDIENCE_FILTERS.map((aud) => (
                  <button
                    key={aud.id}
                    type="button"
                    data-testid={`story-publish-audience-${aud.id}`}
                    onClick={() => setAudienceScope(aud.id)}
                    className={`min-h-[36px] px-2 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                      audienceScope === aud.id
                        ? 'border-sky-400 bg-sky-400 text-slate-950 font-black'
                        : 'border-white/10 bg-[#090e1a] text-slate-300 hover:text-white'
                    }`}
                  >
                    {aud.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Poll Toggle */}
            <div className="space-y-3 rounded-2xl bg-[#131b2e]/90 border border-white/10 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-200 flex items-center gap-1.5">
                  <BarChart2 className="w-4 h-4 text-sky-400" />
                  <span>افزودن نظرسنجی روی استوری</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pollEnabled}
                  data-testid="story-poll-toggle-btn"
                  onClick={() => {
                    setPollEnabled((v) => !v);
                    setPollError(null);
                  }}
                  className={`min-h-[32px] px-3 rounded-xl text-[11px] font-bold cursor-pointer ${
                    pollEnabled
                      ? 'bg-sky-400 text-slate-950 font-black'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {pollEnabled ? 'فعال' : 'افزودن'}
                </button>
              </div>

              {pollEnabled && (
                <div className="space-y-2">
                  <input
                    type="text"
                    data-testid="story-poll-question-input"
                    value={pollQuestion}
                    onChange={(e) => {
                      setPollQuestion(e.target.value);
                      setPollError(null);
                    }}
                    placeholder="پرسش نظرسنجی (مثلاً: نظرتون درباره این عکس چیه؟)"
                    className="w-full min-h-[40px] px-3 rounded-xl border border-white/15 bg-[#090e1a] text-xs text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-1">
                        <input
                          type="text"
                          data-testid={`story-poll-option-input-${idx}`}
                          value={opt}
                          onChange={(e) => {
                            const next = [...pollOptions];
                            next[idx] = e.target.value;
                            setPollOptions(next);
                            setPollError(null);
                          }}
                          placeholder={`گزینه ${toPersianDigits(idx + 1)}`}
                          className="flex-1 min-h-[38px] px-3 rounded-xl border border-white/15 bg-[#090e1a] text-xs text-white"
                        />
                        {pollOptions.length > 2 && (
                          <button
                            type="button"
                            aria-label="حذف گزینه"
                            onClick={() =>
                              setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-2 text-rose-400 hover:bg-rose-500/15 rounded-lg cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {pollOptions.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="text-[11px] font-bold text-sky-400 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>افزودن گزینه جدید</span>
                    </button>
                  )}
                  {pollError && (
                    <p role="alert" className="text-[11px] font-bold text-rose-400">
                      {pollError}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Caption (for image/video stories) */}
            {sourceTab !== 'text' && (
              <div>
                <label
                  htmlFor="story-caption"
                  className="block text-xs font-bold text-slate-300 mb-1.5"
                >
                  کپشن استوری (اختیاری)
                </label>
                <input
                  id="story-caption"
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="توضیح کوتاه روی استوری..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-[#131b2e] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={sourceTab === 'text' ? !storyText.trim() : !selectedMedia}
              data-testid="publish-story-btn"
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 text-sm font-black hover:brightness-105 disabled:opacity-40 transition-all cursor-pointer shadow-[0_6px_22px_rgba(56,189,248,0.28)]"
            >
              انتشار استوری ({toPersianDigits(storyDurationHours)} ساعته)
            </button>
          </div>

          {/* Minimal Live Preview */}
          <div className="lg:col-span-5 flex flex-col items-center gap-2.5">
            <div
              data-testid="add-story-live-preview"
              className="relative w-full max-w-[265px] aspect-3/4 rounded-3xl overflow-hidden bg-[#060911] border border-sky-400/25 shadow-2xl flex flex-col justify-between"
            >
              {sourceTab === 'text' ? (
                <div
                  className="absolute inset-0 flex items-center justify-center p-5"
                  style={{ background: activeTextBg.cssGradient }}
                >
                  <p
                    className="w-full text-lg font-extrabold leading-relaxed whitespace-pre-wrap break-words"
                    style={{
                      fontFamily: getStoryFontCss(textFontId),
                      color: textColor,
                      textAlign,
                    }}
                  >
                    {storyText.trim() || 'متن استوری شما اینجا نمایش داده می‌شود...'}
                  </p>
                </div>
              ) : selectedMedia?.mediaType === 'video' ? (
                <video
                  src={`${selectedMedia.url}#t=0.1`}
                  poster={selectedMedia.posterUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover bg-slate-950"
                />
              ) : selectedMedia && !previewBroken ? (
                <img
                  src={selectedMedia.url}
                  alt="پیش‌نمایش استوری انتخابی"
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewBroken(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-slate-400">
                  <ImageIcon className="w-10 h-10 mb-2 opacity-60 text-sky-400" />
                  <p className="text-xs font-bold">عکس یا ویدیو را انتخاب کنید</p>
                </div>
              )}
              <div
                className={`absolute inset-0 pointer-events-none ${
                  sourceTab === 'text'
                    ? 'bg-gradient-to-t from-black/50 via-transparent to-black/40'
                    : 'bg-gradient-to-t from-black/85 via-black/15 to-black/60'
                }`}
              />

              <div className="relative z-10 p-3 space-y-2">
                <div className="h-1 w-full rounded-full bg-white/85" />
                <div className="flex items-center gap-2">
                  <Avatar
                    initials={avatarInitials}
                    bgClass={avatarBg}
                    imageUrl={avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{authorName}</p>
                    <p className="text-[10px] text-white/80">
                      هم‌اکنون
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative z-10 p-3 space-y-2">
                {pollEnabled && (
                  <div
                    data-testid="add-story-poll-preview"
                    className="rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/25 p-2.5 space-y-1.5"
                  >
                    <p className="text-[11px] font-extrabold text-white truncate">
                      {pollQuestion.trim() || 'پرسش نظرسنجی شما...'}
                    </p>
                    <div className="space-y-1">
                      {pollOptions
                        .filter((o) => o.trim().length > 0)
                        .slice(0, 3)
                        .map((o, idx) => (
                          <div
                            key={idx}
                            className="px-2 py-1 rounded-lg bg-white/15 text-[10px] font-bold text-white truncate"
                          >
                            {o}
                          </div>
                        ))}
                    </div>
                  </div>
                )}
                {sourceTab !== 'text' && (
                  <p
                    data-testid="add-story-live-preview-caption"
                    className="text-xs text-white leading-relaxed line-clamp-3"
                  >
                    {caption.trim() || 'استوری جدید من'}
                  </p>
                )}
              </div>
            </div>
            <p className="text-[11px] font-semibold text-slate-400 text-center">
              پیش‌نمایش زنده استوری
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
