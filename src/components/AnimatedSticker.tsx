import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { StickerAnimation, StickerCategory, StickerEffectId, StickerItem } from '../types/rubika';
import { getStickerEffectContainerClass } from '../utils/stickerAnimatorLogic';

export const STICKER_CATEGORIES: { id: StickerCategory; label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'rubicat', label: 'روبی‌کت' },
  { id: 'party', label: 'جشن و انرژی' },
  { id: 'mood', label: 'حال خوب' },
  { id: 'premium', label: 'پرمیوم 8K' },
];

export const ANIMATED_STICKERS: StickerItem[] = [
  {
    id: 'stk-salam',
    pack: 'روبی‌کت',
    category: 'rubicat',
    title: 'سلام رفیق!',
    animation: 'wiggle',
    bgGradient: 'from-teal-50 to-emerald-100 dark:from-teal-950/60 dark:to-emerald-900/40',
  },
  {
    id: 'stk-heart',
    pack: 'روبی‌کت',
    category: 'rubicat',
    title: 'عشق و محبت',
    animation: 'pulse',
    bgGradient: 'from-rose-50 to-pink-100 dark:from-rose-950/60 dark:to-pink-900/40',
  },
  {
    id: 'stk-rocket',
    pack: 'فضایی',
    category: 'party',
    title: 'پرواز به موفقیت',
    animation: 'float',
    bgGradient: 'from-sky-50 to-indigo-100 dark:from-sky-950/60 dark:to-indigo-900/40',
  },
  {
    id: 'stk-thumbs',
    pack: 'روبی‌کت',
    category: 'rubicat',
    title: 'عالیه دمت گرم',
    animation: 'bounce',
    bgGradient: 'from-amber-50 to-yellow-100 dark:from-amber-950/60 dark:to-yellow-900/40',
  },
  {
    id: 'stk-tea',
    pack: 'حال خوب',
    category: 'mood',
    title: 'چای تازه‌دم',
    animation: 'float',
    bgGradient: 'from-orange-50 to-amber-100 dark:from-orange-950/60 dark:to-amber-900/40',
  },
  {
    id: 'stk-star',
    pack: 'جشن',
    category: 'party',
    title: 'ستاره درخشان',
    animation: 'spin',
    bgGradient: 'from-violet-50 to-fuchsia-100 dark:from-violet-950/60 dark:to-fuchsia-900/40',
  },
  {
    id: 'stk-laugh',
    pack: 'روبی‌کت',
    category: 'rubicat',
    title: 'خنده از ته دل',
    animation: 'bounce',
    bgGradient: 'from-lime-50 to-emerald-100 dark:from-lime-950/60 dark:to-emerald-900/40',
  },
  {
    id: 'stk-party',
    pack: 'جشن',
    category: 'party',
    title: 'مبارک باشه!',
    animation: 'wiggle',
    bgGradient: 'from-cyan-50 to-sky-100 dark:from-cyan-950/60 dark:to-sky-900/40',
  },
  {
    id: 'stk-cool-shades',
    pack: 'حال خوب',
    category: 'mood',
    title: 'باحال و خونسرد',
    animation: 'wiggle',
    bgGradient: 'from-indigo-50 to-cyan-100 dark:from-indigo-950/60 dark:to-cyan-900/40',
  },
  {
    id: 'stk-rose-flower',
    pack: 'حال خوب',
    category: 'mood',
    title: 'گل رز تقدیم تو',
    animation: 'float',
    bgGradient: 'from-rose-50 to-amber-50 dark:from-rose-950/60 dark:to-amber-900/40',
  },
  {
    id: 'stk-gift-box',
    pack: 'جشن',
    category: 'party',
    title: 'کادوی سورپرایز',
    animation: 'bounce',
    bgGradient: 'from-fuchsia-50 to-rose-100 dark:from-fuchsia-950/60 dark:to-rose-900/40',
  },
  {
    id: 'stk-cold-drink',
    pack: 'حال خوب',
    category: 'mood',
    title: 'حالت چطوره رفیق؟',
    animation: 'pulse',
    bgGradient: 'from-teal-50 to-sky-100 dark:from-teal-950/60 dark:to-sky-900/40',
  },
  {
    id: 'stk-prem-crown',
    pack: 'پرمیوم طلایی',
    category: 'premium',
    title: 'تاج پادشاهی',
    animation: 'float',
    bgGradient: 'from-amber-100 via-yellow-50 to-amber-200 dark:from-amber-950/70 dark:to-yellow-900/50',
    isPremium: true,
  },
  {
    id: 'stk-prem-diamond',
    pack: 'پرمیوم الماس',
    category: 'premium',
    title: 'الماس نایاب',
    animation: 'pulse',
    bgGradient: 'from-sky-100 via-indigo-50 to-violet-100 dark:from-sky-950/70 dark:to-indigo-900/50',
    isPremium: true,
  },
  {
    id: 'stk-prem-phoenix',
    pack: 'پرمیوم آتشین',
    category: 'premium',
    title: 'انرژی فوق‌العاده',
    animation: 'wiggle',
    bgGradient: 'from-rose-100 via-orange-50 to-amber-100 dark:from-rose-950/70 dark:to-orange-900/50',
    isPremium: true,
  },
  {
    id: 'stk-prem-galaxy',
    pack: 'پرمیوم کهکشانی',
    category: 'premium',
    title: 'کهکشان روبی',
    animation: 'spin',
    bgGradient: 'from-violet-100 via-fuchsia-50 to-indigo-100 dark:from-violet-950/70 dark:to-fuchsia-900/50',
    isPremium: true,
  },
  {
    id: 'stk-prem-trophy',
    pack: 'پرمیوم 8K+',
    category: 'premium',
    title: 'جام قهرمانی 8K',
    animation: 'bounce',
    bgGradient: 'from-amber-100 via-orange-50 to-yellow-100 dark:from-amber-950/70 dark:to-orange-900/50',
    isPremium: true,
  },
  {
    id: 'stk-prem-crystal-heart',
    pack: 'پرمیوم 8K+',
    category: 'premium',
    title: 'قلب کریستالی 8K',
    animation: 'pulse',
    bgGradient: 'from-pink-100 via-fuchsia-50 to-rose-100 dark:from-pink-950/70 dark:to-fuchsia-900/50',
    isPremium: true,
  },
];

