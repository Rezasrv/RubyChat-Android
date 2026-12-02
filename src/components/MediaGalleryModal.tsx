import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Film,
  Image as ImageIcon,
  Images,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { Chat } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import {
  countChatMedia,
  extractChatMediaGallery,
  type MediaGalleryFilter,
  type MediaGalleryItem,
} from '../utils/mediaGalleryLogic';

interface MediaGalleryModalProps {
  open: boolean;
  chat: Chat;
  onClose: () => void;
  onJumpToMessage: (messageId: string) => void;
}

function formatDurationFa(sec?: number): string {
  const s = Math.max(1, Math.round(sec ?? 15));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${toPersianDigits(mins)}:${toPersianDigits(String(rem).padStart(2, '0'))}`;
}

export const MediaGalleryModal: React.FC<MediaGalleryModalProps> = ({
  open,
  chat,
  onClose,
  onJumpToMessage,
}) => {
  const [filter, setFilter] = useState<MediaGalleryFilter>('all');
  const [previewItem, setPreviewItem] = useState<MediaGalleryItem | null>(null);
  const [isSimVideoPlaying, setIsSimVideoPlaying] = useState(true);

  const counts = useMemo(() => countChatMedia(chat), [chat]);
  const items = useMemo(
    () => extractChatMediaGallery(chat, filter),
    [chat, filter]
  );

  if (!open) return null;

  const isRealVideoStream = (url: string) =>
    url.startsWith('data:video/') || url.startsWith('blob:') || /\.(mp4|webm|ogg)$/i.test(url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-gallery-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Images className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="media-gallery-title"
                className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate"
              >
                گالری رسانه‌های «{chat.title}»
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {toPersianDigits(counts.images)} تصویر · {toPersianDigits(counts.videos)} ویدیو
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPreviewItem(null);
              onClose();
            }}
            aria-label="بستن گالری رسانه‌ها"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label="فیلتر نوع رسانه"
          className="px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0"
        >
          {(
            [
              { id: 'all', label: 'همه رسانه‌ها', count: counts.total, icon: Images },
              { id: 'image', label: 'تصاویر', count: counts.images, icon: ImageIcon },
              { id: 'video', label: 'ویدیوها', count: counts.videos, icon: Film },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {toPersianDigits(tab.count)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {previewItem ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  بازگشت به شبکه رسانه‌ها
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetId = previewItem.messageId;
                    setPreviewItem(null);
                    onJumpToMessage(targetId);
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>نمایش در گفتگو</span>
                </button>
              </div>

              <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
                {previewItem.mediaType === 'video' ? (
                  isRealVideoStream(previewItem.url) ? (
                    <video
                      src={previewItem.url}
                      poster={previewItem.posterUrl}
                      controls
                      autoPlay
                      className="w-full max-h-[55dvh] object-contain mx-auto bg-black"
                    />
                  ) : (
                    <div className="relative aspect-video max-h-[55dvh] w-full flex items-center justify-center bg-slate-950 overflow-hidden">
                      {previewItem.posterUrl && (
                        <img
                          src={previewItem.posterUrl}
                          alt={previewItem.caption || 'پیش‌نمایش ویدیو'}
                          className={`w-full h-full object-cover transition-transform duration-700 ${
                            isSimVideoPlaying ? 'scale-105 brightness-90' : 'scale-100 brightness-75'
                          }`}
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30 flex flex-col justify-between p-4">
                        <div className="flex items-center justify-between text-white text-xs">
                          <span className="px-2.5 py-1 rounded-lg bg-black/55 font-bold flex items-center gap-1.5">
                            <Film className="w-3.5 h-3.5 text-teal-400" />
                            <span>پخش‌کننده ویدیوی روبی‌چت</span>
                          </span>
                          <span className="px-2 py-1 rounded-lg bg-black/55 tabular-nums font-semibold">
                            {formatDurationFa(previewItem.durationSec)}
                          </span>
                        </div>

                        <div className="flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setIsSimVideoPlaying((p) => !p)}
                            aria-label={isSimVideoPlaying ? 'توقف ویدیو' : 'پخش ویدیو'}
                            className="w-16 h-16 rounded-full bg-slate-950/90 hover:bg-slate-800 text-white border border-white/25 flex items-center justify-center shadow-xl cursor-pointer transition-transform hover:scale-105"
                          >
                            {isSimVideoPlaying ? (
                              <Pause className="w-7 h-7" />
                            ) : (
                              <Play className="w-7 h-7 translate-x-[-1px]" />
                            )}
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
                            <div
                              className={`h-full bg-teal-400 rounded-full transition-all duration-1000 ${
                                isSimVideoPlaying ? 'w-2/3' : 'w-1/3'
                              }`}
                            />
                          </div>
                          <p className="text-[11px] text-white/80">
                            {isSimVideoPlaying ? 'در حال پخش پیش‌نمایش ویدیو' : 'متوقف شده'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  <img
                    src={previewItem.url}
                    alt={previewItem.caption || 'تصویر گفتگو'}
                    className="w-full max-h-[55dvh] object-contain mx-auto bg-slate-950"
                  />
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    ارسال‌کننده: {previewItem.senderName}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {previewItem.timestamp}
                  </span>
                </div>
                {previewItem.caption && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {previewItem.caption}
                  </p>
                )}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                {filter === 'video' ? (
                  <Film className="w-7 h-7" />
                ) : (
                  <ImageIcon className="w-7 h-7" />
                )}
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {filter === 'image'
                  ? 'هیچ تصویری در این گفتگو ارسال نشده است'
                  : filter === 'video'
                    ? 'هیچ ویدیویی در این گفتگو ارسال نشده است'
                    : 'هنوز هیچ تصویر یا ویدیویی در این گفتگو به اشتراک گذاشته نشده است'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تصاویر و ویدیوهایی که در این گفتگو ارسال شوند به‌صورت خودکار در اینجا دسته‌بندی می‌شوند.
              </p>
            </div>
          ) : (
            <div
              data-testid="media-gallery-grid"
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5"
            >
              {items.map((item) => {
                const thumbSrc =
                  item.mediaType === 'video' ? item.posterUrl || item.url : item.url;
                const showNativeVideoThumb =
                  item.mediaType === 'video' && !item.posterUrl && isRealVideoStream(item.url);

                return (
                  <div
                    key={item.messageId}
                    data-testid={`media-card-${item.messageId}`}
                    data-media-type={item.mediaType}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 overflow-hidden flex flex-col justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsSimVideoPlaying(true);
                        setPreviewItem(item);
                      }}
                      aria-label={`مشاهده ${item.mediaType === 'video' ? 'ویدیو' : 'تصویر'} از ${item.senderName}`}
                      className="relative aspect-4/3 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden group cursor-pointer text-right"
                    >
                      {showNativeVideoThumb ? (
                        <video
                          src={item.url}
                          muted
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={thumbSrc}
                          alt={item.caption || (item.mediaType === 'video' ? 'پیش‌نمایش ویدیو' : 'تصویر')}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )}

                      {item.mediaType === 'video' ? (
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-black/65 text-white flex items-center justify-center shadow-md group-hover:bg-teal-600 transition-colors">
                            <Play className="w-5 h-5 translate-x-[-1px]" />
                          </span>
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px] font-bold tabular-nums flex items-center gap-1">
                            <Film className="w-3 h-3 text-teal-300" />
                            <span>{formatDurationFa(item.durationSec)}</span>
                          </span>
                        </div>
                      ) : (
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-semibold flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" />
                          <span>تصویر</span>
                        </span>
                      )}
                    </button>

                    <div className="p-3 space-y-2">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                            {item.senderName}
                          </span>
                          <span className="tabular-nums shrink-0">{item.timestamp}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {item.caption || (item.mediaType === 'video' ? 'ویدیوی ارسالی' : 'تصویر ارسالی')}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onJumpToMessage(item.messageId)}
                        className="w-full min-h-[34px] px-2.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-bold hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>نمایش در گفتگو</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
