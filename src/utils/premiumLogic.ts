import type {
  Chat,
  Message,
  OwnerPremiumConfig,
  PremiumBadgeIcon,
  PremiumPlanId,
  SubscriptionRecord,
  UserProfile,
  WalletTransaction,
} from '../types/rubika';
import { processWalletTransaction } from './superAppLogic';

export interface PremiumPlan {
  id: PremiumPlanId;
  title: string;
  durationDays: number;
  durationLabel: string;
  priceToman: number;
  monthlyEquivalentToman: number;
  discountBadge?: string;
  tagline: string;
  isPopular?: boolean;
}

export interface PremiumBadgeOption {
  id: PremiumBadgeIcon;
  label: string;
  subtitle: string;
  colorClass: string;
  bgClass: string;
  isLive8k?: boolean;
}

export interface PremiumFeatureItem {
  id: string;
  title: string;
  description: string;
  isNew?: boolean;
}

export const FREE_PIN_LIMIT = 3;
export const PREMIUM_PIN_LIMIT = 10;
export const LATEST_APP_VERSION = '8.0.0';

export const APP_RELEASE_NOTES = [
  {
    version: '8.0.0 Ultra 8K+',
    dateFa: '۱۴۰۵/۰۹/۱۰',
    title: 'ارتقای موتور بصری 8K+ با درخشش زنده، تشخیص گفتار و قالب‌های اختصاصی',
    highlights: [
      'موتور درخشش زنده 8K+ (Live Shimmer) با حرکت واقعی نور و ذرات کریستالی در رابط کاربری',
      'تشخیص گفتار فارسی (Voice-to-Text) مستقیم در نوار ورودی گفتگوها برای تبدیل فوری صدا به پیام متنی',
      'دسته‌بندی پیشرفته استیکرهای متحرک همراه با ۶ استیکر جدید و شکلک‌های بیشتر',
      'قالب‌های زیبای صفحه گفتگو (شفق بلوری، کاشی ایرانی، مخمل کهکشانی، ابریشم) و قالب‌های اختصاصی گروه و کانال',
      'مدیریت زمان استوری ۲۴ ساعته با حذف خودکار پس از ۲۴ ساعت و نمایش شمارشگر باقی‌مانده',
      'نشان رسمی تیک آبی و تیک سبز پرمیوم و صدای استودیویی 8K (در نسخه به‌زودی)',
    ],
  },
  {
    version: '5.0.0 Ultra 8K',
    dateFa: '۱۴۰۵/۰۸/۲۶',
    title: 'نسخه پیشین روبی‌چت ۵.۰ با تیک آبی زنده و گالری هوشمند',
    highlights: [
      'افزودن قابلیت‌های پرمیوم و تیک آبی زنده 8K',
      'باز شدن خودکار گالری تصاویر و ویدیوها هنگام ارسال رسانه در گفتگوها',
      'ساعت، تاریخ و گردش کامل اشتراک پرمیوم همراه با تاریخچه تراکنش‌ها',
    ],
  },
];

export const PREMIUM_PLANS: PremiumPlan[] = [
  {
    id: 'monthly',
    title: 'اشتراک ماهانه',
    durationDays: 30,
    durationLabel: '۱ ماهه (۳۰ روز)',
    priceToman: 99_000,
    monthlyEquivalentToman: 99_000,
    tagline: 'شروع سریع تمام ۱۶ قابلیت ویژه پرمیوم',
  },
  {
    id: 'quarterly',
    title: 'اشتراک سه‌ماهه',
    durationDays: 90,
    durationLabel: '۳ ماهه (۹۰ روز)',
    priceToman: 249_000,
    monthlyEquivalentToman: 83_000,
    discountBadge: '۱۶٪ تخفیف',
    tagline: 'محبوب‌ترین انتخاب کاربران روبی‌چت',
    isPopular: true,
  },
  {
    id: 'annual',
    title: 'اشتراک سالانه',
    durationDays: 365,
    durationLabel: '۱ ساله (۳۶۵ روز)',
    priceToman: 790_000,
    monthlyEquivalentToman: 65_800,
    discountBadge: '۳۳٪ تخفیف',
    tagline: 'به‌صرفه‌ترین طرح برای استفاده دائمی',
  },
];

