import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArchiveRestore,
  Delete,
  Grid3X3,
  KeyRound,
  Lock,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import type { ArchiveLockConfig, ArchiveLockMode, Chat } from '../types/rubika';
import {
  validateArchivePattern,
  validateArchivePin,
  verifyArchiveLockPattern,
  verifyArchiveLockPin,
} from '../utils/archiveLockLogic';
import { toPersianDigits } from '../utils/chatLogic';
import { Avatar } from './Avatar';

interface ArchiveLockModalProps {
  isOpen: boolean;
  mode: 'unlock' | 'configure';
  config: ArchiveLockConfig;
  archivedChats?: Chat[];
  onClose: () => void;
  onUnlockSuccess?: () => void;
  onSaveConfig?: (next: ArchiveLockConfig) => void;
  onOpenArchivedChat?: (chatId: string) => void;
  onUnarchiveChat?: (chatId: string) => void;
}

const NODE_COORDS: Array<{ x: number; y: number }> = [
  { x: 42, y: 42 },
  { x: 120, y: 42 },
  { x: 198, y: 42 },
  { x: 42, y: 120 },
  { x: 120, y: 120 },
  { x: 198, y: 120 },
  { x: 42, y: 198 },
  { x: 120, y: 198 },
  { x: 198, y: 198 },
];

