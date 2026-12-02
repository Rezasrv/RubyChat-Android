import React, { useEffect, useMemo, useState } from 'react';
import {
  AppWindow,
  Calculator,
  Calendar,
  Code2,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Grid,
  Home,
  Laptop,
  LayoutGrid,
  Palette,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type {
  OwnerAppCategory,
  OwnerAppLaunchType,
  OwnerMiniApp,
} from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import { filterOwnerApps, mergeDesktopAppsWithDefaults } from '../utils/ownerAppsLogic';

interface OwnerDesktopWorkspaceModalProps {
  open: boolean;
  onClose: () => void;
  isOwner: boolean;
  ownerApps: OwnerMiniApp[];
  currentUserName: string;
  onUpsertApp: (app: OwnerMiniApp) => Promise<void> | void;
  onDeleteApp: (appId: string) => Promise<void> | void;
}

const APP_CATEGORIES: OwnerAppCategory[] = [
  'ابزارها',
  'بهره‌وری',
  'سرگرمی',
  'هوشمند',
  'سفارشی',
];

const LAUNCH_TYPE_OPTIONS: Array<{
  id: OwnerAppLaunchType;
  label: string;
  iconKey: string;
  gradient: string;
}> = [
  {
    id: 'builtin_calculator',
    label: 'ماشین‌حساب مهندسی',
    iconKey: 'calculator',
    gradient: 'from-sky-500 to-indigo-600',
  },
  {
    id: 'builtin_notes',
    label: 'دفترچه یادداشت امن',
    iconKey: 'notes',
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'builtin_timer',
    label: 'کرنومتر و زمان‌سنج',
    iconKey: 'timer',
    gradient: 'from-amber-500 to-orange-600',
  },
  {
    id: 'builtin_palette',
    label: 'استودیو پالت رنگ',
    iconKey: 'palette',
    gradient: 'from-violet-500 to-fuchsia-600',
  },
  {
    id: 'web_url',
    label: 'اپلیکیشن یا لینک وب',
    iconKey: 'globe',
    gradient: 'from-cyan-500 to-blue-600',
  },
  {
    id: 'html_widget',
    label: 'کد HTML تعاملی مالک',
    iconKey: 'code',
    gradient: 'from-rose-500 to-pink-600',
  },
];

function renderAppIcon(iconKey: string, className = 'w-6 h-6') {
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'notes':
      return <FileText className={className} />;
    case 'timer':
      return <Timer className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'code':
      return <Code2 className={className} />;
    default:
      return <AppWindow className={className} />;
  }
}

/* ================= BUILT-IN MINI-APP RUNNERS ================= */

const CalculatorMiniApp: React.FC = () => {
  const [expr, setExpr] = useState('0');
  const [history, setHistory] = useState<string>('');

  const appendToken = (tok: string) => {
    setExpr((prev) => {
      if (prev === '0' && /^\d$/.test(tok)) return tok;
      if (prev === 'خطا') return tok;
      return prev + tok;
    });
  };

  const evaluateExpr = () => {
    try {
      const sanitized = expr.replace(/[^0-9+\-*/().%]/g, '');
      if (!sanitized) return;
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${sanitized})`)() as number;
      if (typeof val === 'number' && Number.isFinite(val)) {
        setHistory(`${expr} =`);
        setExpr(String(Number(val.toFixed(6))));
      } else {
        setExpr('خطا');
      }
    } catch {
      setExpr('خطا');
    }
  };

  const keys = [
    ['C', '(', ')', '/'],
    ['7', '8', '9', '*'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '⌫', '='],
  ];

  return (
    <div dir="ltr" className="w-full max-w-xs mx-auto space-y-3 select-none">
      <div className="rounded-2xl bg-slate-950/80 border border-sky-400/20 p-4 text-right">
        <div className="text-[11px] text-sky-300/70 min-h-[16px] font-mono">{history}</div>
        <div
          data-testid="miniapp-calc-display"
          className="text-2xl font-black text-white tabular-nums truncate mt-1"
        >
          {expr}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {keys.flat().map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              if (k === 'C') {
                setExpr('0');
                setHistory('');
              } else if (k === '⌫') {
                setExpr((p) => (p.length > 1 ? p.slice(0, -1) : '0'));
              } else if (k === '=') {
                evaluateExpr();
              } else {
                appendToken(k);
              }
            }}
            className={`min-h-[44px] rounded-xl font-extrabold text-sm cursor-pointer transition-all ${
              k === '='
                ? 'bg-gradient-to-r from-sky-400 to-indigo-500 text-white shadow-md'
                : ['/', '*', '-', '+'].includes(k)
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/25 hover:bg-sky-500/30'
                  : k === 'C'
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-400/25'
                    : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
};

const NotesMiniApp: React.FC<{ appId: string }> = ({ appId }) => {
  const storageKey = `rubichat_desktop_notes_${appId}`;
  const [note, setNote] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey) ?? '';
    } catch {
      return '';
    }
  });
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    try {
      window.localStorage.setItem(storageKey, note);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1600);
    } catch {
      // Ignore quota errors
    }
  };

  return (
    <div dir="rtl" className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span>یادداشت‌های سریع روی میز کار</span>
        {savedNotice && <span className="text-emerald-300 font-bold">ذخیره شد ✓</span>}
      </div>
      <textarea
        rows={8}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="یادداشت یا فهرست کارهای خود را اینجا بنویسید..."
        className="w-full rounded-2xl bg-slate-950/75 border border-white/15 p-3.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
      />
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[40px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer"
        >
          ذخیره یادداشت
        </button>
      </div>
    </div>
  );
};

