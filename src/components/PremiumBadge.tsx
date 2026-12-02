import React from 'react';
import type { PremiumBadgeIcon } from '../types/rubika';
import { getPremiumBadgeOption, normalizePremiumBadgeIcon } from '../utils/premiumLogic';

interface PremiumBadgeProps {
  icon?: PremiumBadgeIcon | string;
  size?: 'sm' | 'md' | 'lg';
}

const SEAL_PATH =
  'M12 1.5l2.42 1.85 3.04-.42 1.12 2.84 2.8 1.28-.44 3.04L22.75 12l-1.81 2.71.44 3.04-2.8 1.28-1.12 2.84-3.04-.42L12 22.5l-2.42-1.85-3.04.42-1.12-2.84-2.8-1.28.44-3.04L1.25 12l1.81-2.71-.44-3.04 2.8-1.28 1.12-2.84 3.04.42L12 1.5z';

export const PremiumBadge: React.FC<PremiumBadgeProps> = ({
  icon = 'blue_tick',
  size = 'sm',
}) => {
  const normalizedIcon = normalizePremiumBadgeIcon(icon);
  const option = getPremiumBadgeOption(normalizedIcon);
  const dim = size === 'lg' ? 24 : size === 'md' ? 19 : 16;
  const uid = React.useId().replace(/:/g, '');

  const renderTickSeal = (c1: string, c2: string, c3: string, rimColor: string) => (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 24 24"
      fill="none"
      className="animate-live-badge shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c1} />
          <stop offset="52%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="50%" stopColor={rimColor} stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.25" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <path d={SEAL_PATH} />
        </clipPath>
      </defs>
      <path d={SEAL_PATH} fill={`url(#bg-${uid})`} />
      <path d={SEAL_PATH} stroke={`url(#rim-${uid})`} strokeWidth="0.9" />
      <g clipPath={`url(#clip-${uid})`}>
        <rect
          x="-6"
          y="-2"
          width="8"
          height="28"
          fill="#ffffff"
          fillOpacity="0.34"
          className="animate-badge-sheen"
        />
      </g>
      <path
        d="M8.3 12.2l2.45 2.45 5.15-5.3"
        stroke="#0f172a"
        strokeOpacity="0.22"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0 0.7)"
      />
      <path
        d="M8.3 12.2l2.45 2.45 5.15-5.3"
        stroke="#ffffff"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const svg =
    normalizedIcon === 'emerald_tick'
      ? renderTickSeal('#6ee7b7', '#10b981', '#0f766e', '#a7f3d0')
      : renderTickSeal('#7dd3fc', '#0ea5e9', '#1d4ed8', '#bae6fd');

  return (
    <span
      data-testid="premium-user-badge"
      title={`نشان زنده 8K · ${option.label}`}
      aria-label={`نشان زنده ${option.label}`}
      className="inline-flex items-center justify-center shrink-0"
    >
      {svg}
    </span>
  );
};