export const DEFAULT_OWNER_PREMIUM_CONFIG: OwnerPremiumConfig = {
  plans: {
    monthly: {
      priceToman: 99_000,
      tagline: 'شروع سریع تمام ۲۰ قابلیت ویژه پرمیوم',
    },
    quarterly: {
      priceToman: 249_000,
      discountBadge: '۱۶٪ تخفیف',
      tagline: 'محبوب‌ترین انتخاب کاربران روبی‌چت',
    },
    annual: {
      priceToman: 790_000,
      discountBadge: '۳۳٪ تخفیف',
      tagline: 'به‌صرفه‌ترین طرح برای استفاده دائمی',
    },
  },
  freePinLimit: FREE_PIN_LIMIT,
  premiumPinLimit: PREMIUM_PIN_LIMIT,
  promoBannerText: 'تخفیف ویژه مشترکین روبی‌چت Ultra 8K',
};

export function resolvePremiumPlans(config?: OwnerPremiumConfig): PremiumPlan[] {
  if (!config) return PREMIUM_PLANS;
  return PREMIUM_PLANS.map((plan) => {
    const override = config.plans?.[plan.id];
    if (!override) return plan;
    const priceToman = Math.max(1_000, Math.round(override.priceToman));
    const months = Math.max(1, Math.round(plan.durationDays / 30));
    return {
      ...plan,
      priceToman,
      monthlyEquivalentToman: Math.round(priceToman / months),
      discountBadge: override.discountBadge?.trim() || undefined,
      tagline: override.tagline?.trim() || plan.tagline,
    };
  });
}

export const PREMIUM_BADGE_OPTIONS: PremiumBadgeOption[] = [
  {
    id: 'blue_tick',
    label: 'تیک آبی رسمی',
    subtitle: 'نشان تایید آبی 8K',
    colorClass: 'text-sky-500',
    bgClass: 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800',
    isLive8k: true,
  },
  {
    id: 'emerald_tick',
    label: 'تیک سبز رسمی',
    subtitle: 'نشان تایید سبز 8K',
    colorClass: 'text-emerald-500',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
    isLive8k: true,
  },
];

export function normalizePremiumBadgeIcon(icon?: string | null): PremiumBadgeIcon {
  return icon === 'emerald_tick' ? 'emerald_tick' : 'blue_tick';
}

