import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  Copy,
  Download,
  QrCode,
  ScanLine,
  Users,
  UserCheck,
} from 'lucide-react';
import scenicQrBg from '../assets/images/scenic_qr_dark_backdrop_1796039550639.jpg';
import type { Chat, DirectoryUser, UserProfile } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import {
  buildChatJoinQrPayload,
  buildUserQrPayload,
  generateQrMatrix,
  PUBLIC_QR_COMMUNITIES,
} from '../utils/qrLogic';

const QR_CARD_THEMES = [
  { id: 'scenic_moon', label: 'کوهستان شب', tint: 'from-slate-950/75 via-sky-950/45 to-slate-950/85', ring: 'border-sky-300/35' },
  { id: 'rubika_sky', label: 'آبی روبی', tint: 'from-sky-950/85 via-blue-900/60 to-slate-950/90', ring: 'border-sky-400/45' },
  { id: 'aurora_violet', label: 'شفق بنفش', tint: 'from-indigo-950/85 via-violet-900/55 to-slate-950/90', ring: 'border-violet-400/45' },
  { id: 'emerald_pine', label: 'کاج شبانه', tint: 'from-teal-950/85 via-emerald-900/55 to-slate-950/90', ring: 'border-emerald-400/45' },
] as const;

interface QrCodeSvgProps {
  payload: string;
  sizePx?: number;
  label?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  payload,
  sizePx = 188,
  label = 'کد QR',
}) => {
  const matrix = useMemo(() => generateQrMatrix(payload), [payload]);
  const dim = matrix.length;

  return (
    <svg
      data-testid="qr-svg-matrix"
      data-qr-payload={payload}
      role="img"
      aria-label={label}
      width={sizePx}
      height={sizePx}
      viewBox={`0 0 ${dim + 2} ${dim + 2}`}
      className="rounded-2xl bg-white p-2 border border-slate-200 dark:border-slate-700 shadow-xs"
    >
      <rect x={0} y={0} width={dim + 2} height={dim + 2} fill="#ffffff" rx={1} />
      {matrix.map((row, rIdx) =>
        row.map((filled, cIdx) =>
          filled ? (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={cIdx + 1}
              y={rIdx + 1}
              width={1}
              height={1}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
};

interface QrCodeSectionProps {
  profile: UserProfile;
  chats: Chat[];
  directoryUsers: DirectoryUser[];
  onScanQrPayload: (rawPayload: string) => { ok: boolean; message: string };
}

export const QrCodeSection: React.FC<QrCodeSectionProps> = ({
  profile,
  chats,
  directoryUsers,
  onScanQrPayload,
}) => {
  const publicCommunities = useMemo(
    () =>
      chats.filter(
        (c) =>
          c.kind === 'channel' ||
          (c.kind === 'group' && c.accessLevel !== 'private')
      ),
    [chats]
  );

  const [shareTarget, setShareTarget] = useState<'profile' | 'community'>('profile');
  const [selectedChatId, setSelectedChatId] = useState<string>(
    publicCommunities[0]?.id ?? ''
  );
  const [qrThemeIdx, setQrThemeIdx] = useState(0);
  const [copiedPayload, setCopiedPayload] = useState(false);

  const [scannerInput, setScannerInput] = useState('');
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const selectedCommunity =
    publicCommunities.find((c) => c.id === selectedChatId) ??
    publicCommunities[0];

  const activeQrPayload =
    shareTarget === 'profile' || !selectedCommunity
      ? buildUserQrPayload(profile.username)
      : buildChatJoinQrPayload(selectedCommunity);

  const activeQrTitle =
    shareTarget === 'profile' || !selectedCommunity
      ? `${profile.name} (${profile.username})`
      : selectedCommunity.title;

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleToggleCamera = async () => {
    if (cameraActive) {
      stopCamera();
      return;
    }
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'دوربین در این مرورگر در دسترس نیست؛ می‌توانید کد یا لینک QR را مستقیماً در کادر زیر وارد کنید.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 40);
    } catch {
      setCameraError(
        'دسترسی به دوربین یافت نشد یا مسدود است. از ورود دستی کد QR یا کارت‌های اسکن سریع زیر استفاده کنید.'
      );
    }
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard?.writeText(activeQrPayload);
    } catch {
      // Clipboard might be restricted in headless contexts
    }
    setCopiedPayload(true);
    window.setTimeout(() => setCopiedPayload(false), 2200);
  };

  const handleDownloadSvg = () => {
    const matrix = generateQrMatrix(activeQrPayload);
    const dim = matrix.length;
    const rects = matrix
      .flatMap((row, r) =>
        row.map((cell, c) =>
          cell
            ? `<rect x="${c + 1}" y="${r + 1}" width="1" height="1" fill="#0f172a"/>`
            : ''
        )
      )
      .join('');
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 ${
      dim + 2
    } ${dim + 2}"><rect width="${dim + 2}" height="${
      dim + 2
    }" fill="#ffffff"/>${rects}</svg>`;
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rubichat-qr-${shareTarget}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const triggerScan = (raw: string) => {
    const res = onScanQrPayload(raw);
    setScanResult(res);
  };

  const handleManualScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerScan(scannerInput);
  };

  const quickUsers = directoryUsers
    .filter((u) => !u.disableIncomingMessages)
    .slice(0, 2);

  return (
    <div
      data-testid="qr-code-section"
      className="grid grid-cols-1 lg:grid-cols-2 gap-4"
    >
      {/* QR Code Generator Card */}
      <section
        aria-label="تولید کد QR اختصاصی"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                ساخت و اشتراک کد QR
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اشتراک سریع پروفایل یا لینک دعوت گروه و کانال عمومی
              </p>
            </div>
          </div>
        </div>

        {/* Target Switcher */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShareTarget('profile')}
            aria-pressed={shareTarget === 'profile'}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              shareTarget === 'profile'
                ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            کد QR پروفایل من
          </button>
          <button
            type="button"
            onClick={() => setShareTarget('community')}
            aria-pressed={shareTarget === 'community'}
            disabled={publicCommunities.length === 0}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors disabled:opacity-40 ${
              shareTarget === 'community'
                ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            گروه / کانال عمومی
          </button>
        </div>

        {shareTarget === 'community' && publicCommunities.length > 0 && (
          <div>
            <label
              htmlFor="qr-community-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              انتخاب گروه یا کانال عمومی
            </label>
            <select
              id="qr-community-select"
              value={selectedCommunity?.id ?? ''}
              onChange={(e) => setSelectedChatId(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100"
            >
              {publicCommunities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.kind === 'channel' ? 'کانال' : 'گروه عمومی'})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Scenic Dark Rubika QR Code Preview */}
        {(() => {
          const activeTheme = QR_CARD_THEMES[qrThemeIdx] ?? QR_CARD_THEMES[0];
          return (
            <div
              data-testid="scenic-qr-preview-card"
              className={`relative rounded-3xl overflow-hidden border ${activeTheme.ring} p-5 flex flex-col items-center gap-3.5 text-center shadow-xl bg-[#0e1621]`}
            >
              <img
                src={scenicQrBg}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${activeTheme.tint}`}
              />

              <div className="relative z-10 flex items-center gap-1.5 flex-wrap justify-center">
                {QR_CARD_THEMES.map((theme, idx) => (
                  <button
                    key={theme.id}
                    type="button"
                    data-testid={`qr-theme-btn-${theme.id}`}
                    onClick={() => setQrThemeIdx(idx)}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
                      qrThemeIdx === idx
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-black/45 text-slate-200 border border-white/15 hover:bg-black/65'
                    }`}
                  >
                    {theme.label}
                  </button>
                ))}
              </div>

              <div className="relative z-10 p-2 rounded-3xl bg-white/95 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
                <QrCodeSvg
                  payload={activeQrPayload}
                  label={`کد QR برای ${activeQrTitle}`}
                />
              </div>

              <div className="relative z-10 space-y-0.5 max-w-full">
                <p className="text-sm font-extrabold text-white drop-shadow-xs">
                  {activeQrTitle}
                </p>
                <p
                  dir="ltr"
                  data-testid="generated-qr-payload"
                  className="text-xs font-mono text-sky-300 break-all"
                >
                  {activeQrPayload}
                </p>
              </div>
            </div>
          );
        })()}

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 p-3 flex flex-col items-center gap-2 text-center">

          <div className="flex flex-wrap items-center justify-center gap-2 w-full">
            <button
              type="button"
              onClick={handleCopyPayload}
              className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              {copiedPayload ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>کپی شناسه QR</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>دانلود کد QR</span>
            </button>
          </div>
        </div>
      </section>

      {/* QR Code Scanner Card */}
      <section
        aria-label="اسکنر کد QR"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                اسکنر کد QR و عضویت سریع
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                بدون جستجوی دستی وارد گفتگو یا گروه و کانال عمومی شوید
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleCamera}
            aria-pressed={cameraActive}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 ${
              cameraActive
                ? 'bg-rose-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="w-4 h-4" />
                <span>توقف دوربین</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                <span>اسکن با دوربین</span>
              </>
            )}
          </button>
        </div>

        {cameraActive && (
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video flex items-center justify-center border border-teal-500/40">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-36 h-36 rounded-2xl border-2 border-teal-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
            </div>
          </div>
        )}

        {cameraError && (
          <p
            role="status"
            className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 leading-relaxed"
          >
            {cameraError}
          </p>
        )}

        {/* Manual / Decoded QR Payload Scanner Form */}
        <form onSubmit={handleManualScanSubmit} className="space-y-2">
          <label
            htmlFor="qr-scanner-input"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            خواندن یا وارد کردن کد QR
          </label>
          <div className="flex items-center gap-2">
            <input
              id="qr-scanner-input"
              type="text"
              dir="ltr"
              value={scannerInput}
              onChange={(e) => {
                setScannerInput(e.target.value);
                if (scanResult) setScanResult(null);
              }}
              placeholder="rubichat://join/iran_ai_hub یا @username"
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-left text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-200 shrink-0 cursor-pointer"
            >
              اسکن و اجرا
            </button>
          </div>
        </form>

        {scanResult && (
          <div
            role="status"
            data-testid="qr-scan-feedback"
            className={`p-3 rounded-xl text-xs font-bold border ${
              scanResult.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
          >
            {scanResult.message}
          </div>
        )}

        {/* Quick Scannable Public Groups, Channels & Profiles */}
        <div className="space-y-2.5 pt-1">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            اسکن سریع گروه‌ها، کانال‌های عمومی و پروفایل‌ها:
          </p>

          <div className="space-y-2">
            {PUBLIC_QR_COMMUNITIES.slice(0, 2).map((item) => {
              const qrUri = `rubichat://join/${item.slug}`;
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="shrink-0">
                      <QrCodeSvg
                        payload={qrUri}
                        sizePx={46}
                        label={`کد QR ${item.title}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.kind === 'channel' ? 'کانال عمومی' : 'گروه عمومی'} ·{' '}
                        {toPersianDigits(item.membersCount.toLocaleString('en-US'))} عضو
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerScan(qrUri)}
                    aria-label={`اسکن و عضویت در ${item.title}`}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-bold hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>اسکن و عضویت</span>
                  </button>
                </div>
              );
            })}

            {quickUsers.map((u) => {
              const userUri = buildUserQrPayload(u.username);
              return (
                <div
                  key={u.id}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="shrink-0">
                      <QrCodeSvg
                        payload={userUri}
                        sizePx={46}
                        label={`کد QR ${u.name}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {u.name}
                      </p>
                      <p
                        dir="ltr"
                        className="text-[11px] text-slate-500 dark:text-slate-400 truncate text-right"
                      >
                        {u.username}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerScan(userUri)}
                    aria-label={`اسکن پروفایل ${u.name}`}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-bold hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>شروع گفتگو</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
