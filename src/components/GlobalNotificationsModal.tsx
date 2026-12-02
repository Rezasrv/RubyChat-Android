import React, { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  Bell,
  CheckCircle2,
  Loader2,
  Megaphone,
  Rocket,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { GlobalBroadcastItem, GlobalBroadcastKind } from '../types/rubika';
import { getCurrentPersianTimeLabel, toPersianDigits } from '../utils/chatLogic';
import {
  compareSemver,
  getLatestAppUpdateBroadcast,
  markAppVersionDownloaded,
  markAppVersionInstalled,
  readDownloadedAppVersion,
} from '../utils/ownerAppsLogic';

interface GlobalNotificationsModalProps {
  open: boolean;
  onClose: () => void;
  isOwner: boolean;
  broadcasts: GlobalBroadcastItem[];
  installedVersion: string;
  latestAppVersion: string;
  seenBroadcastIds: string[];
  ownerName: string;
  ownerHandle: string;
  onMarkAllSeen: (ids: string[]) => void;
  onPublishBroadcast: (item: GlobalBroadcastItem) => Promise<void> | void;
  onApplyAppUpdate: (nextVersion: string) => void;
}

export const GlobalNotificationsModal: React.FC<GlobalNotificationsModalProps> = ({
  open,
  onClose,
  isOwner,
  broadcasts,
  installedVersion,
  latestAppVersion,
  seenBroadcastIds,
  ownerName,
  ownerHandle,
  onMarkAllSeen,
  onPublishBroadcast,
  onApplyAppUpdate,
}) => {
  const [kind, setKind] = useState<GlobalBroadcastKind>('announcement');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [version, setVersion] = useState('8.1.0');
  const [error, setError] = useState('');
  const [updateAppliedNotice, setUpdateAppliedNotice] = useState('');
  const [downloadState, setDownloadState] = useState<
    'idle' | 'downloading' | 'downloaded' | 'installed'
  >('idle');
  const [downloadProgress, setDownloadProgress] = useState(0);

  const pendingUpdateBroadcast = getLatestAppUpdateBroadcast(broadcasts, installedVersion);
  const effectiveLatestVersion = pendingUpdateBroadcast?.version ?? latestAppVersion;
  const hasNewerVersion = compareSemver(effectiveLatestVersion, installedVersion) > 0;

  useEffect(() => {
    if (!open || broadcasts.length === 0) return;
    const unseen = broadcasts.filter((b) => !seenBroadcastIds.includes(b.id)).map((b) => b.id);
    if (unseen.length > 0) {
      onMarkAllSeen(unseen);
    }
  }, [open, broadcasts, seenBroadcastIds, onMarkAllSeen]);

  useEffect(() => {
    if (!open) return;
    if (!hasNewerVersion) {
      setDownloadState('idle');
      setDownloadProgress(0);
      return;
    }
    const downloadedVer = readDownloadedAppVersion();
    if (downloadedVer && compareSemver(downloadedVer, effectiveLatestVersion) >= 0) {
      setDownloadState('downloaded');
      setDownloadProgress(100);
    } else {
      setDownloadState('idle');
      setDownloadProgress(0);
    }
  }, [open, hasNewerVersion, effectiveLatestVersion]);

  useEffect(() => {
    if (downloadState !== 'downloading') return;
    const id = window.setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) return 100;
        const next = Math.min(100, prev + 25);
        if (next >= 100) {
          window.clearInterval(id);
          markAppVersionDownloaded(effectiveLatestVersion);
          setDownloadState('downloaded');
        }
        return next;
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [downloadState, effectiveLatestVersion]);

  if (!open) return null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      setError('لطفاً عنوان و متن اطلاعیه را کامل بنویسید.');
      return;
    }
    if (kind === 'app_update' && !/^\d+\.\d+(\.\d+)?$/.test(version.trim())) {
      setError('شماره نسخه باید مانند 8.1.0 وارد شود.');
      return;
    }

    const item: GlobalBroadcastItem = {
      id: `bc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kind,
      title: cleanTitle,
      body: cleanBody,
      version: kind === 'app_update' ? version.trim() : undefined,
      authorName: ownerName,
      authorHandle: ownerHandle,
      createdAtMs: Date.now(),
      createdAtLabel: `امروز · ${getCurrentPersianTimeLabel()}`,
    };
    await onPublishBroadcast(item);
    setTitle('');
    setBody('');
    setError('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اعلان‌های همگانی و به‌روزرسانی برنامه"
      data-testid="global-notifications-modal"
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-3xl bg-[#101624] text-white border border-sky-400/20 shadow-[0_24px_70px_rgba(2,6,23,0.85)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2 bg-[#161e30]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black">اعلان‌های همگانی و بروزرسانی</h3>
              <p
                data-testid="modal-installed-version-label"
                className="text-[11px] text-slate-300 tabular-nums"
              >
                نسخه فعلی نصب‌شده: {toPersianDigits(installedVersion)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن اعلان‌ها"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Active 2-Step Update Banner */}
          {hasNewerVersion && (
            <div
              data-testid="pending-app-update-banner"
              className="rounded-2xl p-4 bg-gradient-to-br from-sky-500/18 via-indigo-500/14 to-slate-900/75 border border-sky-400/35 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-black text-sky-300">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {downloadState === 'downloaded'
                        ? `نسخه ${toPersianDigits(effectiveLatestVersion)} دانلود و آماده نصب است`
                        : 'نسخه جدید روبی‌چت آماده است!'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {pendingUpdateBroadcast?.body ||
                      `نسخه ${toPersianDigits(effectiveLatestVersion)} منتشر شده است. همین حالا داخل برنامه به‌روزرسانی کنید.`}
                  </p>
                </div>
              </div>

              {downloadState === 'downloading' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-sky-200 tabular-nums">
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>در حال دانلود بسته بروزرسانی...</span>
                    </span>
                    <span>{toPersianDigits(downloadProgress)}٪</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-200"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {downloadState === 'idle' && (
                <button
                  type="button"
                  data-testid="download-app-update-btn"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                      setUpdateAppliedNotice('برای دانلود بروزرسانی، اتصال اینترنت را بررسی کنید.');
                      return;
                    }
                    setUpdateAppliedNotice('');
                    setDownloadProgress(15);
                    setDownloadState('downloading');
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 text-xs font-black flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 shadow-[0_6px_20px_rgba(56,189,248,0.3)]"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>
                    دانلود بروزرسانی نسخه {toPersianDigits(effectiveLatestVersion)}
                  </span>
                </button>
              )}

              {downloadState === 'downloaded' && (
                <button
                  type="button"
                  data-testid="apply-app-update-btn"
                  onClick={() => {
                    markAppVersionInstalled(effectiveLatestVersion);
                    onApplyAppUpdate(effectiveLatestVersion);
                    setDownloadState('installed');
                    setUpdateAppliedNotice(
                      `نسخه ${toPersianDigits(effectiveLatestVersion)} با موفقیت نصب و فعال شد.`
                    );
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 text-xs font-black flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 shadow-[0_6px_20px_rgba(52,211,153,0.3)]"
                >
                  <Rocket className="w-4 h-4" />
                  <span>نصب و باز کردن نسخه جدید</span>
                </button>
              )}
            </div>
          )}

          {updateAppliedNotice && (
            <div
              data-testid="update-applied-confirmation"
              className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-xs font-bold text-emerald-200 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{updateAppliedNotice}</span>
            </div>
          )}

          {/* Owner Broadcast & Release Publisher */}
          {isOwner && (
            <form
              onSubmit={handlePublish}
              data-testid="owner-broadcast-form"
              className="rounded-2xl bg-[#1c2733] border border-white/10 p-4 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-black text-sky-300">
                <Megaphone className="w-4 h-4" />
                <span>ارسال اعلان همگانی / انتشار نسخه جدید (ویژه مالک)</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setKind('announcement')}
                  className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer ${
                    kind === 'announcement'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  اطلاعیه همگانی مالک
                </button>
                <button
                  type="button"
                  data-testid="broadcast-kind-update-btn"
                  onClick={() => setKind('app_update')}
                  className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer ${
                    kind === 'app_update'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  انتشار نسخه جدید برنامه
                </button>
              </div>

              {kind === 'app_update' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    شماره نسخه جدید
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    data-testid="broadcast-version-input"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="8.1.0"
                    className="w-full min-h-[38px] px-3 rounded-xl bg-[#0e1621] border border-white/15 text-xs text-white text-left"
                  />
                </div>
              )}

              <input
                type="text"
                data-testid="broadcast-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === 'app_update'
                    ? 'عنوان آپدیت (مثلاً: نسخه جدید ۸.۱.۰ منتشر شد)'
                    : 'عنوان اطلاعیه برای همه کاربران'
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#0e1621] border border-white/15 text-xs text-white"
              />

              <textarea
                rows={3}
                data-testid="broadcast-body-input"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="متن پیام یا تغییرات نسخه جدید را بنویسید..."
                className="w-full p-3 rounded-xl bg-[#0e1621] border border-white/15 text-xs text-white"
              />

              {error && <p className="text-[11px] font-bold text-rose-300">{error}</p>}

              <button
                type="submit"
                data-testid="broadcast-publish-btn"
                className="w-full min-h-[40px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>ارسال همگانی به همه کاربران</span>
              </button>
            </form>
          )}

          {/* Broadcast Feed */}
          <div className="space-y-2.5">
            {broadcasts.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-slate-400">
                <Bell className="w-8 h-8 mx-auto opacity-60" />
                <p className="text-xs">هنوز اطلاعیه یا آپدیت جدیدی ثبت نشده است.</p>
              </div>
            ) : (
              broadcasts.map((item) => (
                <article
                  key={item.id}
                  data-testid={`broadcast-item-${item.id}`}
                  className="rounded-2xl bg-[#1c2733] border border-white/10 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white">{item.title}</span>
                    {item.kind === 'app_update' && item.version && (
                      <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-[10px] font-bold tabular-nums">
                        نسخه {toPersianDigits(item.version)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {item.body}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>
                      از طرف: {item.authorName} ({item.authorHandle})
                    </span>
                    <span>{item.createdAtLabel}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
