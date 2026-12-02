import type {
  ChatBubbleThemeId,
  ChatThreadTemplateId,
  CommunityTemplateId,
} from '../types/rubika';

export interface ChatBubbleThemeConfig {
  id: ChatBubbleThemeId;
  label: string;
  swatchClass: string;
  myBubbleClass: string;
  otherBubbleClass: string;
  myReplyBoxClass: string;
  myMetaTextClass: string;
  myReactionIdleClass: string;
  myVoiceBtnClass: string;
  otherVoiceBtnClass: string;
  otherWaveformClass: string;
  otherSenderNameClass: string;
  sendBtnClass: string;
}

export const CHAT_BUBBLE_THEMES: ChatBubbleThemeConfig[] = [
  {
    id: 'teal',
    label: 'فیروزه‌ای کلاسیک',
    swatchClass: 'bg-teal-600',
    myBubbleClass:
      'bg-gradient-to-br from-teal-600 via-teal-600 to-cyan-600 text-white shadow-[0_8px_22px_-6px_rgba(13,148,136,0.45)] border border-white/15',
    otherBubbleClass:
      'bg-white/95 dark:bg-slate-800/95 backdrop-blur-md text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 shadow-[0_6px_18px_-8px_rgba(15,23,42,0.16)]',
    myReplyBoxClass: 'bg-black/20 text-teal-50 border-r-2 border-white/60',
    myMetaTextClass: 'text-teal-50/90',
    myReactionIdleClass: 'bg-black/20 text-teal-50',
    myVoiceBtnClass: 'bg-white text-teal-700',
    otherVoiceBtnClass: 'bg-teal-600 text-white',
    otherWaveformClass: 'bg-teal-500/80',
    otherSenderNameClass: 'text-teal-600 dark:text-teal-400',
    sendBtnClass: 'bg-gradient-to-br from-teal-500 to-cyan-600 hover:brightness-110 text-white',
  },
  {
    id: 'sky',
    label: 'آبی اقیانوسی',
    swatchClass: 'bg-sky-600',
    myBubbleClass:
      'bg-gradient-to-br from-sky-600 via-sky-600 to-blue-600 text-white shadow-[0_8px_22px_-6px_rgba(2,132,199,0.45)] border border-white/15',
    otherBubbleClass:
      'bg-sky-50/85 dark:bg-slate-800/95 backdrop-blur-md text-slate-900 dark:text-slate-100 border border-sky-200/80 dark:border-sky-800/60 shadow-[0_6px_18px_-8px_rgba(2,132,199,0.14)]',
    myReplyBoxClass: 'bg-black/20 text-sky-50 border-r-2 border-white/60',
    myMetaTextClass: 'text-sky-50/90',
    myReactionIdleClass: 'bg-black/20 text-sky-50',
    myVoiceBtnClass: 'bg-white text-sky-700',
    otherVoiceBtnClass: 'bg-sky-600 text-white',
    otherWaveformClass: 'bg-sky-500/80',
    otherSenderNameClass: 'text-sky-600 dark:text-sky-400',
    sendBtnClass: 'bg-gradient-to-br from-sky-500 to-blue-600 hover:brightness-110 text-white',
  },
  {
    id: 'indigo',
    label: 'نیلی شبانه',
    swatchClass: 'bg-indigo-600',
    myBubbleClass:
      'bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-[0_8px_22px_-6px_rgba(79,70,229,0.45)] border border-white/15',
    otherBubbleClass:
      'bg-indigo-50/75 dark:bg-slate-800/95 backdrop-blur-md text-slate-900 dark:text-slate-100 border border-indigo-200/80 dark:border-indigo-800/60 shadow-[0_6px_18px_-8px_rgba(79,70,229,0.14)]',
    myReplyBoxClass: 'bg-black/20 text-indigo-50 border-r-2 border-white/60',
    myMetaTextClass: 'text-indigo-50/90',
    myReactionIdleClass: 'bg-black/20 text-indigo-50',
    myVoiceBtnClass: 'bg-white text-indigo-700',
    otherVoiceBtnClass: 'bg-indigo-600 text-white',
    otherWaveformClass: 'bg-indigo-500/80',
    otherSenderNameClass: 'text-indigo-600 dark:text-indigo-400',
    sendBtnClass: 'bg-gradient-to-br from-indigo-500 to-violet-600 hover:brightness-110 text-white',
  },
  {
    id: 'rose',
    label: 'رز یاقوتی',
    swatchClass: 'bg-rose-600',
    myBubbleClass:
      'bg-gradient-to-br from-rose-600 via-rose-600 to-pink-600 text-white shadow-[0_8px_22px_-6px_rgba(225,29,72,0.45)] border border-white/15',
    otherBubbleClass:
      'bg-rose-50/75 dark:bg-slate-800/95 backdrop-blur-md text-slate-900 dark:text-slate-100 border border-rose-200/80 dark:border-rose-800/60 shadow-[0_6px_18px_-8px_rgba(225,29,72,0.14)]',
    myReplyBoxClass: 'bg-black/20 text-rose-50 border-r-2 border-white/60',
    myMetaTextClass: 'text-rose-50/90',
    myReactionIdleClass: 'bg-black/20 text-rose-50',
    myVoiceBtnClass: 'bg-white text-rose-700',
    otherVoiceBtnClass: 'bg-rose-600 text-white',
    otherWaveformClass: 'bg-rose-500/80',
    otherSenderNameClass: 'text-rose-600 dark:text-rose-400',
    sendBtnClass: 'bg-gradient-to-br from-rose-500 to-pink-600 hover:brightness-110 text-white',
  },
  {
    id: 'amber',
    label: 'کهربایی گرم',
    swatchClass: 'bg-amber-600',
    myBubbleClass:
      'bg-gradient-to-br from-amber-600 via-amber-600 to-orange-600 text-white shadow-[0_8px_22px_-6px_rgba(217,119,6,0.45)] border border-white/15',
    otherBubbleClass:
      'bg-amber-50/80 dark:bg-slate-800/95 backdrop-blur-md text-slate-900 dark:text-slate-100 border border-amber-200/80 dark:border-amber-800/60 shadow-[0_6px_18px_-8px_rgba(217,119,6,0.14)]',
    myReplyBoxClass: 'bg-black/20 text-amber-50 border-r-2 border-white/60',
    myMetaTextClass: 'text-amber-50/90',
    myReactionIdleClass: 'bg-black/20 text-amber-50',
    myVoiceBtnClass: 'bg-white text-amber-700',
    otherVoiceBtnClass: 'bg-amber-600 text-white',
    otherWaveformClass: 'bg-amber-500/80',
    otherSenderNameClass: 'text-amber-600 dark:text-amber-400',
    sendBtnClass: 'bg-gradient-to-br from-amber-500 to-orange-600 hover:brightness-110 text-white',
  },
  {
    id: 'emerald',
    label: 'زمردی طبیعی',
    swatchClass: 'bg-emerald-600',
    myBubbleClass:
      'bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-600 text-white shadow-[0_8px_22px_-6px_rgba(5,150,105,0.45)] border border-white/15',
    otherBubbleClass:
      'bg-emerald-50/75 dark:bg-slate-800/95 backdrop-blur-md text-slate-900 dark:text-slate-100 border border-emerald-200/80 dark:border-emerald-800/60 shadow-[0_6px_18px_-8px_rgba(5,150,105,0.14)]',
    myReplyBoxClass: 'bg-black/20 text-emerald-50 border-r-2 border-white/60',
    myMetaTextClass: 'text-emerald-50/90',
    myReactionIdleClass: 'bg-black/20 text-emerald-50',
    myVoiceBtnClass: 'bg-white text-emerald-700',
    otherVoiceBtnClass: 'bg-emerald-600 text-white',
    otherWaveformClass: 'bg-emerald-500/80',
    otherSenderNameClass: 'text-emerald-600 dark:text-emerald-400',
    sendBtnClass: 'bg-gradient-to-br from-emerald-500 to-teal-600 hover:brightness-110 text-white',
  },
];

