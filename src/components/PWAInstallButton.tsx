import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onInstalled,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onInstalled?.();
      }
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        aria-label="نصب نسخه اندروید و وب اپلیکیشن"
        className={
          compact
            ? 'inline-flex items-center gap-1.5 rounded-xl bg-slate-950 dark:bg-white px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 dark:bg-white px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{isInstallable ? 'نصب اپلیکیشن' : 'نصب روی اندروید'}</span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
                  <Smartphone className="w-5 h-5" />
                </span>
                <h3 id="pwa-guide-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                  نصب روبی‌چت روی گوشی
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="بستن راهنمای نصب"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <li>۱. در مرورگر Safari دکمه <strong>Share</strong> را لمس کنید.</li>
                <li>۲. به پایین اسکرول کرده و گزینه <strong>Add to Home Screen</strong> را بزنید.</li>
                <li>۳. آیکون روبی‌چت مانند یک اپ بومی به صفحه اصلی اضافه می‌شود.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <li>۱. در مرورگر Chrome اندروید منوی سه‌نقطه بالا را لمس کنید.</li>
                <li>۲. گزینه <strong>نصب برنامه (Install App)</strong> یا <strong>Add to Home screen</strong> را انتخاب کنید.</li>
                <li>۳. اپ روبی‌چت با حالت تمام‌صفحه و پشتیبانی آفلاین نصب می‌شود.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
};

interface OfflineIndicatorProps {
  queuedCount?: number;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ queuedCount = 0 }) => {
  const isOnline = useOnlineStatus();
  const [expanded, setExpanded] = useState(false);
  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator-banner"
      className="fixed top-[70px] left-4 z-50 max-w-xs rounded-2xl bg-amber-600 text-white shadow-xl border border-amber-400/40 overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-right cursor-pointer hover:bg-amber-700/60"
      >
        <span className="flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>حالت آفلاین فعال است</span>
        </span>
        {queuedCount > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-white text-amber-800 text-[10px] font-black tabular-nums">
            {queuedCount} در صف
          </span>
        )}
      </button>
      {expanded && (
        <div className="px-3.5 pb-3 pt-1 border-t border-amber-500/40 text-[11px] leading-relaxed space-y-1 bg-amber-700/40">
          <p className="font-bold">امکانات موقتاً غیرفعال در حالت آفلاین:</p>
          <ul className="list-disc pr-4 space-y-0.5 opacity-95">
            <li>ارسال آنی پیام و تماس صوتی/تصویری</li>
            <li>آپلود فایل و استوری در سرور</li>
            <li>پاسخگویی ابری دستیار هوشمند</li>
          </ul>
          <p className="pt-1 font-semibold text-amber-100">
            پیش‌نویس‌های ارسالی شما ذخیره شده و به محض اتصال مجدد به‌صورت خودکار ارسال می‌شوند.
          </p>
        </div>
      )}
    </div>
  );
};