export const PREMIUM_FEATURES: PremiumFeatureItem[] = [
  {
    id: 'blue-tick-live',
    title: 'تیک آبی و تیک سبز رسمی 8K',
    description: 'نمایش یک نشان رسمی زنده (تیک آبی یا تیک سبز) کنار نام کاربری پروفایل',
    isNew: true,
  },
  {
    id: 'voice-to-text',
    title: 'تبدیل پیام صوتی به متن فارسی',
    description: 'مشاهده متن دقیق پیام‌های صوتی در گفتگوها بدون نیاز به هندزفری',
  },
  {
    id: 'exclusive-stickers',
    title: 'استیکرها و واکنش‌های اختصاصی',
    description: 'دسترسی کامل به استیکرهای متحرک طلایی و واکنش‌های ویژه در چت‌ها',
  },
  {
    id: 'pin-limit',
    title: 'سنجاق کردن تا ۱۰ گفتگو',
    description: 'افزایش ظرفیت گفتگوهای سنجاق‌شده از ۳ مورد به ۱۰ مورد هم‌زمان',
  },
  {
    id: 'upload-8k',
    title: 'آپلود ۴ گیگابایتی با کیفیت 8K Ultra HD',
    description: 'ارسال تصاویر و ویدیوها با وضوح کامل 8K بدون افت کیفیت و فشرده‌سازی',
    isNew: true,
  },
  {
    id: 'ghost-mode',
    title: 'حالت روح و مخفی‌سازی وضعیت آنلاین',
    description: 'مخفی کردن وضعیت آنلاین و در حال تایپ در تنظیمات پیشرفته',
    isNew: true,
  },
  {
    id: 'instant-translate',
    title: 'ترجمه آنی پیام‌ها داخل گفتگو',
    description: 'ترجمه هوشمند پیام‌های انگلیسی، عربی و سایر زبان‌ها به فارسی روان با یک کلیک',
    isNew: true,
  },
  {
    id: 'double-speed',
    title: 'سرعت دانلود و پخش دوبرابر سرورها',
    description: 'اولویت پهنای باند اختصاصی برای دانلود فوری فیلم‌ها و استوری‌های پرحجم',
  },
  {
    id: 'pro-templates',
    title: 'قالب‌های شیشه‌ای و حباب‌های VIP',
    description: 'دسترسی به قالب‌های حرفه‌ای Glass Pro، OLED 8K و رنگ‌بندی اختصاصی گفتگو',
    isNew: true,
  },
  {
    id: 'sub-ledger',
    title: 'گزارش ساعت، تاریخ و گردش اشتراک',
    description: 'مشاهده دقیق زمان فعال‌سازی، تاریخ انقضا و سابقه کامل تمدید و پرداخت‌ها',
    isNew: true,
  },
  {
    id: 'unlimited-schedule',
    title: 'زمان‌بندی پیشرفته پیام‌ها بدون محدودیت',
    description: 'ثبت صف پیام‌های زمان‌بندی‌شده برای روزها و هفته‌های آینده در همه چت‌ها',
    isNew: true,
  },
  {
    id: 'pro-folders',
    title: 'ساخت و مدیریت تا ۱۰ پوشه گفتگو',
    description: 'دسته‌بندی حرفه‌ای گفتگوهای کاری، خانوادگی، کانال‌ها و آرشیو هوشمند',
    isNew: true,
  },
  {
    id: 'rubino-analytics',
    title: 'آمار پیشرفته بازدید و دنبال‌کنندگان روبینو',
    description: 'تحلیل تعامل پست‌ها و مشاهده فهرست دقیق دنبال‌کنندگان و دنبال‌شوندگان',
    isNew: true,
  },
  {
    id: 'vip-qr-card',
    title: 'کارت دیجیتال QR پرمیوم با لوگوی زنده',
    description: 'اشتراک‌گذاری پروفایل و گروه‌ها با طراحی اختصاصی ویژه اعضای پرمیوم',
    isNew: true,
  },
  {
    id: 'ad-free',
    title: 'محیط کاملاً بدون تبلیغ و مزاحمت',
    description: 'حذف تبلیغات در کانال‌ها، ویترین خدمات و بخش تماشاخانه فیلم و سریال',
  },
  {
    id: 'vip-support',
    title: 'پشتیبانی ۲۴ ساعته و دسترسی زودهنگام',
    description: 'پاسخگویی اولویت‌دار تیم روبی‌چت و دریافت زودهنگام به‌روزرسانی‌های نسخه جدید',
  },
  {
    id: 'live-shimmer-8k',
    title: 'درخشش زنده 8K+ و هاله کریستالی',
    description: 'افکت درخشش واقعی و پیوسته روی تیک آبی، استوری‌ها و کارت پروفایل شما',
    isNew: true,
  },
  {
    id: 'studio-8k-audio',
    title: 'کیفیت استودیویی در تماس‌های صوتی و تصویری',
    description: 'پهنای باند اختصاصی با حذف نویز هوشمند در تماس‌های مستقیم و گروهی',
    isNew: true,
  },
  {
    id: 'story-48h-boost',
    title: 'ماندگاری دوگانه و اولویت استوری‌ها',
    description: 'امکان تمدید نمایش استوری از ۲۴ ساعت تا ۴۸ ساعت به انتخاب کاربر پرمیوم',
    isNew: true,
  },
];

export function getPremiumPlanById(
  planId: PremiumPlanId,
  config?: OwnerPremiumConfig
): PremiumPlan {
  const plans = resolvePremiumPlans(config);
  return plans.find((p) => p.id === planId) ?? plans[0];
}

export function getPremiumBadgeOption(icon?: PremiumBadgeIcon | string): PremiumBadgeOption {
  const normalized = normalizePremiumBadgeIcon(icon);
  return PREMIUM_BADGE_OPTIONS.find((b) => b.id === normalized) ?? PREMIUM_BADGE_OPTIONS[0];
}

export function getMaxPinnedChats(
  isPremium: boolean,
  config?: OwnerPremiumConfig
): number {
  if (config) {
    return isPremium
      ? Math.max(1, config.premiumPinLimit)
      : Math.max(1, config.freePinLimit);
  }
  return isPremium ? PREMIUM_PIN_LIMIT : FREE_PIN_LIMIT;
}