export const ArchiveLockModal: React.FC<ArchiveLockModalProps> = ({
  isOpen,
  mode,
  config,
  archivedChats = [],
  onClose,
  onUnlockSuccess,
  onSaveConfig,
  onOpenArchivedChat,
  onUnarchiveChat,
}) => {
  const [activeTab, setActiveTab] = useState<'pin' | 'pattern'>(
    config.mode === 'pattern' ? 'pattern' : 'pin'
  );
  const [pinInput, setPinInput] = useState('');
  const [patternInput, setPatternInput] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [vaultUnlocked, setVaultUnlocked] = useState(!config.enabled);
  const [vaultSection, setVaultSection] = useState<'chats' | 'lock'>('chats');

  // Config state
  const [cfgEnabled, setCfgEnabled] = useState(config.enabled);
  const [cfgMode, setCfgMode] = useState<ArchiveLockMode>(config.mode);
  const [cfgPin, setCfgPin] = useState(config.pin);
  const [cfgPattern, setCfgPattern] = useState<number[]>(config.pattern);

  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setVaultUnlocked(!config.enabled);
      setVaultSection(archivedChats.length > 0 ? 'chats' : 'lock');
      setPinInput('');
      setPatternInput([]);
      setErrorMsg('');
      setCfgEnabled(config.enabled);
      setCfgMode(config.mode);
      setCfgPin(config.pin);
      setCfgPattern(config.pattern);
      setActiveTab(config.mode === 'pattern' ? 'pattern' : 'pin');
    }
  }, [isOpen, config, archivedChats.length]);

  const showConfigEditor = mode === 'configure' && vaultUnlocked && vaultSection === 'lock';
  const displayedPattern = showConfigEditor ? cfgPattern : patternInput;

  const polylinePoints = useMemo(
    () =>
      displayedPattern
        .map((idx) => `${NODE_COORDS[idx]?.x ?? 0},${NODE_COORDS[idx]?.y ?? 0}`)
        .join(' '),
    [displayedPattern]
  );

  if (!isOpen) return null;

  const appendNode = (idx: number, forConfig: boolean) => {
    setErrorMsg('');
    if (forConfig) {
      setCfgPattern((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    } else {
      setPatternInput((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    }
  };

  const detectNodeFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 240;
    const y = ((clientY - rect.top) / rect.height) * 240;
    NODE_COORDS.forEach((coord, idx) => {
      const dist = Math.hypot(x - coord.x, y - coord.y);
      if (dist <= 26) {
        appendNode(idx, showConfigEditor);
      }
    });
  };

  const completeUnlock = () => {
    setErrorMsg('');
    setPinInput('');
    setPatternInput([]);
    setVaultUnlocked(true);
    onUnlockSuccess?.();
    if (mode === 'unlock') {
      setVaultSection('chats');
    }
  };

  const handleVerifyPin = (candidate: string) => {
    if (verifyArchiveLockPin(config, candidate)) {
      completeUnlock();
    } else {
      setErrorMsg('رمز عددی بایگانی نادرست است. دوباره تلاش کنید.');
      setPinInput('');
    }
  };

  const handleVerifyPattern = (candidate: number[]) => {
    if (verifyArchiveLockPattern(config, candidate)) {
      completeUnlock();
    } else {
      setErrorMsg('الگوی رسم‌شده صحیح نیست.');
      setPatternInput([]);
    }
  };

  const handleDigitClick = (digit: string) => {
    setErrorMsg('');
    const next = `${pinInput}${digit}`.slice(0, 8);
    setPinInput(next);
    if (next.length === config.pin.length && verifyArchiveLockPin(config, next)) {
      completeUnlock();
    }
  };

  const handleSaveSettings = () => {
    if (cfgEnabled) {
      if (cfgMode !== 'pattern') {
        const pinCheck = validateArchivePin(cfgPin);
        if (!pinCheck.ok) {
          setErrorMsg(pinCheck.error || 'رمز معتبر نیست.');
          return;
        }
      }
      if (cfgMode !== 'pin') {
        const patCheck = validateArchivePattern(cfgPattern);
        if (!patCheck.ok) {
          setErrorMsg(patCheck.error || 'الگو معتبر نیست.');
          return;
        }
      }
    }
    setErrorMsg('');
    onSaveConfig?.({
      enabled: cfgEnabled,
      mode: cfgMode,
      pin: cfgPin.trim() || '2580',
      pattern: cfgPattern.length >= 4 ? cfgPattern : [0, 1, 2, 5, 8],
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="archive-lock-modal"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/75 backdrop-blur-md p-3 sm:p-4 overflow-y-auto"
      dir="rtl"
    >
      <div className="w-full max-w-md max-h-[92dvh] my-auto flex flex-col rounded-[28px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/20 shadow-[0_24px_70px_rgba(2,6,23,0.55)] overflow-hidden">
        {/* Header — Aurora Obsidian Vault */}
        <div className="relative px-5 py-4 bg-gradient-to-l from-slate-950 via-indigo-950 to-sky-900 text-white flex items-center justify-between shrink-0 overflow-hidden">
          <div className="pointer-events-none absolute -top-10 -left-10 w-36 h-36 rounded-full bg-sky-400/20 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-400/15 border border-sky-300/30 flex items-center justify-center shadow-[0_0_18px_rgba(56,189,248,0.28)]">
              {vaultUnlocked ? (
                <Unlock className="w-5 h-5 text-emerald-300" />
              ) : (
                <Lock className="w-5 h-5 text-sky-300" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight">
                {!vaultUnlocked
                  ? 'ورود به گاوصندوق بایگانی گفتگوها'
                  : 'بایگانی محرمانه و تنظیمات رمز / الگو'}
              </h3>
              <p className="text-[11px] text-sky-200/80 mt-0.5">
                {!vaultUnlocked
                  ? 'برای مشاهده گفتگوهای بایگانی‌شده رمز عددی یا الگو را وارد کنید'
                  : `${toPersianDigits(archivedChats.length)} گفتگوی بایگانی‌شده در فضای امن`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="relative w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unlocked Vault Tabs: Archived Chats vs Lock Settings */}
        {vaultUnlocked && (
          <div className="px-5 pt-3 shrink-0">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                data-testid="archive-vault-tab-chats"
                onClick={() => {
                  setVaultSection('chats');
                  setErrorMsg('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  vaultSection === 'chats'
                    ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>گفتگوهای بایگانی ({toPersianDigits(archivedChats.length)})</span>
              </button>
              <button
                type="button"
                data-testid="archive-vault-tab-lock"
                onClick={() => {
                  setVaultSection('lock');
                  setErrorMsg('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  vaultSection === 'lock'
                    ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>قفل رمز و الگو</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!vaultUnlocked ? (
            <>
              {config.mode === 'both' && (
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('pin');
                      setErrorMsg('');
                    }}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      activeTab === 'pin'
                        ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    رمز عددی
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('pattern');
                      setErrorMsg('');
                    }}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      activeTab === 'pattern'
                        ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                    الگوی لمسی
                  </button>
                </div>
              )}

              {activeTab === 'pin' ? (
                <div className="space-y-3">
                  <div
                    dir="ltr"
                    className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2.5"
                  >
                    {Array.from({ length: Math.max(4, config.pin.length) }).map((_, i) => (
                      <span
                        key={i}
                        className={`w-3.5 h-3.5 rounded-full transition-all ${
                          i < pinInput.length
                            ? 'bg-slate-950 dark:bg-white scale-110'
                            : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                    ))}
                  </div>

                  <div dir="ltr" className="grid grid-cols-3 gap-2">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handleDigitClick(digit)}
                        className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-base transition-colors cursor-pointer"
                      >
                        {toPersianDigits(digit)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPinInput((p) => p.slice(0, -1))}
                      className="h-11 rounded-2xl bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      aria-label="حذف رقم"
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDigitClick('0')}
                      className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-base cursor-pointer"
                    >
                      {toPersianDigits('0')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyPin(pinInput)}
                      className="h-11 rounded-2xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      تایید
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-center">
                    <svg
                      ref={svgRef}
                      viewBox="0 0 240 240"
                      className="w-56 h-56 touch-none select-none rounded-2xl bg-slate-900 p-1"
                      onPointerDown={(e) => {
                        setIsDrawing(true);
                        setPatternInput([]);
                        detectNodeFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerMove={(e) => {
                        if (isDrawing) detectNodeFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerUp={() => {
                        setIsDrawing(false);
                        if (patternInput.length >= 4) {
                          handleVerifyPattern(patternInput);
                        }
                      }}
                    >
                      {polylinePoints && (
                        <polyline
                          points={polylinePoints}
                          fill="none"
                          stroke="#14b8a6"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {NODE_COORDS.map((coord, idx) => {
                        const active = patternInput.includes(idx);
                        return (
                          <g
                            key={idx}
                            onClick={() => appendNode(idx, false)}
                            className="cursor-pointer"
                          >
                            <circle
                              cx={coord.x}
                              cy={coord.y}
                              r={active ? 19 : 14}
                              fill={active ? 'rgba(20,184,166,0.28)' : 'rgba(148,163,184,0.16)'}
                              stroke={active ? '#2dd4bf' : '#64748b'}
                              strokeWidth="2"
                            />
                            <circle
                              cx={coord.x}
                              cy={coord.y}
                              r={5}
                              fill={active ? '#5eead4' : '#cbd5e1'}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPatternInput([])}
                      className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      پاک کردن
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyPattern(patternInput)}
                      className="flex-1 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      بررسی الگو
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-xl text-center">
                  {errorMsg}
                </p>
              )}
            </>
          ) : vaultSection === 'chats' ? (
            <div data-testid="archived-chats-vault-list" className="space-y-2.5">
              {archivedChats.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                  <Lock className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    هیچ گفتگوی بایگانی‌شده‌ای وجود ندارد
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    برای بایگانی یک گفتگو، در صفحه گفتگوها انگشت خود را روی آن نگه دارید و گزینه «بایگانی گفتگو» را بزنید.
                  </p>
                </div>
              ) : (
                archivedChats.map((chat) => {
                  const lastMsg = chat.messages[chat.messages.length - 1];
                  return (
                    <div
                      key={chat.id}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onOpenArchivedChat?.(chat.id);
                          onClose();
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-right cursor-pointer"
                      >
                        <Avatar
                          initials={chat.avatarInitials}
                          bgClass={chat.avatarBg}
                          size="md"
                          isOnline={chat.isOnline}
                          kind={chat.kind}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                            {chat.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {lastMsg?.text || 'گفتگوی بایگانی‌شده'}
                          </p>
                        </div>
                      </button>

                      {onUnarchiveChat && (
                        <button
                          type="button"
                          onClick={() => onUnarchiveChat(chat.id)}
                          aria-label={`خروج ${chat.title} از بایگانی`}
                          className="min-h-[36px] px-2.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-bold flex items-center gap-1 hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer shrink-0"
                        >
                          <ArchiveRestore className="w-3.5 h-3.5" />
                          <span>خروج از بایگانی</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-teal-600" />
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      فعال‌سازی قفل بایگانی
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      درخواست رمز یا الگو هنگام باز کردن پوشه بایگانی در تنظیمات
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cfgEnabled}
                  onClick={() => setCfgEnabled((v) => !v)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                    cfgEnabled ? 'bg-slate-950 dark:bg-white' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white dark:bg-slate-950 shadow transition-transform ${
                      cfgEnabled ? '-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'both', label: 'رمز + الگو' },
                    { id: 'pin', label: 'فقط رمز عددی' },
                    { id: 'pattern', label: 'فقط الگو' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCfgMode(item.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      cfgMode === item.id
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-slate-950 dark:border-white'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {cfgMode !== 'pattern' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    رمز عددی بایگانی (۴ تا ۸ رقم)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={8}
                    value={cfgPin}
                    onChange={(e) => setCfgPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="2580"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tracking-widest text-center text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              )}

              {cfgMode !== 'pin' && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      رسم الگو (حداقل ۴ نقطه) · نقاط انتخابی: {toPersianDigits(cfgPattern.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCfgPattern([])}
                      className="text-[11px] text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      پاک کردن الگو
                    </button>
                  </div>
                  <div className="flex justify-center">
                    <svg
                      ref={svgRef}
                      viewBox="0 0 240 240"
                      className="w-52 h-52 touch-none select-none rounded-2xl bg-slate-900/95 p-1"
                      onPointerDown={(e) => {
                        setIsDrawing(true);
                        detectNodeFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerMove={(e) => {
                        if (isDrawing) detectNodeFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerUp={() => setIsDrawing(false)}
                      onPointerLeave={() => setIsDrawing(false)}
                    >
                      {polylinePoints && (
                        <polyline
                          points={polylinePoints}
                          fill="none"
                          stroke="#14b8a6"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {NODE_COORDS.map((coord, idx) => {
                        const active = cfgPattern.includes(idx);
                        return (
                          <g
                            key={idx}
                            onClick={() => appendNode(idx, true)}
                            className="cursor-pointer"
                          >
                            <circle
                              cx={coord.x}
                              cy={coord.y}
                              r={active ? 18 : 13}
                              fill={active ? 'rgba(20,184,166,0.28)' : 'rgba(148,163,184,0.16)'}
                              stroke={active ? '#2dd4bf' : '#64748b'}
                              strokeWidth="2"
                            />
                            <circle
                              cx={coord.x}
                              cy={coord.y}
                              r={5}
                              fill={active ? '#5eead4' : '#cbd5e1'}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-xl">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                onClick={handleSaveSettings}
                className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-sm font-bold shadow-md transition-colors cursor-pointer"
              >
                ذخیره تنظیمات قفل بایگانی
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