export function getChatBubbleTheme(themeId?: ChatBubbleThemeId): ChatBubbleThemeConfig {
  return CHAT_BUBBLE_THEMES.find((t) => t.id === themeId) ?? CHAT_BUBBLE_THEMES[0];
}

export type ChatTemplateStyleCategory = 'classic' | 'modern' | 'transparent' | 'artistic';

export const CHAT_TEMPLATE_STYLE_GROUPS: { id: ChatTemplateStyleCategory; label: string }[] = [
  { id: 'classic', label: 'کلاسیک' },
  { id: 'modern', label: 'مدرن' },
  { id: 'transparent', label: 'شفاف' },
  { id: 'artistic', label: 'اصیل و شبانه' },
];

export interface ChatThreadTemplateConfig {
  id: ChatThreadTemplateId;
  styleCategory: ChatTemplateStyleCategory;
  title: string;
  subtitle: string;
  headerClass: string;
  feedSurfaceClass: string;
  composerShellClass: string;
  composerInputClass: string;
  bubbleRadiusClass: string;
  previewGradientClass: string;
  hasLiveAurora?: boolean;
}

export const CHAT_THREAD_TEMPLATES: ChatThreadTemplateConfig[] = [
  {
    id: 'classic_clean',
    styleCategory: 'classic',
    title: 'کلاسیک استاندارد',
    subtitle: 'طراحی ساده، سریع و کم‌مصرف برای مکالمات روزمره',
    headerClass:
      'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800',
    feedSurfaceClass: 'bg-slate-50 dark:bg-slate-950',
    composerShellClass:
      'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800',
    composerInputClass: 'bg-slate-100 dark:bg-slate-800 rounded-2xl',
    bubbleRadiusClass: 'rounded-2xl shadow-xs',
    previewGradientClass: 'from-slate-600 to-teal-600',
    hasLiveAurora: false,
  },
  {
    id: 'aurora_glass',
    styleCategory: 'modern',
    title: 'مدرن شفق بلوری 8K',
    subtitle: 'هاله نور پویا، هدر شیشه‌ای و حباب‌های درخشان مدرن',
    headerClass:
      'bg-white/88 dark:bg-slate-900/88 backdrop-blur-xl border-b border-teal-200/70 dark:border-cyan-500/25 shadow-sm',
    feedSurfaceClass:
      'bg-gradient-to-b from-teal-50/70 via-slate-50 to-cyan-50/60 dark:from-slate-950 dark:via-[#0b1322] dark:to-teal-950/35',
    composerShellClass:
      'bg-white/92 dark:bg-slate-900/92 backdrop-blur-xl border-t border-teal-200/60 dark:border-cyan-500/20',
    composerInputClass:
      'bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl',
    bubbleRadiusClass: 'rounded-[22px] shadow-md',
    previewGradientClass: 'from-teal-500 via-cyan-500 to-indigo-600',
    hasLiveAurora: true,
  },
  {
    id: 'transparent_crystal',
    styleCategory: 'transparent',
    title: 'شفاف کریستالی',
    subtitle: 'حباب‌های نیمه‌شفاف و پس‌زمینه بلوری با افکت شیشه‌ای زنده',
    headerClass:
      'bg-white/65 dark:bg-slate-900/60 backdrop-blur-xl border-b border-white/50 dark:border-white/10 shadow-xs',
    feedSurfaceClass:
      'bg-gradient-to-br from-cyan-50/60 via-white/75 to-indigo-50/60 dark:from-slate-950/90 dark:via-cyan-950/25 dark:to-indigo-950/35 backdrop-blur-sm',
    composerShellClass:
      'bg-white/65 dark:bg-slate-900/65 backdrop-blur-xl border-t border-white/50 dark:border-white/10',
    composerInputClass:
      'bg-white/75 dark:bg-slate-800/70 backdrop-blur-md border border-slate-200/70 dark:border-white/15 rounded-2xl',
    bubbleRadiusClass: 'rounded-3xl shadow-sm backdrop-blur-md',
    previewGradientClass: 'from-cyan-400 via-sky-400 to-indigo-400',
    hasLiveAurora: true,
  },
  {
    id: 'persian_mosaic',
    styleCategory: 'artistic',
    title: 'کاشی فیروزه ایرانی',
    subtitle: 'حس اصیل معماری شیراز با خطوط هندسی لطیف و کادر گرم',
    headerClass:
      'bg-gradient-to-l from-teal-700 via-teal-600 to-cyan-700 text-white border-b border-teal-800/50',
    feedSurfaceClass:
      'bg-amber-50/35 dark:bg-slate-950 bg-[radial-gradient(rgba(13,148,136,0.12)_1.2px,transparent_1.2px)] dark:bg-[radial-gradient(rgba(45,212,191,0.1)_1.2px,transparent_1.2px)] [background-size:20px_20px]',
    composerShellClass:
      'bg-white/95 dark:bg-slate-900 border-t border-teal-200/70 dark:border-teal-900/50',
    composerInputClass:
      'bg-amber-50/50 dark:bg-slate-800 border border-teal-200/70 dark:border-slate-700 rounded-2xl',
    bubbleRadiusClass: 'rounded-3xl shadow-sm',
    previewGradientClass: 'from-teal-600 via-emerald-600 to-amber-500',
    hasLiveAurora: false,
  },
  {
    id: 'velvet_night',
    styleCategory: 'artistic',
    title: 'مخمل کهکشانی OLED',
    subtitle: 'عمق سینمایی 8K با نورهای لطیف بنفش و نیلی',
    headerClass:
      'bg-gradient-to-l from-indigo-950 via-slate-900 to-violet-950 text-white border-b border-indigo-700/50',
    feedSurfaceClass:
      'bg-gradient-to-b from-slate-900/95 via-indigo-950/90 to-slate-950 text-slate-100',
    composerShellClass:
      'bg-slate-900/95 backdrop-blur-md border-t border-indigo-800/60 text-slate-100',
    composerInputClass:
      'bg-slate-800 border border-indigo-700/60 text-white placeholder:text-slate-400 rounded-2xl',
    bubbleRadiusClass: 'rounded-2xl shadow-md',
    previewGradientClass: 'from-slate-900 via-indigo-700 to-violet-600',
    hasLiveAurora: true,
  },
  {
    id: 'pearl_silk',
    styleCategory: 'modern',
    title: 'ابریشم مرواریدی',
    subtitle: 'فضای روشن مینیمال، حباب‌های بالشتکی و خوانایی بی‌نظیر',
    headerClass:
      'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-rose-100 dark:border-slate-800',
    feedSurfaceClass:
      'bg-gradient-to-br from-rose-50/45 via-white to-amber-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-rose-950/20',
    composerShellClass:
      'bg-white dark:bg-slate-900 border-t border-rose-100 dark:border-slate-800',
    composerInputClass:
      'bg-rose-50/60 dark:bg-slate-800 border border-rose-200/60 dark:border-slate-700 rounded-full',
    bubbleRadiusClass: 'rounded-3xl shadow-xs',
    previewGradientClass: 'from-rose-400 via-pink-500 to-amber-400',
    hasLiveAurora: false,
  },
];

