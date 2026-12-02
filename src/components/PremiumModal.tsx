import React, { useEffect, useState } from 'react';
import {
  AudioLines,
  BadgeCheck,
  CalendarClock,
  Check,
  Clock,
  Crown,
  EyeOff,
  Film,
  FolderKanban,
  History,
  Languages,
  Layers,
  Palette,
  PhoneCall,
  Pin,
  ShieldCheck,
  Sparkles,
  Sticker,
  UploadCloud,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AppAccount,
  DirectoryUser,
  OwnerPremiumConfig,
  PremiumBadgeIcon,
  PremiumPlanId,
  UserProfile,
} from '../types/rubika';
import { formatToman, toPersianDigits } from '../utils/chatLogic';
import { isAppOwner } from '../utils/moderationLogic';
import {
  formatPersianDateTimeParts,
  formatPremiumRemainingDays,
  getPremiumBadgeOption,
  getPremiumPlanById,
  PREMIUM_BADGE_OPTIONS,
  PREMIUM_FEATURES,
  resolvePremiumPlans,
} from '../utils/premiumLogic';
import { PremiumBadge } from './PremiumBadge';

interface PremiumModalProps {
  open: boolean;
  profile: UserProfile;
  walletBalance: number;
  highlightFeature?: string | null;
  onClose: () => void;
  onPurchasePlan: (
    planId: PremiumPlanId,
    badgeIcon: PremiumBadgeIcon
  ) => { ok: boolean; error?: string };
  onSelectBadgeIcon: (badgeIcon: PremiumBadgeIcon) => void;
  onSelectCustomEmojiStatus?: (emoji: string) => void;
  onToggleGhostMode?: () => void;
  onToggleAutoTranslate?: () => void;
  onTogglePremiumOption?: (
    key: 'premiumHighContrast8k' | 'premiumPriorityAudio' | 'premiumStory48h'
  ) => void;
  onCancelPremium: () => void;
  onOpenWalletTopup: () => void;
  accounts?: AppAccount[];
  directoryUsers?: DirectoryUser[];
  onOwnerToggleUserPremium?: (
    target: { username: string; phone?: string; name?: string },
    enable: boolean,
    planId?: PremiumPlanId,
    badgeIcon?: PremiumBadgeIcon
  ) => void;
  ownerPremiumConfig?: OwnerPremiumConfig;
}

const FEATURE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'blue-tick-live': BadgeCheck,
  'voice-to-text': AudioLines,
  'exclusive-stickers': Sticker,
  'ghost-mode': EyeOff,
  'instant-translate': Languages,
  'upload-8k': Film,
  'pro-templates': Palette,
  'pin-limit': Pin,
  'pro-folders': FolderKanban,
  'double-speed': UploadCloud,
  'studio-8k-audio': PhoneCall,
  'live-shimmer-8k': Sparkles,
  'story-48h-boost': Layers,
  'unlimited-schedule': Clock,
  'sub-ledger': History,
  'ad-free': ShieldCheck,
  'rubino-analytics': Layers,
  'vip-qr-card': BadgeCheck,
  'vip-support': ShieldCheck,
};