function getAnimationClass(animation: StickerAnimation): string {
  switch (animation) {
    case 'bounce':
      return 'animate-sticker-bounce';
    case 'wiggle':
      return 'animate-sticker-wiggle';
    case 'pulse':
      return 'animate-sticker-pulse';
    case 'spin':
      return 'animate-sticker-spin';
    case 'float':
    default:
      return 'animate-sticker-float';
  }
}

interface AnimatedStickerProps {
  stickerId?: string;
  title?: string;
  animation?: StickerAnimation;
  effect?: StickerEffectId;
  size?: 'sm' | 'lg';
  isPremium?: boolean;
}

export const AnimatedSticker: React.FC<AnimatedStickerProps> = ({
  stickerId = 'stk-salam',
  title,
  animation,
  effect = 'none',
  size = 'lg',
  isPremium = true,
}) => {
  const item = ANIMATED_STICKERS.find((s) => s.id === stickerId) ?? ANIMATED_STICKERS[0];
  const canAnimate = Boolean(isPremium);
  const resolvedEffect: StickerEffectId = canAnimate
    ? effect !== 'none'
      ? effect
      : item.isPremium
      ? 'diamond'
      : 'none'
    : 'none';
  const animClass = canAnimate ? getAnimationClass(animation ?? item.animation) : '';
  const effectClass = canAnimate ? getStickerEffectContainerClass(resolvedEffect) : '';
  const svgDim = size === 'sm' ? 'w-12 h-12' : 'w-24 h-24';

  const renderSvg = () => {
    switch (item.id) {
      case 'stk-heart':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <defs>
              <linearGradient id="stkHeartGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#e11d48" />
              </linearGradient>
            </defs>
            <circle cx="48" cy="48" r="40" fill="#ffe4e6" opacity="0.55" />
            <path
              d="M48 77C48 77 18 58 18 35.5C18 24.7 26.5 17 36.2 17C42.1 17 45.8 20.1 48 23.7C50.2 20.1 53.9 17 59.8 17C69.5 17 78 24.7 78 35.5C78 58 48 77 48 77Z"
              fill="url(#stkHeartGrad)"
            />
            <path
              d="M30 33C30 27.5 34.2 24 39 24"
              stroke="#fff"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              opacity="0.7"
            />
            <circle cx="72" cy="20" r="3.5" fill="#f43f5e" />
            <circle cx="22" cy="22" r="2.5" fill="#fb7185" />
          </svg>
        );
      case 'stk-rocket':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="40" fill="#e0f2fe" opacity="0.65" />
            <path d="M40 66L34 80L48 74L62 80L56 66Z" fill="#f97316" />
            <path d="M44 66L48 77L52 66Z" fill="#fde047" />
            <path
              d="M48 14C59 24 64 42 60 63H36C32 42 37 24 48 14Z"
              fill="#0284c7"
            />
            <path d="M36 48L24 62L36 63Z" fill="#38bdf8" />
            <path d="M60 48L72 62L60 63Z" fill="#38bdf8" />
            <circle cx="48" cy="39" r="8" fill="#f8fafc" stroke="#bae6fd" strokeWidth="3" />
            <circle cx="25" cy="25" r="2.5" fill="#6366f1" />
            <circle cx="74" cy="30" r="3" fill="#0ea5e9" />
          </svg>
        );
      case 'stk-thumbs':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="40" fill="#fef3c7" opacity="0.8" />
            <rect x="20" y="44" width="14" height="30" rx="5" fill="#0d9488" />
            <path
              d="M36 44L44 21C45.5 17 51 17.5 52 22L50 37H69C73.5 37 76.5 41 75.5 45.5L70.5 67.5C69.7 71.2 66.4 74 62.6 74H36V44Z"
              fill="#f59e0b"
            />
            <path d="M66 20L71 15M75 28L82 26M22 26L16 22" stroke="#d97706" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        );
      case 'stk-tea':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="50" r="38" fill="#ffedd5" opacity="0.75" />
            <path d="M36 28C33 23 39 19 36 14" stroke="#f97316" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M48 26C45 21 51 17 48 12" stroke="#ea580c" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M60 28C57 23 63 19 60 14" stroke="#f97316" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M26 38H66V57C66 67 57 74 46 74C35 74 26 67 26 57V38Z" fill="#fff" stroke="#ea580c" strokeWidth="3.5" />
            <path d="M66 43H72C76 43 78 46 78 50C78 54 76 57 72 57H66" fill="none" stroke="#ea580c" strokeWidth="3.5" />
            <ellipse cx="46" cy="41" rx="16" ry="4" fill="#b45309" />
            <ellipse cx="46" cy="78" rx="26" ry="4.5" fill="#fdba74" />
          </svg>
        );
      case 'stk-star':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#f3e8ff" opacity="0.7" />
            <path
              d="M48 13L57.5 34.5L81 37.2L63.5 53L68.4 76L48 64.5L27.6 76L32.5 53L15 37.2L38.5 34.5Z"
              fill="#eab308"
              stroke="#ca8a04"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="41" cy="46" r="3" fill="#1e293b" />
            <circle cx="55" cy="46" r="3" fill="#1e293b" />
            <path d="M43 54C46 57 50 57 53 54" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'stk-laugh':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="36" fill="#facc15" stroke="#eab308" strokeWidth="3" />
            <path d="M31 39L39 43L31 47" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M65 39L57 43L65 47" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M31 55H65C65 66 57 73 48 73C39 73 31 66 31 55Z" fill="#991b1b" />
            <path d="M34 55H62V60H34Z" fill="#fff" />
            <circle cx="22" cy="54" r="5" fill="#38bdf8" />
            <circle cx="74" cy="54" r="5" fill="#38bdf8" />
          </svg>
        );
      case 'stk-party':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="40" fill="#cffafe" opacity="0.65" />
            <path d="M22 76L40 30L68 58Z" fill="#0d9488" />
            <path d="M30 56L48 38L54 44L36 62Z" fill="#f59e0b" />
            <circle cx="56" cy="24" r="4" fill="#ec4899" />
            <circle cx="74" cy="36" r="4" fill="#6366f1" />
            <rect x="64" y="18" width="7" height="7" rx="1.5" transform="rotate(25 64 18)" fill="#facc15" />
            <path d="M46 18C48 24 54 24 56 18" stroke="#14b8a6" strokeWidth="3" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'stk-prem-crown':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <defs>
              <linearGradient id="premCrownGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
            </defs>
            <circle cx="48" cy="48" r="40" fill="#fef3c7" opacity="0.7" />
            <path
              d="M18 66L24 30L39 46L48 22L57 46L72 30L78 66H18Z"
              fill="url(#premCrownGrad)"
              stroke="#b45309"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x="20" y="68" width="56" height="8" rx="4" fill="#b45309" />
            <circle cx="48" cy="18" r="4" fill="#ef4444" />
            <circle cx="24" cy="26" r="3.5" fill="#0ea5e9" />
            <circle cx="72" cy="26" r="3.5" fill="#0ea5e9" />
            <circle cx="48" cy="54" r="4" fill="#fff" opacity="0.85" />
          </svg>
        );
      case 'stk-prem-diamond':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <defs>
              <linearGradient id="premDiamondGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>
            <circle cx="48" cy="48" r="40" fill="#e0f2fe" opacity="0.7" />
            <path d="M28 24H68L80 42L48 78L16 42L28 24Z" fill="url(#premDiamondGrad)" stroke="#0284c7" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M16 42H80M36 24L32 42L48 78L64 42L60 24" stroke="#e0f2fe" strokeWidth="2.2" fill="none" />
            <circle cx="74" cy="22" r="3" fill="#38bdf8" />
            <circle cx="20" cy="26" r="2.5" fill="#818cf8" />
          </svg>
        );
      case 'stk-prem-phoenix':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="40" fill="#ffedd5" opacity="0.75" />
            <path
              d="M48 14C58 28 70 36 70 54C70 67 60 78 48 78C36 78 26 67 26 54C26 42 34 34 38 26C41 32 44 33 48 14Z"
              fill="#f97316"
            />
            <path
              d="M48 34C54 43 60 48 60 58C60 66 55 72 48 72C41 72 36 66 36 58C36 50 42 44 48 34Z"
              fill="#fde047"
            />
            <circle cx="74" cy="24" r="3" fill="#ef4444" />
            <circle cx="22" cy="30" r="2.5" fill="#f59e0b" />
          </svg>
        );
      case 'stk-prem-galaxy':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#ede9fe" opacity="0.75" />
            <ellipse cx="48" cy="48" rx="34" ry="13" transform="rotate(-24 48 48)" fill="none" stroke="#8b5cf6" strokeWidth="4" />
            <circle cx="48" cy="48" r="18" fill="#6366f1" />
            <circle cx="43" cy="43" r="5" fill="#c4b5fd" opacity="0.7" />
            <circle cx="76" cy="26" r="3.5" fill="#ec4899" />
            <circle cx="20" cy="68" r="3" fill="#06b6d4" />
          </svg>
        );
      case 'stk-cool-shades':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="36" fill="#facc15" stroke="#eab308" strokeWidth="3" />
            <rect x="20" y="34" width="24" height="15" rx="5" fill="#0f172a" />
            <rect x="52" y="34" width="24" height="15" rx="5" fill="#0f172a" />
            <rect x="44" y="39" width="8" height="4" fill="#0f172a" />
            <path d="M24 38L34 38" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M56 38L66 38" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M36 60C43 66 55 66 62 58" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'stk-rose-flower':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#ffe4e6" opacity="0.75" />
            <path d="M48 46V82" stroke="#15803d" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M48 64C35 61 30 52 38 49C44 49 48 56 48 64Z" fill="#22c55e" />
            <path d="M48 68C61 65 66 56 58 53C52 53 48 60 48 68Z" fill="#16a34a" />
            <circle cx="48" cy="34" r="16" fill="#e11d48" />
            <path d="M36 28C41 20 55 20 60 28C60 39 54 46 48 46C42 46 36 39 36 28Z" fill="#fb7185" />
            <path d="M42 29C45 25 51 25 54 29C53 35 50 38 48 38C46 38 43 35 42 29Z" fill="#be123c" />
          </svg>
        );
      case 'stk-gift-box':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#fae8ff" opacity="0.75" />
            <rect x="24" y="40" width="48" height="38" rx="6" fill="#ec4899" />
            <rect x="20" y="30" width="56" height="13" rx="5" fill="#db2777" />
            <rect x="44" y="30" width="8" height="48" fill="#fde047" />
            <path d="M48 30C38 17 28 24 36 30H48Z" fill="#facc15" />
            <path d="M48 30C58 17 68 24 60 30H48Z" fill="#facc15" />
          </svg>
        );
      case 'stk-cold-drink':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#ccfbf1" opacity="0.7" />
            <path d="M56 14L50 36" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
            <path d="M32 34H64L59 76H37L32 34Z" fill="#0ea5e9" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
            <path d="M33 43H63" stroke="#bae6fd" strokeWidth="3" />
            <circle cx="42" cy="54" r="4" fill="#e0f2fe" />
            <circle cx="53" cy="62" r="3.5" fill="#e0f2fe" />
          </svg>
        );
      case 'stk-prem-trophy':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#fef3c7" opacity="0.8" />
            <path d="M30 22H66V40C66 51 58 59 48 59C38 59 30 51 30 40V22Z" fill="#f59e0b" />
            <path d="M30 27H20C20 39 24 44 30 44" fill="none" stroke="#d97706" strokeWidth="4" />
            <path d="M66 27H76C76 39 72 44 66 44" fill="none" stroke="#d97706" strokeWidth="4" />
            <rect x="44" y="58" width="8" height="12" fill="#d97706" />
            <rect x="33" y="70" width="30" height="8" rx="4" fill="#b45309" />
            <path d="M48 30L51 36L57 37L52.5 41L53.5 47L48 44L42.5 47L43.5 41L39 37L45 36Z" fill="#fef08a" />
          </svg>
        );
      case 'stk-prem-crystal-heart':
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#fce7f3" opacity="0.8" />
            <path
              d="M48 77C48 77 18 57 18 35C18 24 27 17 36 17C42 17 46 20 48 24C50 20 54 17 60 17C69 17 78 24 78 35C78 57 48 77 48 77Z"
              fill="#db2777"
            />
            <polygon points="48,25 34,39 48,74 62,39" fill="#f9a8d4" opacity="0.65" />
            <circle cx="72" cy="20" r="3.5" fill="#ec4899" />
          </svg>
        );
      case 'stk-salam':
      default:
        return (
          <svg viewBox="0 0 96 96" className={`${svgDim} ${animClass}`} aria-hidden="true">
            <circle cx="48" cy="48" r="38" fill="#ccfbf1" opacity="0.85" />
            <path d="M24 38L30 20L42 32Z" fill="#0f766e" />
            <path d="M72 38L66 20L54 32Z" fill="#0f766e" />
            <circle cx="48" cy="52" r="26" fill="#14b8a6" />
            <circle cx="39" cy="48" r="3.5" fill="#fff" />
            <circle cx="57" cy="48" r="3.5" fill="#fff" />
            <circle cx="39.5" cy="48" r="1.6" fill="#0f172a" />
            <circle cx="57.5" cy="48" r="1.6" fill="#0f172a" />
            <path d="M41 58C44 63 52 63 55 58" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
            <circle cx="32" cy="56" r="3.5" fill="#fda4af" opacity="0.85" />
            <circle cx="64" cy="56" r="3.5" fill="#fda4af" opacity="0.85" />
          </svg>
        );
    }
  };

  const fireParticles = [
    { x: '16%', delay: 0, duration: 1.5, size: 7, color: 'bg-orange-400' },
    { x: '38%', delay: 0.35, duration: 1.8, size: 6, color: 'bg-amber-300' },
    { x: '62%', delay: 0.6, duration: 1.6, size: 7, color: 'bg-rose-500' },
    { x: '84%', delay: 0.2, duration: 1.4, size: 5, color: 'bg-yellow-300' },
  ];

  const diamondShards = [
    { top: '12%', left: '16%', delay: 0, color: 'text-sky-300', size: 13 },
    { top: '18%', left: '78%', delay: 0.55, color: 'text-cyan-200', size: 11 },
    { top: '72%', left: '20%', delay: 0.9, color: 'text-indigo-300', size: 10 },
    { top: '68%', left: '80%', delay: 0.3, color: 'text-amber-200', size: 12 },
  ];

  if (!canAnimate) {
    return (
      <div
        data-sticker-effect="none"
        data-motion-live="false"
        className={`relative flex flex-col items-center justify-center gap-1 select-none ${
          size === 'sm' ? 'overflow-hidden rounded-xl p-1' : 'overflow-hidden rounded-2xl p-2'
        }`}
      >
        <div className="relative z-10">{renderSvg()}</div>
        {size === 'lg' && (
          <span className="relative z-10 text-xs font-bold text-slate-800 dark:text-slate-100">
            {title ?? item.title}
          </span>
        )}
      </div>
    );
  }

  return (
    <motion.div
      data-sticker-effect={resolvedEffect}
      data-motion-live="true"
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      className={`relative flex flex-col items-center justify-center gap-1 select-none ${
        size === 'sm' ? 'overflow-hidden rounded-xl p-1' : 'overflow-hidden rounded-2xl p-2'
      } ${effectClass}`}
    >
      <AnimatePresence>
        {resolvedEffect === 'fire' && (
          <motion.div
            key="fx-fire"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <motion.div
              animate={{
                opacity: [0.35, 0.72, 0.42, 0.65, 0.35],
                scale: [0.96, 1.05, 0.98, 1.04, 0.96],
              }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 bg-[radial-gradient(circle_at_50%_75%,rgba(249,115,22,0.36),rgba(244,63,94,0.14),transparent_72%)]"
            />
            {fireParticles.map((p, idx) => (
              <motion.span
                key={idx}
                style={{ left: p.x, width: p.size, height: p.size }}
                className={`absolute bottom-1 rounded-full ${p.color} shadow-sm`}
                animate={{
                  y: [0, -34, -54],
                  x: [0, idx % 2 === 0 ? 5 : -5, 0],
                  scale: [0.6, 1.15, 0.2],
                  opacity: [0, 0.95, 0],
                }}
                transition={{
                  duration: p.duration,
                  repeat: Infinity,
                  delay: p.delay,
                  ease: 'easeOut',
                }}
              />
            ))}
          </motion.div>
        )}

        {(resolvedEffect === 'diamond' || resolvedEffect === 'sparkle') && (
          <motion.div
            key="fx-diamond"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <motion.div
              animate={{ x: ['-120%', '160%'] }}
              transition={{ duration: 2.3, repeat: Infinity, repeatDelay: 1.1, ease: 'easeInOut' }}
              className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent"
            />
            {diamondShards.map((d, idx) => (
              <motion.svg
                key={idx}
                viewBox="0 0 16 16"
                width={d.size}
                height={d.size}
                style={{ top: d.top, left: d.left }}
                className={`absolute ${d.color}`}
                fill="currentColor"
                animate={{
                  scale: [0.4, 1.25, 0.5],
                  rotate: [0, 90, 180],
                  opacity: [0.25, 1, 0.3],
                }}
                transition={{
                  duration: 1.7,
                  repeat: Infinity,
                  delay: d.delay,
                  ease: 'easeInOut',
                }}
              >
                <path d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2Z" />
              </motion.svg>
            ))}
          </motion.div>
        )}

        {resolvedEffect === 'aurora' && (
          <motion.div
            key="fx-aurora"
            aria-hidden="true"
            animate={{
              opacity: [0.35, 0.7, 0.35],
              rotate: [0, 12, -8, 0],
            }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-teal-400/30 via-indigo-400/25 to-fuchsia-400/30 blur-xs"
          />
        )}

        {resolvedEffect === 'neon' && (
          <motion.div
            key="fx-neon"
            aria-hidden="true"
            animate={{ opacity: [0.55, 1, 0.55], scale: [0.98, 1.02, 0.98] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-1 rounded-2xl ring-2 ring-cyan-400/75"
          />
        )}
      </AnimatePresence>

      <motion.div
        className="relative z-10"
        animate={
          resolvedEffect === 'fire'
            ? { rotate: [-1.5, 1.5, -1.5] }
            : resolvedEffect === 'diamond'
              ? { y: [0, -2, 0] }
              : undefined
        }
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {renderSvg()}
      </motion.div>

      {size === 'lg' && (
        <span className="relative z-10 text-xs font-bold text-slate-800 dark:text-slate-100">
          {title ?? item.title}
        </span>
      )}
    </motion.div>
  );
};

interface MessageBubbleLiveEffectProps {
  effect?: StickerEffectId;
}

export const MessageBubbleLiveEffect: React.FC<MessageBubbleLiveEffectProps> = ({ effect }) => {
  if (!effect || effect === 'none') return null;

  if (effect === 'fire') {
    return (
      <div
        aria-hidden="true"
        data-testid="bubble-live-effect-fire"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        <motion.div
          animate={{ opacity: [0.22, 0.45, 0.25] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 bg-[radial-gradient(circle_at_20%_85%,rgba(249,115,22,0.34),transparent_55%),radial-gradient(circle_at_85%_85%,rgba(244,63,94,0.28),transparent_55%)]"
        />
        {[
          { left: '14%', delay: 0, color: 'bg-orange-400' },
          { left: '46%', delay: 0.45, color: 'bg-amber-300' },
          { left: '78%', delay: 0.25, color: 'bg-rose-400' },
        ].map((ember, idx) => (
          <motion.span
            key={idx}
            style={{ left: ember.left }}
            className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${ember.color}`}
            animate={{
              y: [0, -24, -40],
              opacity: [0, 0.9, 0],
              scale: [0.6, 1.2, 0.3],
            }}
            transition={{
              duration: 1.7,
              repeat: Infinity,
              delay: ember.delay,
              ease: 'easeOut',
            }}
          />
        ))}
      </div>
    );
  }

  if (effect === 'diamond' || effect === 'sparkle') {
    return (
      <div
        aria-hidden="true"
        data-testid={`bubble-live-effect-${effect}`}
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        <motion.div
          animate={{ x: ['-110%', '160%'] }}
          transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }}
          className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />
        {[
          { top: '16%', left: '10%', delay: 0 },
          { top: '20%', left: '86%', delay: 0.6 },
          { top: '74%', left: '84%', delay: 0.25 },
        ].map((spark, idx) => (
          <motion.svg
            key={idx}
            viewBox="0 0 16 16"
            width={10}
            height={10}
            style={{ top: spark.top, left: spark.left }}
            className="absolute text-sky-200"
            fill="currentColor"
            animate={{
              scale: [0.5, 1.25, 0.5],
              rotate: [0, 90, 180],
              opacity: [0.3, 0.95, 0.3],
            }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              delay: spark.delay,
              ease: 'easeInOut',
            }}
          >
            <path d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2Z" />
          </motion.svg>
        ))}
      </div>
    );
  }

  if (effect === 'aurora') {
    return (
      <motion.div
        aria-hidden="true"
        data-testid="bubble-live-effect-aurora"
        animate={{ opacity: [0.22, 0.44, 0.22] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-tr from-teal-400/20 via-sky-400/15 to-fuchsia-400/20"
      />
    );
  }

  if (effect === 'neon') {
    return (
      <motion.div
        aria-hidden="true"
        data-testid="bubble-live-effect-neon"
        animate={{ opacity: [0.5, 0.95, 0.5] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-2 ring-cyan-400/60"
      />
    );
  }

  return null;
};
