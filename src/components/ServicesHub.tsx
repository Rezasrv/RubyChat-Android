import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Clapperboard,
  Copy,
  Download,
  Eye,
  Hash,
  Heart,
  Layers,
  MessageSquare,
  Pause,
  Play,
  Search,
  Send,
  ShoppingBag,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { VitrinCategory, VitrinMediaItem } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import {
  extractTopHashtags,
  filterVitrinItems,
  formatCompactViewsFa,
  getItemHashtags,
  VITRIN_CATEGORIES,
} from '../utils/vitrinLogic';
import { OptimizedImage, OptimizedVideo } from './OptimizedMedia';

interface ServicesHubProps {
  vitrinItems: VitrinMediaItem[];
  onLikeVitrinItem?: (itemId: string) => void;
  onOpenAuthorProfile?: (authorHandle: string) => void;
  onPublishToVitrin?: (item: {
    title: string;
    caption: string;
    category: VitrinCategory;
    mediaType: 'image' | 'video';
    thumbnailUrl: string;
    videoUrl?: string;
    hashtags: string[];
  }) => void;
}

export const ServicesHub: React.FC<ServicesHubProps> = ({
  vitrinItems,
  onLikeVitrinItem,
  onOpenAuthorProfile,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<VitrinCategory>('برترین‌ها');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHashtag, setSelectedHashtag] = useState('');
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [burstIds, setBurstIds] = useState<Record<string, number>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [followedHandles, setFollowedHandles] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isPausedReel, setIsPausedReel] = useState(false);
  const [isMutedReel, setIsMutedReel] = useState(true);
  const [commentsOpenId, setCommentsOpenId] = useState<string | null>(null);
  const [itemComments, setItemComments] = useState<
    Record<string, Array<{ id: string; author: string; text: string; time: string }>>
  >({});
  const [commentDraft, setCommentDraft] = useState('');

  const reelsContainerRef = useRef<HTMLDivElement | null>(null);
  const reelSlideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const touchStartYRef = useRef<number | null>(null);

  const topHashtags = useMemo(() => extractTopHashtags(vitrinItems, 8), [vitrinItems]);

  const visibleItems = useMemo(
    () => filterVitrinItems(vitrinItems, selectedCategory, searchQuery, selectedHashtag),
    [vitrinItems, selectedCategory, searchQuery, selectedHashtag]
  );

  const activeIndex = activeItemId ? visibleItems.findIndex((i) => i.id === activeItemId) : -1;
  const activeItem = activeIndex >= 0 ? visibleItems[activeIndex] : null;

  // Scroll selected reel into view cleanly when opening fullscreen Reels viewer
  useEffect(() => {
    if (!activeItemId) return;
    setIsPausedReel(false);
    setCommentsOpenId(null);
    const el = reelSlideRefs.current[activeItemId];
    if (el) {
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, [activeItemId]);

  // Keyboard Up / Down navigation inside Reels viewer
  useEffect(() => {
    if (!activeItemId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveItemId(null);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        goToReelOffset(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goToReelOffset(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const goToReelOffset = (delta: number) => {
    if (visibleItems.length === 0) return;
    const curIdx = activeIndex >= 0 ? activeIndex : 0;
    const targetIdx = Math.min(visibleItems.length - 1, Math.max(0, curIdx + delta));
    const targetItem = visibleItems[targetIdx];
    if (!targetItem) return;
    setActiveItemId(targetItem.id);
    reelSlideRefs.current[targetItem.id]?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleToggleLike = (itemId: string) => {
    const nextLiked = !likedIds[itemId];
    setLikedIds((prev) => ({ ...prev, [itemId]: nextLiked }));
    if (nextLiked) {
      setBurstIds((prev) => ({ ...prev, [itemId]: (prev[itemId] ?? 0) + 1 }));
      onLikeVitrinItem?.(itemId);
    }
  };

  const handleAddExploreComment = (e: React.FormEvent, itemId: string) => {
    e.preventDefault();
    const clean = commentDraft.trim();
    if (!clean) return;
    setItemComments((prev) => ({
      ...prev,
      [itemId]: [
        ...(prev[itemId] ?? []),
        {
          id: `vc-${Date.now()}`,
          author: 'شما',
          text: clean,
          time: 'هم‌اکنون',
        },
      ],
    }));
    setCommentDraft('');
  };

  const handleDownloadActiveMedia = (item: VitrinMediaItem) => {
    const src = item.mediaType === 'video' && item.videoUrl ? item.videoUrl : item.thumbnailUrl;
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    a.download = `${item.title.slice(0, 24).replace(/\s+/g, '_') || 'rubichat_vitrin'}.${
      item.mediaType === 'video' ? 'mp4' : 'jpg'
    }`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleCopyExploreLink = (item: VitrinMediaItem) => {
    const url = `${window.location.origin}/?vitrin=${encodeURIComponent(item.id)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 2000);
  };

  const handleReelsScroll = () => {
    const container = reelsContainerRef.current;
    if (!container || visibleItems.length === 0) return;
    const height = container.clientHeight;
    if (height <= 0) return;
    const idx = Math.round(container.scrollTop / height);
    const candidate = visibleItems[idx];
    if (candidate && candidate.id !== activeItemId) {
      setActiveItemId(candidate.id);
    }
  };

  return (
    <div
      data-testid="vitrin-explore-root"
      className="flex-1 h-full overflow-y-auto bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-28 lg:pb-10"
      dir="rtl"
    >
      {/* Brand-New Vitrin Editorial Header */}
      <header className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 px-4 sm:px-6 pt-4 pb-3 space-y-3">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-xl font-black tracking-tight text-slate-950 dark:text-white">
              ویترین و ریلز
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ویترین ویدیوها و پست‌های پربازدید بالای ۱٬۰۰۰ بازدید
            </p>
          </div>

          <div className="relative flex-1 sm:max-w-xs flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در ویترین و #هشتگ..."
              aria-label="جستجو در ویترین"
              className="w-full h-10 pr-10 pl-9 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 focus:border-teal-600 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="پاک کردن جستجو"
                className="absolute left-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Clean Segmented Vitrin Category Tabs */}
        <div className="max-w-5xl mx-auto flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 overflow-x-auto no-scrollbar">
          {VITRIN_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                data-testid={`vitrin-cat-${category}`}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[36px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {category === 'فروشگاه' && <ShoppingBag className="w-3.5 h-3.5" />}
                <span>{category}</span>
              </button>
            );
          })}
        </div>

        {/* Clean Typographic Hashtag Selector */}
        {topHashtags.length > 0 && (
          <div
            data-testid="vitrin-hashtag-bar"
            className="max-w-5xl mx-auto flex items-center gap-3 overflow-x-auto no-scrollbar pt-0.5"
          >
            <button
              type="button"
              onClick={() => setSelectedHashtag('')}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                selectedHashtag === ''
                  ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Hash className="w-3 h-3" />
              <span>همه هشتگ‌ها</span>
            </button>
            {topHashtags.map((tag) => {
              const active = selectedHashtag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  data-testid={`vitrin-tag-${tag}`}
                  onClick={() => setSelectedHashtag(active ? '' : tag)}
                  className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-teal-600 text-white'
                      : 'text-teal-700 dark:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Modern Dense Explore Mosaic Grid (>= 1000 views) */}
      <div className="max-w-5xl mx-auto px-2 sm:px-6 pt-4">
        {visibleItems.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
            <Eye className="w-8 h-8 mx-auto opacity-50" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
              محتوایی با بالای ۱٬۰۰۰ بازدید در این بخش پیدا نشد
            </p>
            <p className="text-xs">
              پست‌های پربازدید به‌صورت خودکار وارد گالری ویترین می‌شوند.
            </p>
          </div>
        ) : (
          <div
            data-testid="vitrin-media-grid"
            className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4"
          >
            {visibleItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`vitrin-tile-${item.id}`}
                onClick={() => setActiveItemId(item.id)}
                className="group relative aspect-[4/5] rounded-2xl bg-slate-900 overflow-hidden text-right cursor-pointer focus:outline-none shadow-sm"
              >
                <OptimizedImage
                  src={item.thumbnailUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

                <span className="absolute top-2.5 left-2.5 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">
                  {item.mediaType === 'video' ? (
                    <Clapperboard className="w-3.5 h-3.5" />
                  ) : item.isCarousel ? (
                    <Layers className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </span>

                {item.overlayCaption && (
                  <div className="absolute bottom-9 inset-x-2 flex justify-center pointer-events-none">
                    <span className="px-2.5 py-0.5 rounded-lg bg-white/95 text-slate-950 text-[10px] sm:text-[11px] font-extrabold shadow truncate max-w-full">
                      {item.overlayCaption}
                    </span>
                  </div>
                )}

                <div className="absolute bottom-2.5 right-2.5 left-2.5 flex items-center justify-between text-[11px] font-bold text-white drop-shadow tabular-nums">
                  <span className="truncate">{item.authorName}</span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <Eye className="w-3 h-3" />
                    <span>{formatCompactViewsFa(item.viewsCount)}</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Vertical Swipe Reels Viewer (Pull/Scroll/Swipe down -> Next Reel) */}
      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="پخش تمام‌صفحه ریلز ویترین"
          data-testid="vitrin-explore-viewer-modal"
          className="fixed inset-0 z-50 bg-black text-white flex flex-col"
        >
          {/* Floating Reels Header */}
          <div className="absolute top-0 inset-x-0 z-30 px-4 py-3 bg-gradient-to-b from-black/80 via-black/35 to-transparent flex items-center justify-between gap-3 pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                data-testid="vitrin-close-viewer-btn"
                onClick={() => setActiveItemId(null)}
                aria-label="بازگشت به ویترین"
                className="w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <span dir="ltr" className="text-base font-black tracking-tight text-white">
                Reels
              </span>
              <span className="text-[11px] text-white/75 tabular-nums">
                {toPersianDigits(activeIndex + 1)} / {toPersianDigits(visibleItems.length)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => setIsMutedReel((m) => !m)}
                aria-label={isMutedReel ? 'وصل صدا' : 'بی‌صدا'}
                className="w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                {isMutedReel ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {activeIndex > 0 && (
                <button
                  type="button"
                  data-testid="vitrin-prev-item-btn"
                  onClick={() => goToReelOffset(-1)}
                  aria-label="ویدیوی قبلی"
                  className="w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              )}
              {activeIndex < visibleItems.length - 1 && (
                <button
                  type="button"
                  data-testid="vitrin-next-item-btn"
                  onClick={() => goToReelOffset(1)}
                  aria-label="ویدیوی بعدی"
                  className="w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Vertical Snap Scroll Reels Feed */}
          <div
            ref={reelsContainerRef}
            data-testid="vitrin-reels-scroller"
            onScroll={handleReelsScroll}
            onTouchStart={(e) => {
              touchStartYRef.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartYRef.current === null) return;
              const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
              const delta = touchStartYRef.current - endY;
              touchStartYRef.current = null;
              if (Math.abs(delta) > 48) {
                goToReelOffset(delta > 0 ? 1 : -1);
              }
            }}
            className="flex-1 h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory no-scrollbar"
          >
            {visibleItems.map((item) => {
              const isLiked = Boolean(likedIds[item.id]);
              const isSaved = Boolean(savedIds[item.id]);
              const isFollowing = Boolean(followedHandles[item.authorHandle]);
              const burstKey = burstIds[item.id] ?? 0;
              const totalCommentsCount =
                item.commentsCount + (itemComments[item.id]?.length ?? 0);
              const commentsOpen = commentsOpenId === item.id;

              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    reelSlideRefs.current[item.id] = el;
                  }}
                  data-testid={`vitrin-reel-slide-${item.id}`}
                  className="relative h-[100dvh] w-full snap-start snap-always flex items-center justify-center overflow-hidden bg-black"
                >
                  {/* Full-bleed Video / Animated Showcase Player */}
                  <div
                    onClick={() => setIsPausedReel((p) => !p)}
                    onDoubleClick={() => {
                      if (!isLiked) handleToggleLike(item.id);
                    }}
                    className="relative w-full max-w-md h-full mx-auto bg-slate-950 overflow-hidden cursor-pointer flex items-center justify-center"
                  >
                    {item.mediaType === 'video' && item.videoUrl ? (
                      <OptimizedVideo
                        src={item.videoUrl}
                        poster={item.thumbnailUrl}
                        eager={item.id === activeItemId}
                        autoPlay={item.id === activeItemId && !isPausedReel}
                        loop
                        muted={isMutedReel}
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <motion.img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        loading={item.id === activeItemId ? 'eager' : 'lazy'}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        animate={
                          item.mediaType === 'video' && !isPausedReel
                            ? { scale: [1, 1.07, 1] }
                            : { scale: 1 }
                        }
                        transition={{
                          duration: 9,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="w-full h-full object-cover"
                      />
                    )}

                    {/* Cinematic Gradient Scrims */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/55 pointer-events-none" />

                    {/* Center Overlay Caption & Pause Indicator */}
                    {item.overlayCaption && (
                      <div className="absolute inset-x-6 bottom-48 flex justify-center pointer-events-none">
                        <span className="px-3.5 py-1.5 rounded-2xl bg-white/95 text-slate-950 text-xs sm:text-sm font-extrabold shadow-xl text-center">
                          {item.overlayCaption}
                        </span>
                      </div>
                    )}

                    {isPausedReel && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white">
                          <Play className="w-7 h-7" />
                        </span>
                      </div>
                    )}

                    {/* Double-tap / Heart-Burst Center Feedback */}
                    <AnimatePresence>
                      {burstKey > 0 && (
                        <motion.div
                          key={burstKey}
                          initial={{ scale: 0.4, opacity: 0.95 }}
                          animate={{ scale: 1.5, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
                          className="absolute inset-0 flex items-center justify-center pointer-events-none"
                        >
                          <Heart className="w-20 h-20 text-rose-500 fill-rose-500 drop-shadow-2xl" />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Left Side Vertical Action Column (RTL: left edge, matching Reels UI) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute left-3 bottom-24 z-20 flex flex-col items-center gap-4"
                    >
                      <button
                        type="button"
                        data-testid="vitrin-like-btn"
                        onClick={() => handleToggleLike(item.id)}
                        aria-label="پسندیدن"
                        className="relative flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <motion.span
                          animate={isLiked ? { scale: [1, 1.35, 1] } : { scale: 1 }}
                          transition={{ duration: 0.3 }}
                          className={`w-11 h-11 rounded-full bg-black/45 backdrop-blur-xs flex items-center justify-center ${
                            isLiked ? 'text-rose-500' : 'text-white'
                          }`}
                        >
                          <Heart className={`w-6 h-6 ${isLiked ? 'fill-current' : ''}`} />
                        </motion.span>
                        <span className="text-[11px] font-bold tabular-nums drop-shadow">
                          {toPersianDigits(
                            (item.likesCount + (isLiked ? 1 : 0)).toLocaleString('en-US')
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="vitrin-comments-toggle-btn"
                        onClick={() =>
                          setCommentsOpenId((cur) => (cur === item.id ? null : item.id))
                        }
                        aria-label="دیدگاه‌ها"
                        className="flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <span className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-xs flex items-center justify-center text-white">
                          <MessageSquare className="w-6 h-6" />
                        </span>
                        <span className="text-[11px] font-bold tabular-nums drop-shadow">
                          {toPersianDigits(totalCommentsCount)}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="vitrin-bookmark-btn"
                        onClick={() =>
                          setSavedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        aria-label="ذخیره پست ویترین"
                        className="flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <span
                          className={`w-11 h-11 rounded-full bg-black/45 backdrop-blur-xs flex items-center justify-center ${
                            isSaved ? 'text-amber-400' : 'text-white'
                          }`}
                        >
                          <Bookmark className={`w-6 h-6 ${isSaved ? 'fill-current' : ''}`} />
                        </span>
                        <span className="text-[10px] font-bold">ذخیره</span>
                      </button>

                      <button
                        type="button"
                        data-testid="vitrin-copy-link-btn"
                        onClick={() => handleCopyExploreLink(item)}
                        aria-label="کپی لینک"
                        className="flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-xs flex items-center justify-center text-white">
                          {copiedId === item.id ? (
                            <Check className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <Copy className="w-5 h-5" />
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="vitrin-download-media-btn"
                        onClick={() => handleDownloadActiveMedia(item)}
                        aria-label="دانلود رسانه"
                        className="flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-xs flex items-center justify-center text-white">
                          <Download className="w-5 h-5" />
                        </span>
                      </button>
                    </div>

                    {/* Bottom Creator Info + Caption + Swipe Down Cue + Inline Comment Bar */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute inset-x-0 bottom-0 z-20 p-4 pl-16 space-y-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveItemId(null);
                            onOpenAuthorProfile?.(item.authorHandle);
                          }}
                          className="flex items-center gap-2 min-w-0 cursor-pointer"
                        >
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-500 to-sky-500 border-2 border-white/70 text-white text-xs font-black flex items-center justify-center shrink-0">
                            {item.authorName.slice(0, 2)}
                          </div>
                          <div className="min-w-0 text-right">
                            <p className="text-xs font-extrabold text-white truncate">
                              {item.authorName}
                            </p>
                            <p dir="ltr" className="text-[11px] text-white/75 truncate text-right">
                              {item.authorHandle}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          data-testid="vitrin-follow-creator-btn"
                          onClick={() =>
                            setFollowedHandles((prev) => ({
                              ...prev,
                              [item.authorHandle]: !prev[item.authorHandle],
                            }))
                          }
                          className={`min-h-[32px] px-3 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                            isFollowing
                              ? 'bg-white/20 border-white/35 text-white'
                              : 'bg-transparent border-white/75 text-white hover:bg-white/15'
                          }`}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>دنبال‌شده</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>دنبال کردن</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsPausedReel((p) => !p)}
                          aria-label={isPausedReel ? 'ادامه پخش' : 'توقف'}
                          className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white cursor-pointer"
                        >
                          {isPausedReel ? (
                            <Play className="w-3.5 h-3.5" />
                          ) : (
                            <Pause className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-white line-clamp-1">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-white/85 line-clamp-2 leading-relaxed">
                          {item.caption}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {getItemHashtags(item).slice(0, 4).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              setSelectedHashtag(tag);
                              setActiveItemId(null);
                            }}
                            className="text-[11px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                          >
                            {tag}
                          </button>
                        ))}
                        {activeIndex < visibleItems.length - 1 && (
                          <button
                            type="button"
                            onClick={() => goToReelOffset(1)}
                            className="mr-auto text-[11px] font-bold text-white/80 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <span>بکشید پایین / ویدیوی بعدی</span>
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Quick Inline Comment Input */}
                      <form
                        onSubmit={(e) => handleAddExploreComment(e, item.id)}
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="افزودن نظر..."
                          className="flex-1 min-h-[38px] px-3.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs text-white placeholder:text-white/70 outline-none focus:border-white/50"
                        />
                        {commentDraft.trim() && (
                          <button
                            type="submit"
                            className="min-h-[38px] px-3.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer border border-white/25"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>ثبت</span>
                          </button>
                        )}
                      </form>
                    </div>

                    {/* Slide-up Comments Drawer Inside Reel */}
                    {commentsOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-x-0 bottom-0 z-30 rounded-t-3xl bg-slate-950/95 border-t border-white/15 p-4 max-h-[55dvh] flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-extrabold text-white">
                            دیدگاه‌ها ({toPersianDigits(totalCommentsCount)})
                          </h4>
                          <button
                            type="button"
                            onClick={() => setCommentsOpenId(null)}
                            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex-1 overflow-y-auto space-y-2">
                          {(itemComments[item.id] ?? []).length === 0 ? (
                            <p className="text-xs text-slate-400 text-center py-6">
                              اولین دیدگاه را درباره این ویدیو بنویسید!
                            </p>
                          ) : (
                            (itemComments[item.id] ?? []).map((c) => (
                              <div
                                key={c.id}
                                className="px-3 py-2 rounded-xl bg-white/10 text-xs flex items-center justify-between gap-2"
                              >
                                <p className="text-white">
                                  <span className="font-bold text-teal-300 ml-1.5">
                                    {c.author}:
                                  </span>
                                  {c.text}
                                </p>
                                <span className="text-[10px] text-white/60 shrink-0">
                                  {c.time}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