const TimerMiniApp: React.FC = () => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedMs((t) => t + 100);
    }, 100);
    return () => window.clearInterval(id);
  }, [running]);

  const totalSec = Math.floor(elapsedMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  const tenths = Math.floor((elapsedMs % 1000) / 100);

  return (
    <div className="flex flex-col items-center justify-center py-6 space-y-5">
      <div
        dir="ltr"
        className="px-8 py-5 rounded-3xl bg-slate-950/80 border border-sky-400/25 text-4xl font-black text-sky-200 tabular-nums tracking-wider shadow-[0_0_32px_rgba(56,189,248,0.18)]"
      >
        {mins}:{secs}.{tenths}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setRunning((v) => !v)}
          className="min-h-[42px] px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{running ? 'توقف' : 'شروع'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setElapsedMs(0);
          }}
          className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>صفر کردن</span>
        </button>
      </div>
    </div>
  );
};

const PaletteMiniApp: React.FC = () => {
  const swatches = [
    '#0ea5e9',
    '#6366f1',
    '#14b8a6',
    '#8b5cf6',
    '#f43f5e',
    '#f59e0b',
    '#22c55e',
    '#38bdf8',
  ];
  const [selectedHex, setSelectedHex] = useState(swatches[0]);
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-4">
      <div
        className="h-28 rounded-2xl border border-white/20 shadow-lg flex items-end justify-between p-4 transition-colors"
        style={{ background: selectedHex }}
      >
        <span dir="ltr" className="px-3 py-1 rounded-xl bg-black/45 backdrop-blur-md text-xs font-mono text-white">
          {selectedHex}
        </span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(selectedHex).catch(() => {});
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
          className="px-3 py-1.5 rounded-xl bg-white/25 hover:bg-white/35 backdrop-blur-md text-xs font-bold text-white cursor-pointer"
        >
          {copied ? 'کپی شد' : 'کپی کد رنگ'}
        </button>
      </div>
      <div className="grid grid-cols-4 gap-2.5">
        {swatches.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => setSelectedHex(hex)}
            aria-label={`انتخاب رنگ ${hex}`}
            className={`h-12 rounded-xl border-2 cursor-pointer transition-transform ${
              selectedHex === hex ? 'border-white scale-105' : 'border-white/20'
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>
    </div>
  );
};


function buildMonthlyJalaliCells(now: Date): Array<{ dayNum: number; isToday: boolean }> {
  try {
    const dStr = new Intl.DateTimeFormat('en-US-u-ca-persian', { day: 'numeric' }).format(now);
    const mStr = new Intl.DateTimeFormat('en-US-u-ca-persian', { month: 'numeric' }).format(now);
    const todayNum = Math.max(1, Math.min(31, parseInt(dStr, 10) || 1));
    const monthNum = parseInt(mStr, 10) || 9;
    const totalDays = monthNum <= 6 ? 31 : monthNum <= 11 ? 30 : 29;
    return Array.from({ length: totalDays }, (_, i) => ({
      dayNum: i + 1,
      isToday: i + 1 === todayNum,
    }));
  } catch {
    return Array.from({ length: 30 }, (_, i) => ({
      dayNum: i + 1,
      isToday: i + 1 === 9,
    }));
  }
}

export const OwnerDesktopWorkspaceModal: React.FC<OwnerDesktopWorkspaceModalProps> = ({
  open,
  onClose,
  isOwner,
  ownerApps,
  currentUserName,
  onUpsertApp,
  onDeleteApp,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<'home' | 'pinned' | 'all' | 'category'>('home');
  const [categoryFilter, setCategoryFilter] = useState<OwnerAppCategory | 'همه'>('همه');
  const [searchQuery, setSearchQuery] = useState('');
  const [runningAppId, setRunningAppId] = useState<string | null>(null);

  // Owner App Builder state
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCategory, setDraftCategory] = useState<OwnerAppCategory>('ابزارها');
  const [draftLaunchType, setDraftLaunchType] =
    useState<OwnerAppLaunchType>('builtin_calculator');
  const [draftUrl, setDraftUrl] = useState('');
  const [draftHtml, setDraftHtml] = useState('');
  const [draftPinned, setDraftPinned] = useState(true);
  const [builderError, setBuilderError] = useState('');

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, [open]);

  const jalaliParts = useMemo(() => {
    try {
      const weekday = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        weekday: 'long',
      }).format(now);
      const dayMonth = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        day: 'numeric',
        month: 'long',
      }).format(now);
      const monthOnly = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        month: 'long',
      }).format(now);
      const year = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        year: 'numeric',
      }).format(now);
      return { weekday, dayMonth, monthOnly, year };
    } catch {
      return { weekday: 'امروز', dayMonth: 'آذر', monthOnly: 'آذر', year: '۱۴۰۵' };
    }
  }, [now]);

  const calendarCells = useMemo(() => buildMonthlyJalaliCells(now), [now]);
  const effectiveApps = useMemo(() => mergeDesktopAppsWithDefaults(ownerApps), [ownerApps]);

  const hoursStr = toPersianDigits(String(now.getHours()).padStart(2, '0'));
  const minsStr = toPersianDigits(String(now.getMinutes()).padStart(2, '0'));

  const filteredApps = useMemo(
    () => filterOwnerApps(effectiveApps, menuTab, searchQuery, categoryFilter),
    [effectiveApps, menuTab, searchQuery, categoryFilter]
  );

  const runningApp = effectiveApps.find((a) => a.id === runningAppId) ?? null;

  if (!open) return null;

  const openBuilderForCreate = () => {
    setEditingAppId(null);
    setDraftTitle('');
    setDraftDescription('');
    setDraftCategory('ابزارها');
    setDraftLaunchType('builtin_calculator');
    setDraftUrl('');
    setDraftHtml('');
    setDraftPinned(true);
    setBuilderError('');
    setShowBuilder(true);
    setStartMenuOpen(false);
  };

  const openBuilderForEdit = (app: OwnerMiniApp) => {
    setEditingAppId(app.id);
    setDraftTitle(app.title);
    setDraftDescription(app.description);
    setDraftCategory(app.category);
    setDraftLaunchType(app.launchType);
    setDraftUrl(app.targetUrl ?? '');
    setDraftHtml(app.htmlCode ?? '');
    setDraftPinned(Boolean(app.isPinned));
    setBuilderError('');
    setShowBuilder(true);
    setStartMenuOpen(false);
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = draftTitle.trim();
    if (!cleanTitle) {
      setBuilderError('لطفاً عنوان برنامه را وارد کنید.');
      return;
    }
    if (draftLaunchType === 'web_url' && !/^https?:\/\//i.test(draftUrl.trim())) {
      setBuilderError('آدرس وب باید با http:// یا https:// شروع شود.');
      return;
    }
    if (draftLaunchType === 'html_widget' && !draftHtml.trim()) {
      setBuilderError('لطفاً کد HTML برنامه را وارد کنید.');
      return;
    }

    const meta =
      LAUNCH_TYPE_OPTIONS.find((opt) => opt.id === draftLaunchType) ??
      LAUNCH_TYPE_OPTIONS[0];
    const nextApp: OwnerMiniApp = {
      id: editingAppId ?? `owner-app-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: cleanTitle,
      description: draftDescription.trim() || meta.label,
      category: draftCategory,
      iconKey: meta.iconKey,
      accentGradient: meta.gradient,
      launchType: draftLaunchType,
      targetUrl: draftLaunchType === 'web_url' ? draftUrl.trim() : undefined,
      htmlCode: draftLaunchType === 'html_widget' ? draftHtml : undefined,
      isPinned: draftPinned,
      createdBy: currentUserName,
      createdAtMs: Date.now(),
      createdAtLabel: `${hoursStr}:${minsStr}`,
    };

    await onUpsertApp(nextApp);
    setShowBuilder(false);
    setEditingAppId(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="میز کار برنامه‌های کاربردی"
      data-testid="owner-desktop-workspace-modal"
      dir="rtl"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#040916] text-white select-none"
    >
      {/* Full-bleed Ambient Live Video Wallpaper */}
      <video
        autoPlay
        loop
        muted
        playsInline
        src="/assets/aistudio/predmet_ai_14050911_005924229_c08aa216.mp4"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040a18]/50 via-[#071226]/30 to-[#030712]/78"
      />

      {/* Slim PC Top Glass Header Strip */}
      <header className="relative z-20 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 border-b border-white/10 bg-slate-950/45 backdrop-blur-xl">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            data-testid="desktop-workspace-close-btn"
            onClick={onClose}
            className="min-h-[34px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-extrabold text-white flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>خروج از رایانه</span>
          </button>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-sky-300/20 text-[11px] truncate">
            <Laptop className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="font-extrabold text-sky-100 truncate">رایانه روبی‌چت</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isOwner && (
            <button
              type="button"
              data-testid="owner-add-app-btn"
              onClick={openBuilderForCreate}
              className="min-h-[34px] px-3 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-500 hover:brightness-105 text-slate-950 text-[11px] font-black flex items-center gap-1 shadow-[0_6px_18px_rgba(56,189,248,0.3)] cursor-pointer transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن برنامه</span>
            </button>
          )}
        </div>
      </header>

      {/* Main PC Desktop Stage */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 pb-20 pt-3">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Compact Desktop Telemetry & Jalali Calendar Widget */}
          <section className="lg:col-span-4 space-y-3">
            <div className="rounded-2xl bg-slate-950/60 border border-sky-300/20 backdrop-blur-2xl p-3.5 sm:p-4 shadow-[0_18px_48px_rgba(2,6,23,0.65)] space-y-3">
              {/* Top Row: Compact Glowing Clock (HH / MM) + Mini Wireframe */}
              <div className="flex items-center justify-between gap-2">
                <div
                  data-testid="desktop-stacked-clock"
                  dir="ltr"
                  className="flex flex-col leading-[0.88] font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-sky-100 to-sky-400 drop-shadow-[0_0_20px_rgba(56,189,248,0.45)]"
                >
                  <span className="text-4xl sm:text-5xl tabular-nums">{hoursStr}</span>
                  <span className="text-4xl sm:text-5xl tabular-nums mt-0.5">{minsStr}</span>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <svg
                    viewBox="0 0 80 80"
                    className="w-14 h-14 text-sky-300/85 drop-shadow-[0_0_10px_rgba(56,189,248,0.5)] animate-[spin_20s_linear_infinite]"
                    aria-hidden="true"
                  >
                    <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
                    <ellipse cx="40" cy="40" rx="34" ry="13" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.55" />
                    <ellipse cx="40" cy="40" rx="14" ry="34" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.55" />
                    <line x1="6" y1="40" x2="74" y2="40" stroke="currentColor" strokeWidth="0.9" opacity="0.4" />
                    <line x1="40" y1="6" x2="40" y2="74" stroke="currentColor" strokeWidth="0.9" opacity="0.4" />
                  </svg>
                  <span className="text-[10px] font-bold text-sky-200/90 tabular-nums">
                    {jalaliParts.dayMonth}
                  </span>
                </div>
              </div>

              {/* Compact 2-column PC Status Pills */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <div className="rounded-xl bg-white/[0.05] border border-white/10 px-2.5 py-2 flex items-center gap-2">
                  <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0 -rotate-90">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="3.5"
                      strokeDasharray="88"
                      strokeDashoffset="18"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="min-w-0">
                    <p className="text-[9.5px] text-slate-300">هسته رایانه</p>
                    <p className="text-[11px] font-black text-sky-300 tabular-nums">آماده به‌کار</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.05] border border-white/10 px-2.5 py-2 flex items-center gap-2">
                  <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0 -rotate-90">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#818cf8"
                      strokeWidth="3.5"
                      strokeDasharray="88"
                      strokeDashoffset="14"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="min-w-0">
                    <p className="text-[9.5px] text-slate-300">برنامه‌های نصب‌شده</p>
                    <p className="text-[11px] font-black text-indigo-300 tabular-nums">
                      {toPersianDigits(effectiveApps.length)} برنامه
                    </p>
                  </div>
                </div>
              </div>

              {/* Compact Monthly Jalali Calendar */}
              <div
                data-testid="desktop-jalali-calendar"
                className="rounded-xl bg-white/[0.05] border border-white/10 p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10.5px] font-bold">
                  <span className="flex items-center gap-1 text-sky-300">
                    <Calendar className="w-3 h-3" />
                    <span>{jalaliParts.monthOnly} {jalaliParts.year}</span>
                  </span>
                  <span className="text-slate-300">{jalaliParts.weekday}</span>
                </div>
                <div className="grid grid-cols-7 gap-0.5 text-center text-[9.5px] tabular-nums">
                  {calendarCells.map((c) => (
                    <span
                      key={c.dayNum}
                      className={`py-0.5 rounded-md font-bold ${
                        c.isToday
                          ? 'bg-sky-400 text-slate-950 font-black shadow-[0_0_8px_rgba(56,189,248,0.8)]'
                          : 'text-slate-300/80 hover:bg-white/10'
                      }`}
                    >
                      {toPersianDigits(c.dayNum)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Compact PC Desktop Shortcuts Grid */}
          <section className="lg:col-span-8 space-y-3">
            {effectiveApps.length === 0 ? (
              <div className="rounded-2xl bg-slate-950/60 border border-white/15 backdrop-blur-xl p-6 text-center space-y-2.5">
                <Laptop className="w-9 h-9 text-sky-300 mx-auto" />
                <p className="text-xs sm:text-sm font-extrabold text-white">
                  هنوز برنامه‌ای روی میز کار رایانه منتشر نشده است
                </p>
                <p className="text-[11px] text-slate-300">
                  {isOwner
                    ? 'با دکمه «افزودن برنامه» ابزارها یا لینک‌های دلخواه خود را به میز کار اضافه کنید.'
                    : 'پس از افزوده شدن برنامه‌ها توسط مدیر، میانبرها در این میز کار نمایش داده می‌شوند.'}
                </p>
              </div>
            ) : (
              <div
                data-testid="desktop-apps-grid"
                className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5"
              >
                {effectiveApps.map((app) => {
                  const isSystemApp = app.id.startsWith('sys-app-');
                  return (
                    <div
                      key={app.id}
                      data-testid={`desktop-app-card-${app.id}`}
                      className="group relative rounded-2xl bg-slate-950/60 hover:bg-slate-900/85 border border-white/15 hover:border-sky-300/50 backdrop-blur-xl p-2.5 sm:p-3 flex flex-col items-center text-center gap-2 transition-all shadow-[0_10px_24px_rgba(2,6,23,0.45)]"
                    >
                      {isOwner && !isSystemApp && (
                        <div className="absolute top-1.5 left-1.5 flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => openBuilderForEdit(app)}
                            aria-label={`ویرایش ${app.title}`}
                            className="w-6 h-6 rounded-md bg-white/10 hover:bg-sky-500/40 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteApp(app.id)}
                            aria-label={`حذف ${app.title}`}
                            className="w-6 h-6 rounded-md bg-white/10 hover:bg-rose-500/60 text-rose-200 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        data-testid={`desktop-launch-app-${app.id}`}
                        onClick={() => setRunningAppId(app.id)}
                        className="w-full flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${app.accentGradient} flex items-center justify-center text-white shadow-[0_8px_18px_rgba(14,165,233,0.28)] group-hover:scale-105 transition-transform`}
                        >
                          {renderAppIcon(app.iconKey, 'w-5 h-5')}
                        </div>
                        <div className="min-w-0 w-full space-y-0.5">
                          <p className="text-[11px] font-extrabold text-white truncate">
                            {app.title}
                          </p>
                          <p className="text-[9.5px] text-sky-200/75 truncate">
                            {app.category}
                          </p>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Running App Interactive PC Window */}
      {runningApp && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="desktop-running-app-window"
          className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl max-h-[84dvh] flex flex-col rounded-2xl bg-slate-900/95 border border-sky-300/30 backdrop-blur-2xl shadow-[0_28px_80px_rgba(2,6,23,0.9)] overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-950/80 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${runningApp.accentGradient} flex items-center justify-center text-white shrink-0`}
                >
                  {renderAppIcon(runningApp.iconKey, 'w-4 h-4')}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-black text-white truncate">
                    {runningApp.title}
                  </h4>
                  <p className="text-[10px] text-slate-400 truncate">
                    {runningApp.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="desktop-close-app-window"
                onClick={() => setRunningAppId(null)}
                aria-label="بستن پنجره برنامه"
                className="w-8 h-8 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {runningApp.launchType === 'builtin_calculator' && <CalculatorMiniApp />}
              {runningApp.launchType === 'builtin_notes' && (
                <NotesMiniApp appId={runningApp.id} />
              )}
              {runningApp.launchType === 'builtin_timer' && <TimerMiniApp />}
              {runningApp.launchType === 'builtin_palette' && <PaletteMiniApp />}
              {runningApp.launchType === 'web_url' && runningApp.targetUrl && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                    <span dir="ltr" className="truncate font-mono">
                      {runningApp.targetUrl}
                    </span>
                    <a
                      href={runningApp.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-sky-500/20 text-sky-300 font-bold flex items-center gap-1 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>باز کردن در تب جدید</span>
                    </a>
                  </div>
                  <iframe
                    src={runningApp.targetUrl}
                    title={runningApp.title}
                    sandbox="allow-scripts allow-forms allow-same-origin"
                    className="w-full h-[380px] rounded-2xl border border-white/15 bg-white"
                  />
                </div>
              )}
              {runningApp.launchType === 'html_widget' && (
                <iframe
                  srcDoc={runningApp.htmlCode ?? ''}
                  title={runningApp.title}
                  sandbox="allow-scripts"
                  className="w-full h-[380px] rounded-2xl border border-white/15 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner-Only App Builder Modal */}
      {isOwner && showBuilder && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="owner-app-builder-modal"
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md"
        >
          <form
            onSubmit={handleSaveApp}
            className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-3xl bg-slate-900 border border-sky-300/30 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h4 className="text-sm font-black text-white">
                {editingAppId ? 'ویرایش برنامه میز کار' : 'افزودن برنامه جدید به میز کار'}
              </h4>
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-200 mb-1">عنوان برنامه</label>
                <input
                  type="text"
                  data-testid="owner-app-title-input"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="مثلاً: ماشین‌حساب پیشرفته"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-white/15 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-200 mb-1">توضیح کوتاه</label>
                <input
                  type="text"
                  value={draftDescription}
                  onChange={(e) => setDraftDescription(e.target.value)}
                  placeholder="توضیح کاربرد برنامه برای کاربران"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-white/15 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-200 mb-1">دسته‌بندی</label>
                  <select
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value as OwnerAppCategory)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-white/15 text-white"
                  >
                    {APP_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-200 mb-1">نوع اجرا</label>
                  <select
                    data-testid="owner-app-launch-select"
                    value={draftLaunchType}
                    onChange={(e) =>
                      setDraftLaunchType(e.target.value as OwnerAppLaunchType)
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-white/15 text-white"
                  >
                    {LAUNCH_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {draftLaunchType === 'web_url' && (
                <div>
                  <label className="block font-bold text-slate-200 mb-1">
                    لینک وب‌اپلیکیشن (HTTPS)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={draftUrl}
                    onChange={(e) => setDraftUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-white/15 text-white text-left"
                  />
                </div>
              )}

              {draftLaunchType === 'html_widget' && (
                <div>
                  <label className="block font-bold text-slate-200 mb-1">
                    کد HTML تعاملی
                  </label>
                  <textarea
                    rows={5}
                    dir="ltr"
                    value={draftHtml}
                    onChange={(e) => setDraftHtml(e.target.value)}
                    placeholder="<h1>سلام روبی‌چت</h1>"
                    className="w-full p-3 rounded-xl bg-slate-950 border border-white/15 text-white font-mono text-left"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftPinned}
                  onChange={(e) => setDraftPinned(e.target.checked)}
                  className="rounded"
                />
                <span className="font-bold text-slate-200">
                  سنجاق کردن در بخش محبوب‌های منوی شروع
                </span>
              </label>

              {builderError && (
                <p className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/30 text-rose-200 font-bold">
                  {builderError}
                </p>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                className="min-h-[40px] px-4 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                data-testid="owner-app-save-btn"
                className="min-h-[40px] px-5 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950 text-xs font-black cursor-pointer"
              >
                انتشار روی میز کار
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Frosted Start Menu Overlay */}
      {startMenuOpen && (
        <div
          data-testid="desktop-start-menu"
          className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-[420px] z-30 rounded-3xl bg-slate-950/85 border border-sky-300/25 backdrop-blur-2xl shadow-[0_24px_72px_rgba(2,6,23,0.9)] p-4 space-y-3"
        >
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی برنامه در میز کار..."
              className="w-full min-h-[40px] pr-9 pl-3 rounded-xl bg-white/10 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-white/5 border border-white/10 text-[11px] font-bold">
            {(
              [
                { id: 'home', label: 'خانه', icon: Home },
                { id: 'pinned', label: 'محبوب‌ها', icon: Star },
                { id: 'all', label: 'برنامه‌ها', icon: Grid },
                { id: 'category', label: 'دسته‌ها', icon: LayoutGrid },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = menuTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMenuTab(t.id)}
                  className={`py-2 rounded-lg flex flex-col items-center gap-1 cursor-pointer ${
                    active ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {menuTab === 'category' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(['همه', ...APP_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="max-h-60 overflow-y-auto space-y-1.5">
            {filteredApps.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                برنامه‌ای در این بخش یافت نشد.
              </p>
            ) : (
              filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    setRunningAppId(app.id);
                    setStartMenuOpen(false);
                  }}
                  className="w-full p-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/10 flex items-center justify-between gap-2.5 text-right cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${app.accentGradient} flex items-center justify-center text-white shrink-0`}
                    >
                      {renderAppIcon(app.iconKey, 'w-4 h-4')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">
                        {app.title}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {app.description}
                      </p>
                    </div>
                  </div>
                  {app.isPinned && <Pin className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Bottom Frosted Glass Taskbar */}
      <footer className="relative z-20 px-4 sm:px-6 pb-3 pt-1 flex items-center justify-between">
        <div className="mx-auto flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-950/70 border border-white/15 backdrop-blur-2xl shadow-xl">
          <button
            type="button"
            data-testid="desktop-start-menu-btn"
            onClick={() => setStartMenuOpen((v) => !v)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
              startMenuOpen
                ? 'bg-sky-400 text-slate-950'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>شروع</span>
          </button>

          {effectiveApps.slice(0, 6).map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => setRunningAppId(app.id)}
              title={app.title}
              aria-label={`باز کردن ${app.title}`}
              className={`w-9 h-9 rounded-xl bg-gradient-to-br ${app.accentGradient} flex items-center justify-center text-white cursor-pointer transition-transform hover:scale-105 ${
                runningAppId === app.id ? 'ring-2 ring-white' : ''
              }`}
            >
              {renderAppIcon(app.iconKey, 'w-4 h-4')}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
};