export const PremiumModal: React.FC<PremiumModalProps> = ({
  open,
  profile,
  walletBalance,
  highlightFeature,
  onClose,
  onPurchasePlan,
  onSelectBadgeIcon,
  onSelectCustomEmojiStatus,
  onToggleGhostMode,
  onToggleAutoTranslate,
  onTogglePremiumOption,
  onCancelPremium,
  onOpenWalletTopup,
  accounts = [],
  directoryUsers = [],
  onOwnerToggleUserPremium,
  ownerPremiumConfig,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'features' | 'ledger'>('features');
  const [ownerControlQuery, setOwnerControlQuery] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState<PremiumPlanId>(
    profile.premiumPlan ?? 'quarterly'
  );
  const [selectedBadge, setSelectedBadge] = useState<PremiumBadgeIcon>(
    profile.premiumBadgeIcon ?? 'blue_tick'
  );
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    if (!open) return;
    setActiveSubTab('features');
    setSelectedPlanId(profile.premiumPlan ?? 'quarterly');
    setSelectedBadge(profile.premiumBadgeIcon ?? 'blue_tick');
    setStatusMsg(null);
    setConfirmCancel(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const ownerAccessGranted = isAppOwner(profile);

  const ownerManagedUsers = React.useMemo(() => {
    if (!ownerAccessGranted) return [];
    const seen = new Set<string>();
    const list: {
      name: string;
      username: string;
      phone?: string;
      isPremium: boolean;
      badgeIcon?: PremiumBadgeIcon;
    }[] = [];
    for (const acc of accounts) {
      const key = acc.username.toLowerCase();
      if (key === profile.username.toLowerCase() || seen.has(key)) continue;
      seen.add(key);
      list.push({
        name: acc.name,
        username: acc.username,
        phone: acc.phone,
        isPremium: Boolean(acc.isPremium),
        badgeIcon: acc.premiumBadgeIcon,
      });
    }
    for (const du of directoryUsers) {
      const key = du.username.toLowerCase();
      if (key === profile.username.toLowerCase() || seen.has(key) || du.isPermanentlyBanned) continue;
      seen.add(key);
      list.push({
        name: du.name,
        username: du.username,
        phone: du.phone,
        isPremium: Boolean(du.isPremium),
        badgeIcon: du.premiumBadgeIcon,
      });
    }
    const q = ownerControlQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.phone && u.phone.includes(q))
    );
  }, [ownerAccessGranted, accounts, directoryUsers, profile.username, ownerControlQuery]);

  if (!open) return null;

  const isPremium = Boolean(profile.isPremium);
  const dynamicPlans = resolvePremiumPlans(ownerPremiumConfig);
  const selectedPlan = getPremiumPlanById(selectedPlanId, ownerPremiumConfig);
  const hasEnoughBalance = walletBalance >= selectedPlan.priceToman;
  const activePlanInfo = profile.premiumPlan
    ? getPremiumPlanById(profile.premiumPlan, ownerPremiumConfig)
    : null;
  const purchasedParts = profile.premiumPurchasedAt
    ? formatPersianDateTimeParts(profile.premiumPurchasedAt)
    : null;
  const expiresParts = profile.premiumExpiresAt
    ? formatPersianDateTimeParts(profile.premiumExpiresAt)
    : null;
  const historyRecords = profile.subscriptionHistory ?? [];

  const handleCheckout = () => {
    const res = onPurchasePlan(selectedPlanId, selectedBadge);
    if (!res.ok) {
      setStatusMsg({
        kind: 'err',
        text: res.error ?? 'موجودی کیف پول برای خرید این اشتراک کافی نیست.',
      });
      return;
    }
    setStatusMsg({
      kind: 'ok',
      text: `${selectedPlan.title} روبی‌چت پرمیوم 8K با تیک زنده فعال شد و در گردش اشتراک ثبت گردید.`,
    });
  };

  const handleBadgePick = (badgeId: PremiumBadgeIcon) => {
    setSelectedBadge(badgeId);
    if (isPremium) {
      onSelectBadgeIcon(badgeId);
      setStatusMsg({
        kind: 'ok',
        text: `نشان زنده «${getPremiumBadgeOption(badgeId).label}» کنار نام شما فعال شد.`,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="premium-modal-title"
      data-testid="premium-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2.5 sm:p-5"
    >
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-600 px-5 sm:px-6 py-4 sm:py-5 text-white shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer-8k"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
                <PremiumBadge icon={selectedBadge} size="lg" />
              </div>
              <div className="min-w-0">
                <h2
                  id="premium-modal-title"
                  className="text-lg sm:text-xl font-extrabold tracking-tight"
                >
                  روبی‌چت پرمیوم Ultra 8K+
                </h2>
                <p className="text-xs text-indigo-100 mt-0.5 leading-relaxed">
                  {isPremium && activePlanInfo
                    ? `اشتراک فعال: ${activePlanInfo.title} · ${toPersianDigits(
                        formatPremiumRemainingDays(profile.premiumExpiresAt)
                      )}`
                    : 'بزودی... · تیک آبی و سبز زنده برای نمایش روی پروفایل شما'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره اشتراک پرمیوم"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live Wallet & User Preview Strip */}
          <div className="relative mt-3.5 pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold">{profile.name}</span>
              <PremiumBadge icon={selectedBadge} size="md" />
              <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                بزودی...
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-bold tabular-nums">
              <Wallet className="w-4 h-4 text-amber-300" />
              <span>موجودی روبی‌پی: {formatToman(walletBalance)} (بزودی...)</span>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div
            role="tablist"
            aria-label="بخش‌های اشتراک پرمیوم"
            className="mt-3.5 grid grid-cols-2 gap-2 bg-black/15 p-1 rounded-2xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'features'}
              data-testid="premium-tab-features"
              onClick={() => setActiveSubTab('features')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeSubTab === 'features'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>امکانات و خرید ({toPersianDigits(PREMIUM_FEATURES.length)} ویژگی)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'ledger'}
              data-testid="premium-tab-ledger"
              onClick={() => setActiveSubTab('ledger')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeSubTab === 'ledger'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <CalendarClock className="w-4 h-4" />
              <span>ساعت، تاریخ و گردش اشتراک</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6">
          <div
            data-testid="premium-coming-soon-banner"
            className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3"
          >
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-200">
                اشتراک پرمیوم روبی‌چت به‌زودی فعال می‌شود
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                فقط یک نشان تیک آبی یا تیک سبز روی پروفایل قرار می‌گیرد و خرید اشتراک فعلاً غیرفعال است.
              </p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold shrink-0">
              بزودی...
            </span>
          </div>

          {ownerPremiumConfig?.promoBannerText && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs font-extrabold text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{ownerPremiumConfig.promoBannerText}</span>
            </div>
          )}

          {statusMsg && (
            <div
              role="status"
              data-testid="premium-status-banner"
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                statusMsg.kind === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              }`}
            >
              <span>{statusMsg.text}</span>
              {statusMsg.kind === 'err' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWalletTopup();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  شارژ کیف پول
                </button>
              )}
            </div>
          )}

          {/* Active Subscription Exact Date/Time Strip (visible in both tabs when active) */}
          {isPremium && purchasedParts && expiresParts && (
            <div
              data-testid="premium-active-datetime-card"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-gradient-to-l from-emerald-50 to-sky-50 dark:from-emerald-950/30 dark:to-sky-950/30 border border-emerald-200 dark:border-emerald-800/70"
            >
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>تاریخ و ساعت فعال‌سازی اشتراک</span>
                </p>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {purchasedParts.dateLabel} · ساعت {purchasedParts.timeLabel}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>تاریخ و ساعت انقضا</span>
                </p>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {expiresParts.dateLabel} · ساعت {expiresParts.timeLabel}
                </p>
              </div>
            </div>
          )}

          {activeSubTab === 'features' ? (
            <>
              {/* Live Premium Controls when Subscribed */}
              {isPremium && (onToggleGhostMode || onToggleAutoTranslate || onTogglePremiumOption) && (
                <section data-testid="premium-options-grid" className="space-y-3">
                  <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    تنظیمات و گزینه‌های فعال پرمیوم 8K+
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {onToggleGhostMode && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(profile.ghostMode)}
                        onClick={onToggleGhostMode}
                        className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          profile.ghostMode
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EyeOff className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                              حالت روح (Ghost Mode)
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              مطالعه پیام‌ها در حالت حریم خصوصی کامل
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                            profile.ghostMode
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {profile.ghostMode ? 'فعال' : 'خاموش'}
                        </span>
                      </button>
                    )}

                    {onToggleAutoTranslate && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(profile.autoTranslateMessages)}
                        onClick={onToggleAutoTranslate}
                        className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          profile.autoTranslateMessages
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Languages className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                              ترجمه آنی پیام‌ها
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              نمایش دکمه ترجمه در گفتگوها
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                            profile.autoTranslateMessages
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {profile.autoTranslateMessages ? 'فعال' : 'خاموش'}
                        </span>
                      </button>
                    )}

                    {onTogglePremiumOption && (
                      <>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={profile.premiumHighContrast8k !== false}
                          onClick={() => onTogglePremiumOption('premiumHighContrast8k')}
                          className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            profile.premiumHighContrast8k !== false
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                درخشش زنده 8K+ پروفایل
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                تلالؤ پیوسته روی نشان‌ها و کارت‌ها
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                              profile.premiumHighContrast8k !== false
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {profile.premiumHighContrast8k !== false ? 'فعال' : 'خاموش'}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={profile.premiumPriorityAudio !== false}
                          onClick={() => onTogglePremiumOption('premiumPriorityAudio')}
                          className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            profile.premiumPriorityAudio !== false
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PhoneCall className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                صدای استودیویی و تماس 8K
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                حذف نویز هوشمند در مکالمات
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                              profile.premiumPriorityAudio !== false
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {profile.premiumPriorityAudio !== false ? 'فعال' : 'خاموش'}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(profile.premiumStory48h)}
                          onClick={() => onTogglePremiumOption('premiumStory48h')}
                          className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer sm:col-span-2 ${
                            profile.premiumStory48h
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                ماندگاری دوگانه استوری (۴۸ ساعت به جای ۲۴ ساعت)
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                استوری‌های جدید شما با دو برابر ماندگاری در صدر نوار استوری نمایش داده می‌شوند
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                              profile.premiumStory48h
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {profile.premiumStory48h ? '۴۸ ساعته' : '۲۴ ساعته'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </section>
              )}

              {/* Plan Selection */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {isPremium ? 'تمدید یا تغییر دوره اشتراک' : 'انتخاب طرح اشتراک'}
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    پرداخت آنی از کیف پول روبی‌پی
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {dynamicPlans.map((plan) => {
                    const active = selectedPlanId === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        data-testid={`premium-plan-${plan.id}`}
                        onClick={() => setSelectedPlanId(plan.id)}
                        aria-pressed={active}
                        className={`relative p-4 rounded-2xl border text-right flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                          active
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/30'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-indigo-400'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                              {plan.title}
                            </span>
                            {plan.discountBadge && (
                              <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                                {plan.discountBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {plan.durationLabel}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                          <p className="text-base font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            {formatToman(plan.priceToman)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            ماهانه {formatToman(plan.monthlyEquivalentToman)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Selectable Live 8K Badges: Blue Tick & Emerald Tick Only */}
              <section className="space-y-2.5 opacity-75">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    نشان تک‌شکلک پروفایل (فقط تیک آبی یا تیک سبز)
                  </h3>
                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    بزودی...
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {PREMIUM_BADGE_OPTIONS.map((opt) => {
                    const chosen = selectedBadge === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled
                        data-testid={`premium-badge-opt-${opt.id}`}
                        aria-pressed={chosen}
                        className={`min-h-[46px] px-2.5 py-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold cursor-not-allowed ${
                          chosen
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <PremiumBadge icon={opt.id} size="md" />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 16 Telegram-style & Ultra 8K Features */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    تمامی امکانات اختصاصی پرمیوم ({toPersianDigits(PREMIUM_FEATURES.length)} ویژگی)
                  </h3>
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    نسخه Ultra 8K
                  </span>
                </div>

                <div
                  data-testid="premium-features-grid"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  {PREMIUM_FEATURES.map((feat, idx) => {
                    const Icon = FEATURE_ICONS[feat.id] ?? Sparkles;
                    return (
                      <div
                        key={feat.id}
                        className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                          feat.isNew
                            ? 'bg-indigo-50/50 dark:bg-indigo-950/30 border-indigo-200/80 dark:border-indigo-800/70'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-700/70'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {toPersianDigits(idx + 1)}. {feat.title}
                            </p>
                            {feat.isNew && (
                              <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-300 shrink-0">
                                جدید
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {feat.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
              {ownerAccessGranted && onOwnerToggleUserPremium && (
                <section
                  data-testid="owner-premium-control-panel"
                  className="p-4 rounded-2xl bg-sky-50/75 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 space-y-3 opacity-85"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Crown className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                            کنترل دسترسی پرمیوم کاربران توسط مالک ({profile.name})
                          </h3>
                          <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                            بزودی...
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          مدیریت اشتراک پرمیوم کاربران پس از فعال‌سازی نهایی باز می‌شود (بزودی...)
                        </p>
                      </div>
                    </div>
                    <input
                      type="search"
                      value={ownerControlQuery}
                      onChange={(e) => setOwnerControlQuery(e.target.value)}
                      placeholder="فیلتر کاربر (@آیدی یا شماره)..."
                      className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {ownerManagedUsers.map((u) => (
                      <div
                        key={u.username}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {u.name}
                            </p>
                            {u.isPremium && <PremiumBadge icon={u.badgeIcon ?? 'blue_tick'} size="sm" />}
                          </div>
                          <p dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {u.username}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled
                          data-testid={`owner-modal-toggle-premium-${u.username}`}
                          className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed shrink-0"
                        >
                          بزودی...
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            /* Subscription Date, Time & Ledger History Tab */
            <section data-testid="premium-ledger-section" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    ساعت، تاریخ و گردش اشتراک پرمیوم
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    ثبت دقیق زمان خرید، تمدید، تغییر نشان و لغو اشتراک با ساعت و تاریخ کامل
                  </p>
                </div>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {toPersianDigits(historyRecords.length)} تراکنش اشتراک
                </span>
              </div>

              {historyRecords.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                  <History className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    هنوز تراکنشی در گردش اشتراک ثبت نشده است.
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    به‌محض فعال‌سازی یا تمدید پرمیوم، تاریخ، ساعت و مبلغ دقیق اینجا نمایش داده می‌شود.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
                  {historyRecords.map((rec) => {
                    const badgeOpt = getPremiumBadgeOption(rec.badgeIcon);
                    const actionLabel =
                      rec.action === 'activate'
                        ? 'فعال‌سازی اشتراک'
                        : rec.action === 'renew'
                          ? 'تمدید اشتراک'
                          : 'لغو اشتراک';
                    return (
                      <div
                        key={rec.id}
                        data-testid="subscription-ledger-item"
                        className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                            <PremiumBadge icon={rec.badgeIcon} size="md" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                              {actionLabel} · {rec.planTitle}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                              {rec.dateLabel} · ساعت {rec.timeLabel}
                              {' · '}
                              نشان: {badgeOpt.label}
                            </p>
                            {rec.action !== 'cancel' && rec.expiresDateLabel && (
                              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                                اعتبار تا: {rec.expiresDateLabel}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-left shrink-0 tabular-nums">
                          <p
                            className={`text-xs sm:text-sm font-extrabold ${
                              rec.amountToman > 0
                                ? 'text-indigo-700 dark:text-indigo-300'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {rec.amountToman > 0 ? formatToman(rec.amountToman) : 'لغو دستی'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Footer CTA (Disabled - Coming Soon) */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
            فعال‌سازی و خرید اشتراک پرمیوم به‌زودی باز می‌شود.
          </span>

          <div className="flex items-center gap-2 mr-auto">
            <button
              type="button"
              disabled
              data-testid="activate-premium-btn"
              className="min-h-[44px] px-5 rounded-xl bg-slate-400 dark:bg-slate-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 opacity-75 cursor-not-allowed whitespace-nowrap"
            >
              <Clock className="w-4 h-4" />
              <span>بزودی...</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