export function canTogglePinChat(
  chats: Chat[],
  chatId: string,
  isPremium: boolean,
  config?: OwnerPremiumConfig
): {
  allowed: boolean;
  currentPinnedCount: number;
  maxPinned: number;
  error?: string;
} {
  const target = chats.find((c) => c.id === chatId);
  const currentPinnedCount = chats.filter((c) => c.isPinned).length;
  const maxPinned = getMaxPinnedChats(isPremium, config);
  const freeLimit = config ? Math.max(1, config.freePinLimit) : FREE_PIN_LIMIT;
  const premiumLimit = config ? Math.max(1, config.premiumPinLimit) : PREMIUM_PIN_LIMIT;

  if (!target) {
    return { allowed: false, currentPinnedCount, maxPinned, error: 'گفتگو یافت نشد.' };
  }

  if (target.isPinned) {
    return { allowed: true, currentPinnedCount, maxPinned };
  }

  if (currentPinnedCount >= maxPinned) {
    return {
      allowed: false,
      currentPinnedCount,
      maxPinned,
      error: isPremium
        ? `سقف ${maxPinned} گفتگوی سنجاق‌شده پر شده است.`
        : `در نسخه رایگان حداکثر ${freeLimit} گفتگو قابل سنجاق است. برای سنجاق تا ${premiumLimit} گفتگو، اشتراک پرمیوم را فعال کنید.`,
    };
  }

  return { allowed: true, currentPinnedCount, maxPinned };
}

export function formatPersianDateTimeParts(ms: number): {
  dateLabel: string;
  timeLabel: string;
  fullLabel: string;
} {
  try {
    const d = new Date(ms);
    const dateLabel = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
    const timeLabel = new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
    return {
      dateLabel,
      timeLabel,
      fullLabel: `${dateLabel} · ساعت ${timeLabel}`,
    };
  } catch {
    return {
      dateLabel: '۱۴۰۵/۰۸/۲۶',
      timeLabel: '۱۲:۰۰',
      fullLabel: '۱۴۰۵/۰۸/۲۶ · ساعت ۱۲:۰۰',
    };
  }
}

export function sanitizePremiumExpiry(
  profile: UserProfile,
  nowMs = Date.now()
): UserProfile {
  if (!profile.isPremium || !profile.premiumExpiresAt) return profile;
  const maxReasonableMs = nowMs + 1095 * 24 * 60 * 60 * 1000;
  if (profile.premiumExpiresAt <= maxReasonableMs) return profile;
  const planDays = profile.premiumPlan ? getPremiumPlanById(profile.premiumPlan).durationDays : 90;
  return {
    ...profile,
    premiumExpiresAt: nowMs + planDays * 24 * 60 * 60 * 1000,
  };
}

export function formatPremiumRemainingDays(expiresAt?: number, nowMs = Date.now()): string {
  if (!expiresAt || expiresAt <= nowMs) return 'منقضی شده';
  const days = Math.max(1, Math.ceil((expiresAt - nowMs) / (24 * 60 * 60 * 1000)));
  return `${days} روز باقی‌مانده`;
}

export function purchasePremiumSubscription(params: {
  currentBalance: number;
  currentTransactions: WalletTransaction[];
  profile: UserProfile;
  planId: PremiumPlanId;
  badgeIcon?: PremiumBadgeIcon;
  nowMs?: number;
  premiumConfig?: OwnerPremiumConfig;
}): {
  ok: boolean;
  error?: string;
  balance: number;
  transactions: WalletTransaction[];
  nextProfile: UserProfile;
  plan: PremiumPlan;
  record?: SubscriptionRecord;
} {
  const plan = getPremiumPlanById(params.planId, params.premiumConfig);
  const nowMs = params.nowMs ?? Date.now();
  const isRenewal = Boolean(params.profile.isPremium);
  const txResult = processWalletTransaction(params.currentBalance, params.currentTransactions, {
    mode: 'debit',
    amount: plan.priceToman,
    title: `${isRenewal ? 'تمدید' : 'فعال‌سازی'} روبی‌چت پرمیوم (${plan.title})`,
    subtitle: plan.durationLabel,
    category: 'premium',
  });

  if (!txResult.ok) {
    return {
      ok: false,
      error: txResult.error,
      balance: params.currentBalance,
      transactions: params.currentTransactions,
      nextProfile: params.profile,
      plan,
    };
  }

  const baseStart =
    params.profile.isPremium && params.profile.premiumExpiresAt && params.profile.premiumExpiresAt > nowMs
      ? params.profile.premiumExpiresAt
      : nowMs;
  const nextExpiresAt = baseStart + plan.durationDays * 24 * 60 * 60 * 1000;
  const purchasedParts = formatPersianDateTimeParts(nowMs);
  const expiresParts = formatPersianDateTimeParts(nextExpiresAt);
  const chosenBadge = normalizePremiumBadgeIcon(
    params.badgeIcon ?? params.profile.premiumBadgeIcon
  );

  const record: SubscriptionRecord = {
    id: `sub-${nowMs}`,
    action: isRenewal ? 'renew' : 'activate',
    planId: plan.id,
    planTitle: plan.title,
    amountToman: plan.priceToman,
    dateLabel: purchasedParts.dateLabel,
    timeLabel: purchasedParts.timeLabel,
    expiresDateLabel: expiresParts.dateLabel,
    expiresTimeLabel: expiresParts.timeLabel,
    badgeIcon: chosenBadge,
  };

  const prevHistory = params.profile.subscriptionHistory ?? [];

  const nextProfile: UserProfile = {
    ...params.profile,
    isPremium: true,
    premiumPlan: plan.id,
    premiumBadgeIcon: chosenBadge,
    premiumPurchasedAt: nowMs,
    premiumExpiresAt: nextExpiresAt,
    premiumExpiresLabel: plan.durationLabel,
    subscriptionHistory: [record, ...prevHistory],
  };

  return {
    ok: true,
    balance: txResult.balance,
    transactions: txResult.transactions,
    nextProfile,
    plan,
    record,
  };
}

