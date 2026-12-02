import type { StickerAnimation, StickerEffectId, StickerItem } from '../types/rubika';

export interface StickerEffectOption {
  id: StickerEffectId;
  label: string;
  description: string;
  badgeText: string;
  ringClass: string;
  glowClass: string;
}

export const STICKER_EFFECT_OPTIONS: StickerEffectOption[] = [
  {
    id: 'none',
    label: 'عادی',
    description: 'نمایش استاندارد بدون هاله اضافی',
    badgeText: 'ساده',
    ringClass: '',
    glowClass: '',
  },
  {
    id: 'fire',
    label: 'آتش زنده',
    description: 'افکت شعله گرم و جرقه متحرک روی حباب',
    badgeText: '🔥 آتش',
    ringClass:
      'ring-2 ring-orange-400/80 bg-gradient-to-br from-orange-500/20 via-rose-500/15 to-amber-400/20',
    glowClass: 'animate-sticker-fx-fire',
  },
  {
    id: 'diamond',
    label: 'درخشش الماس',
    description: 'تلالؤ کریستالی الماس و درخشش منشوری 8K',
    badgeText: '💎 الماس',
    ringClass:
      'ring-2 ring-sky-400/80 bg-gradient-to-br from-sky-400/20 via-indigo-400/15 to-cyan-300/20',
    glowClass: 'animate-sticker-fx-diamond',
  },
  {
    id: 'aurora',
    label: 'هاله شفق',
    description: 'درخشش ملایم فیروزه‌ای و بنفش پیوسته',
    badgeText: '🌌 شفق',
    ringClass:
      'ring-2 ring-teal-400/75 bg-gradient-to-br from-teal-400/20 via-emerald-400/10 to-violet-500/20',
    glowClass: 'animate-sticker-fx-aurora',
  },
  {
    id: 'sparkle',
    label: 'ستاره‌باران',
    description: 'درخشش طلایی ستاره‌ها اطراف استیکر',
    badgeText: '✨ ستاره',
    ringClass:
      'ring-2 ring-amber-400/80 bg-gradient-to-br from-amber-400/20 via-yellow-300/15 to-orange-400/15',
    glowClass: 'animate-sticker-fx-sparkle',
  },
  {
    id: 'neon',
    label: 'نئون زنده',
    description: 'حاشیه نئونی پرانرژی با ضربان نوری',
    badgeText: '⚡ نئون',
    ringClass:
      'ring-2 ring-fuchsia-400/85 bg-gradient-to-br from-fuchsia-500/20 via-violet-500/15 to-cyan-400/20',
    glowClass: 'animate-sticker-fx-neon',
  },
];

export const STICKER_MOTION_OPTIONS: { id: StickerAnimation; label: string }[] = [
  { id: 'float', label: 'شناور نرم' },
  { id: 'bounce', label: 'پرش شاد' },
  { id: 'wiggle', label: 'تکان باحال' },
  { id: 'pulse', label: 'ضربان قلب' },
  { id: 'spin', label: 'چرخش ۳۶۰' },
];

export function getStickerEffectOption(effect?: StickerEffectId): StickerEffectOption {
  return STICKER_EFFECT_OPTIONS.find((e) => e.id === effect) ?? STICKER_EFFECT_OPTIONS[0];
}

export function getStickerEffectContainerClass(effect?: StickerEffectId): string {
  const opt = getStickerEffectOption(effect);
  if (opt.id === 'none') return '';
  return `rounded-2xl p-2 ${opt.ringClass} ${opt.glowClass}`.trim();
}

export function buildAnimatedStickerMessagePayload(
  sticker: StickerItem,
  animationOverride?: StickerAnimation,
  effectOverride?: StickerEffectId
) {
  const chosenAnim = animationOverride ?? sticker.animation;
  const chosenEffect = effectOverride ?? sticker.effect ?? 'none';
  return {
    kind: 'sticker' as const,
    text: `استیکر: ${sticker.title}`,
    stickerId: sticker.id,
    stickerTitle: sticker.title,
    stickerAnimation: chosenAnim,
    stickerEffect: chosenEffect,
  };
}