export function getChatThreadTemplate(
  id?: ChatThreadTemplateId
): ChatThreadTemplateConfig {
  return (
    CHAT_THREAD_TEMPLATES.find((t) => t.id === id) ??
    CHAT_THREAD_TEMPLATES.find((t) => t.id === 'aurora_glass') ??
    CHAT_THREAD_TEMPLATES[0]
  );
}

export function getChatThreadTemplatesByCategory(
  category: ChatTemplateStyleCategory | 'all'
): ChatThreadTemplateConfig[] {
  if (category === 'all') return CHAT_THREAD_TEMPLATES;
  return CHAT_THREAD_TEMPLATES.filter((t) => t.styleCategory === category);
}

export interface CommunityTemplateConfig {
  id: CommunityTemplateId;
  title: string;
  subtitle: string;
  badgeText: string;
  headerBannerClass: string;
  postFrameClass: string;
  accentTextClass: string;
  swatchGradient: string;
}

export const COMMUNITY_TEMPLATES: CommunityTemplateConfig[] = [
  {
    id: 'classic',
    title: 'قالب استاندارد نوین',
    subtitle: 'چیدمان تمیز شیشه‌ای برای گروه‌ها و کانال‌های عمومی',
    badgeText: 'استاندارد',
    headerBannerClass:
      'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200',
    postFrameClass: 'shadow-sm',
    accentTextClass: 'text-teal-700 dark:text-teal-300',
    swatchGradient: 'from-slate-600 via-teal-600 to-cyan-600',
  },
  {
    id: 'news_portal',
    title: 'پرتال خبری رسمی 8K',
    subtitle: 'نوار خبری فوری و قاب‌بندی مطبوعاتی درخشان برای کانال‌ها',
    badgeText: 'خبری 8K',
    headerBannerClass:
      'bg-gradient-to-l from-sky-700 via-blue-700 to-indigo-700 text-white border-b border-sky-400/40 shadow-sm',
    postFrameClass: 'border-r-4 border-r-sky-500 shadow-[0_6px_22px_-8px_rgba(14,165,233,0.35)]',
    accentTextClass: 'text-sky-600 dark:text-sky-400',
    swatchGradient: 'from-sky-500 via-blue-600 to-indigo-700',
  },
  {
    id: 'royal_gold',
    title: 'تالار طلایی VIP',
    subtitle: 'نوار طلایی درخشان و حاشیه لوکس برای انجمن‌ها و کانال‌های ویژه',
    badgeText: 'طلایی VIP',
    headerBannerClass:
      'bg-gradient-to-l from-amber-600 via-yellow-600 to-orange-600 text-white border-b border-amber-300/50 shadow-sm',
    postFrameClass: 'border-r-4 border-r-amber-500 shadow-[0_6px_22px_-8px_rgba(245,158,11,0.35)]',
    accentTextClass: 'text-amber-600 dark:text-amber-400',
    swatchGradient: 'from-amber-400 via-yellow-500 to-orange-600',
  },
  {
    id: 'emerald_glass',
    title: 'باغ زمردی بلوری',
    subtitle: 'شفافیت آرام‌بخش سبز و فیروزه‌ای برای گروه‌های تخصصی',
    badgeText: 'زمردی',
    headerBannerClass:
      'bg-gradient-to-l from-emerald-700 via-teal-600 to-cyan-700 text-white border-b border-emerald-400/40 shadow-sm',
    postFrameClass: 'border-r-4 border-r-emerald-500 shadow-[0_6px_22px_-8px_rgba(16,185,129,0.32)]',
    accentTextClass: 'text-emerald-600 dark:text-emerald-400',
    swatchGradient: 'from-emerald-500 via-teal-500 to-cyan-600',
  },
  {
    id: 'neon_club',
    title: 'باشگاه نئونی پویا',
    subtitle: 'طراحی پرانرژی بنفش و سرخابی برای جوامع گیمینگ و هنری',
    badgeText: 'نئون 8K',
    headerBannerClass:
      'bg-gradient-to-l from-fuchsia-700 via-violet-700 to-indigo-700 text-white border-b border-fuchsia-400/40 shadow-sm',
    postFrameClass: 'border-r-4 border-r-fuchsia-500 shadow-[0_6px_22px_-8px_rgba(217,70,239,0.35)]',
    accentTextClass: 'text-fuchsia-600 dark:text-fuchsia-400',
    swatchGradient: 'from-fuchsia-500 via-violet-600 to-indigo-600',
  },
];

export function getCommunityTemplate(
  id?: CommunityTemplateId
): CommunityTemplateConfig {
  return COMMUNITY_TEMPLATES.find((t) => t.id === id) ?? COMMUNITY_TEMPLATES[0];
}