export function cancelPremiumSubscription(profile: UserProfile, nowMs = Date.now()): UserProfile {
  const parts = formatPersianDateTimeParts(nowMs);
  const prevHistory = profile.subscriptionHistory ?? [];
  const cancelRecord: SubscriptionRecord = {
    id: `sub-cancel-${nowMs}`,
    action: 'cancel',
    planId: profile.premiumPlan,
    planTitle: profile.premiumPlan ? getPremiumPlanById(profile.premiumPlan).title : 'اشتراک پرمیوم',
    amountToman: 0,
    dateLabel: parts.dateLabel,
    timeLabel: parts.timeLabel,
  };

  return {
    ...profile,
    isPremium: false,
    premiumPlan: undefined,
    premiumExpiresAt: undefined,
    premiumExpiresLabel: undefined,
    ghostMode: false,
    subscriptionHistory: [cancelRecord, ...prevHistory],
  };
}

const KNOWN_VOICE_TRANSCRIPTS: Record<string, string> = {
  'm-sara-4':
    'سلام آرش، فایل‌های نهایی صفحه اول و تایپوگرافی رو برات آپلود کردم، لطفاً بررسی کن و نظرت رو بگو.',
};

const KNOWN_VOICE_TRANSLATIONS: Record<string, string> = {
  'm-sara-4':
    'Hello Arash, I uploaded the final home page and typography files for you, please review them and share your feedback.',
};

export function getVoiceTranscript(
  message: Pick<Message, 'id' | 'voiceDurationSec' | 'isMe' | 'voiceTranscript'>
): string {
  if (message.voiceTranscript && message.voiceTranscript.trim()) {
    return message.voiceTranscript.trim();
  }
  if (KNOWN_VOICE_TRANSCRIPTS[message.id]) {
    return KNOWN_VOICE_TRANSCRIPTS[message.id];
  }
  const sec = message.voiceDurationSec ?? 10;
  if (message.isMe) {
    return `سلام، هماهنگی نهایی و جزئیات کار را همین الان برایت ارسال کردم (${sec} ثانیه).`;
  }
  return `ممنون از پیامت، موارد را کامل بررسی کردم و تا چند دقیقه دیگر نتیجه نهایی را می‌فرستم (${sec} ثانیه).`;
}

