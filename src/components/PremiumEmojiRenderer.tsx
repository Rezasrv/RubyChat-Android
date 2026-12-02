import React from 'react';
import { PREMIUM_EMOJI_CHARS } from '../data/emojiCatalog';

interface PremiumEmojiSvgProps {
  emoji: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

export const PremiumEmojiSvg: React.FC<PremiumEmojiSvgProps> = ({ emoji, size = 'md' }) => {
  const cls = `${SIZE_MAP[size]} inline-block align-middle shrink-0`;

  switch (emoji) {
    case '☑️':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="تیک آبی پرمیوم">
          <defs>
            <linearGradient id="premBlueTick" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <path
            d="M12 1.8l2.5 1.8 3-.4 1.3 2.8 2.8 1.3-.4 3 1.8 2.5-1.8 2.5.4 3-2.8 1.3-1.3 2.8-3-.4L12 22.2l-2.5-1.8-3 .4-1.3-2.8-2.8-1.3.4-3L1.8 12l1.8-2.5-.4-3 2.8-1.3 1.3-2.8 3 .4z"
            fill="url(#premBlueTick)"
          />
          <path
            d="M8.5 12.4l2.3 2.3 4.8-5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case '✅':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="تیک سبز پرمیوم">
          <circle cx="12" cy="12" r="10" fill="#10b981" />
          <path
            d="M8 12.3l2.7 2.7 5.3-5.6"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case '💎':
    case '💠':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="الماس پرمیوم">
          <polygon points="6,4 18,4 22,10 12,21 2,10" fill="#38bdf8" />
          <polygon points="6,4 18,4 15,10 9,10" fill="#bae6fd" />
          <polygon points="9,10 15,10 12,21" fill="#0284c7" />
        </svg>
      );
    case '👑':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="تاج پرمیوم">
          <path
            d="M3 18h18l1-9-5 4-5-7-5 7-5-4 1 9z"
            fill="#f59e0b"
            stroke="#b45309"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="5.5" r="1.4" fill="#fde047" />
          <rect x="3.5" y="18.5" width="17" height="2.2" rx="1" fill="#d97706" />
        </svg>
      );
    case '🔥':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="آتش پرمیوم">
          <path
            d="M12.5 2.2c.6 3.5-2.6 5.2-2.6 8 0 1.4 1 2.4 2.2 2.4 1.6 0 2.7-1.6 2.3-3.6 2.7 1.8 4.4 4.4 4.4 7.3A6.8 6.8 0 0 1 5.2 16c0-4.2 3-7.3 7.3-13.8z"
            fill="#f97316"
          />
          <path
            d="M12 11.2c-1.5 1.8-2.2 3.1-2.2 4.6a2.8 2.8 0 0 0 5.6 0c0-1.4-.9-2.8-3.4-4.6z"
            fill="#fde047"
          />
        </svg>
      );
    case '🌟':
    case '✨':
    case '💫':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="ستاره درخشان پرمیوم">
          <path
            d="M12 2.5l2.6 5.8 6.3.7-4.7 4.2 1.3 6.2L12 16.2 6.5 19.4l1.3-6.2L3.1 9l6.3-.7z"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case '⚡':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="رعد پرمیوم">
          <polygon points="13,2 4,14 11,14 9,22 20,10 13,10" fill="#eab308" stroke="#a16207" strokeWidth="1" />
        </svg>
      );
    case '🛡️':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="سپر امنیت پرمیوم">
          <path d="M12 2.5L4.5 5.8v5.9c0 4.9 3.2 9.4 7.5 10.8 4.3-1.4 7.5-5.9 7.5-10.8V5.8L12 2.5z" fill="#0d9488" />
          <path d="M9.2 12.2l2 2 3.8-4.1" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case '🏆':
    case '🎖️':
    case '🏅':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-label="نشان قهرمانی پرمیوم">
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="#f59e0b" />
          <path d="M12 14v4M8.5 20h7" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
          <path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" fill="none" stroke="#f59e0b" strokeWidth="1.6" />
        </svg>
      );
    default:
      return (
        <span className="inline-flex items-center justify-center rounded-md px-0.5 bg-amber-400/20 text-inherit">
          {emoji}
        </span>
      );
  }
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const PREMIUM_REGEX = new RegExp(
  `(${[...PREMIUM_EMOJI_CHARS].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|')})`,
  'g'
);
const PREMIUM_SET = new Set<string>(PREMIUM_EMOJI_CHARS);

export const RichEmojiText: React.FC<{ text: string; size?: 'sm' | 'md' }> = ({
  text,
  size = 'sm',
}) => {
  if (!text) return null;
  const parts = text.split(PREMIUM_REGEX);
  return (
    <>
      {parts.map((part, idx) =>
        PREMIUM_SET.has(part) ? (
          <span key={idx} className="inline-flex items-center mx-0.5 align-middle">
            <PremiumEmojiSvg emoji={part} size={size} />
          </span>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
};