export function getSmartMessageTranslation(text: string): string {
  const clean = text.trim();
  if (!clean) return '';
  if (/^[a-zA-Z0-9\s.,!?@:/'"()-]+$/.test(clean)) {
    const enToFaMap: Array<[RegExp, string]> = [
      [/\bhello\b|\bhi\b/gi, 'سلام'],
      [/\bhow are you\b/gi, 'حالتون چطوره'],
      [/\bthank you\b|\bthanks\b/gi, 'ممنون'],
      [/\bplease\b/gi, 'لطفاً'],
      [/\bmeeting\b/gi, 'جلسه'],
      [/\btoday\b/gi, 'امروز'],
      [/\btomorrow\b/gi, 'فردا'],
      [/\bfile\b/gi, 'فایل'],
      [/\bproject\b/gi, 'پروژه'],
      [/\bdesign\b/gi, 'طراحی'],
    ];
    let faOut = clean;
    let enHits = 0;
    for (const [pat, fa] of enToFaMap) {
      if (pat.test(faOut)) {
        enHits += 1;
        faOut = faOut.replace(pat, fa);
      }
    }
    return enHits > 0 ? `ترجمه فارسی: ${faOut}` : `ترجمه فارسی: «${clean}»`;
  }

  if (clean.startsWith('سلام، هماهنگی نهایی و جزئیات کار را همین الان برایت ارسال کردم')) {
    return 'Hello, I just sent you the final coordination and task details.';
  }
  if (clean.startsWith('ممنون از پیامت، موارد را کامل بررسی کردم و تا چند دقیقه دیگر نتیجه نهایی را می‌فرستم')) {
    return 'Thanks for your message, I reviewed everything thoroughly and will send the final result in a few minutes.';
  }

  const phraseDictionary: Array<[RegExp, string]> = [
    [/سلام و وقت بخیر/g, 'Hello and good day'],
    [/سلام عزیز|سلام دوست من/g, 'Hello my friend'],
    [/سلام/g, 'Hello'],
    [/خوبی؟|حالت چطوره؟|چطوری؟/g, 'how are you?'],
    [/ممنون از پیامت/g, 'Thanks for your message'],
    [/خیلی ممنون|ممنونم|مرسی/g, 'Thank you very much'],
    [/ممنون/g, 'Thank you'],
    [/لطفاً|لطفا/g, 'please'],
    [/فایل‌های نهایی/g, 'the final files'],
    [/فایل/g, 'file'],
    [/طراحی/g, 'design'],
    [/پروژه/g, 'project'],
    [/بررسی کن/g, 'please review'],
    [/بررسی کردم/g, 'I reviewed'],
    [/نظرت رو بگو|نظرتون چیه/g, 'share your feedback'],
    [/جلسه/g, 'meeting'],
    [/ساعت/g, 'at'],
    [/امروز/g, 'today'],
    [/فردا/g, 'tomorrow'],
    [/همین الان/g, 'right now'],
    [/انجام شد/g, 'it is done'],
    [/ارسال کردم|فرستادم/g, 'I sent'],
    [/بفرست/g, 'please send'],
    [/هماهنگی/g, 'coordination'],
    [/جزئیات/g, 'details'],
    [/نتیجه/g, 'result'],
    [/کیف پول/g, 'wallet'],
    [/پرداخت/g, 'payment'],
    [/پیام صوتی/g, 'voice message'],
    [/عالیه|عالی/g, 'great'],
    [/باشه|حتما|حتماً/g, 'sure, okay'],
    [/خداحافظ|فعلا/g, 'goodbye'],
    [/را /g, ''],
    [/رو /g, ''],
    [/من /g, 'I '],
    [/تو /g, 'you '],
    [/و /g, 'and '],
  ];

  let translated = clean;
  let matched = 0;
  for (const [pattern, en] of phraseDictionary) {
    if (pattern.test(translated)) {
      matched += 1;
      translated = translated.replace(pattern, ` ${en} `);
    }
  }

  const normalized = translated.replace(/\s+/g, ' ').trim();
  if (matched >= 1) {
    return normalized;
  }
  return `English summary: ${clean.slice(0, 100)}${clean.length > 100 ? '...' : ''}`;
}

export function resolveVoiceTranscriptAndTranslation(
  message: Pick<
    Message,
    'id' | 'voiceDurationSec' | 'isMe' | 'voiceTranscript' | 'voiceTranslatedText'
  >
): {
  transcript: string;
  translation: string;
  translatedText: string;
  direction: 'fa-to-en' | 'en-to-fa';
} {
  const transcript = getVoiceTranscript(message);
  const translation =
    message.voiceTranslatedText?.trim() ||
    KNOWN_VOICE_TRANSLATIONS[message.id] ||
    getSmartMessageTranslation(transcript);
  const isSourceEnglish = /^[a-zA-Z0-9\s.,!?@:/'"-]+$/.test(transcript);

  return {
    transcript,
    translation,
    translatedText: translation,
    direction: isSourceEnglish ? 'en-to-fa' : 'fa-to-en',
  };
}

