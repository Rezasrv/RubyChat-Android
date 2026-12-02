import React from 'react';

interface DayNightSwitchProps {
  isDark: boolean;
  onToggle: () => void;
  size?: 'sm' | 'md';
  className?: string;
  testId?: string;
}

export const DayNightSwitch: React.FC<DayNightSwitchProps> = ({
  isDark,
  onToggle,
  size = 'md',
  className = '',
  testId = 'day-night-toggle-btn',
}) => {
  const isSmall = size === 'sm';
  // Force LTR inside capsule so Day=Sun Left/Clouds Right and Night=Stars Left/Moon Right match reference video exactly
  const trackSize = isSmall ? 'w-[60px] h-[30px] p-[3px]' : 'w-[74px] h-[36px] p-[3.5px]';
  const knobSize = isSmall ? 'w-[24px] h-[24px]' : 'w-[29px] h-[29px]';
  const knobShift = isSmall
    ? isDark
      ? 'translate-x-[30px]'
      : 'translate-x-0'
    : isDark
      ? 'translate-x-[38px]'
      : 'translate-x-0';

  return (
    <button
      type="button"
      dir="ltr"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'حالت شب فعال است — تغییر به حالت روز' : 'حالت روز فعال است — تغییر به حالت شب'}
      title={isDark ? 'تغییر به حالت روز' : 'تغییر به حالت شب'}
      data-testid={testId}
      onClick={onToggle}
      className={`relative inline-flex items-center rounded-full shrink-0 overflow-hidden transition-all duration-500 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 select-none ${trackSize} ${
        isDark
          ? 'bg-gradient-to-b from-[#173063] via-[#1C3B78] to-[#132852] shadow-[0_4px_14px_rgba(15,23,42,0.55),inset_0_2px_5px_rgba(0,0,0,0.45)] border border-sky-300/20'
          : 'bg-gradient-to-b from-[#6CC6F9] via-[#7FD3FA] to-[#5BB7F4] shadow-[0_4px_14px_rgba(91,184,245,0.42),inset_0_2px_4px_rgba(255,255,255,0.45)] border border-sky-200/70'
      } ${className}`}
    >
      {/* Daytime Clouds (Right Side) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-all duration-500 ease-out ${
          isDark ? 'opacity-0 translate-y-2 scale-90' : 'opacity-100 translate-y-0 scale-100'
        }`}
      >
        {/* Small upper cloud */}
        <svg
          viewBox="0 0 28 16"
          className={`absolute ${isSmall ? 'right-[7px] top-[5px] w-4' : 'right-[10px] top-[6px] w-5'} text-white/85 drop-shadow-[0_1px_2px_rgba(59,130,246,0.2)]`}
          fill="currentColor"
        >
          <path d="M7 14h15a4 4 0 0 0 .4-7.98A5.5 5.5 0 0 0 11.7 4.4 4.5 4.5 0 0 0 7 14Z" />
        </svg>
        {/* Larger foreground fluffy cloud */}
        <svg
          viewBox="0 0 36 20"
          className={`absolute ${isSmall ? 'right-[4px] bottom-[2px] w-6' : 'right-[5px] bottom-[2px] w-7'} text-white drop-shadow-[0_2px_3px_rgba(59,130,246,0.25)]`}
          fill="currentColor"
        >
          <path d="M8 18h20.5a5 5 0 0 0 .6-9.96A7 7 0 0 0 15.6 5.2 5.8 5.8 0 0 0 8 18Z" />
        </svg>
      </span>

      {/* Nighttime Twinkling Stars (Left Side) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-all duration-500 ease-out ${
          isDark ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-75'
        }`}
      >
        <span
          className={`absolute rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.95)] ${
            isSmall ? 'left-[9px] top-[7px] w-[3px] h-[3px]' : 'left-[11px] top-[8px] w-[3.5px] h-[3.5px]'
          }`}
        />
        <span
          className={`absolute rounded-full bg-sky-100 shadow-[0_0_4px_rgba(224,242,254,0.9)] ${
            isSmall ? 'left-[18px] top-[12px] w-[2px] h-[2px]' : 'left-[22px] top-[14px] w-[2.5px] h-[2.5px]'
          }`}
        />
        <span
          className={`absolute rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.9)] ${
            isSmall ? 'left-[12px] bottom-[7px] w-[2.5px] h-[2.5px]' : 'left-[14px] bottom-[8px] w-[3px] h-[3px]'
          }`}
        />
        <span
          className={`absolute rounded-full bg-sky-200/95 shadow-[0_0_4px_rgba(186,230,253,0.9)] ${
            isSmall ? 'left-[24px] bottom-[9px] w-[2.5px] h-[2.5px]' : 'left-[29px] bottom-[10px] w-[3px] h-[3px]'
          }`}
        />
        <span
          className={`absolute rounded-full bg-white/90 ${
            isSmall ? 'left-[22px] top-[6px] w-[2px] h-[2px]' : 'left-[26px] top-[7px] w-[2px] h-[2px]'
          }`}
        />
      </span>

      {/* Sliding Sun / Moon Orb Knob */}
      <span
        aria-hidden="true"
        className={`relative z-10 rounded-full transition-all duration-500 ease-out flex items-center justify-center ${knobSize} ${knobShift} ${
          isDark
            ? 'bg-gradient-to-br from-[#FFFFFF] via-[#E8F1FF] to-[#C8DDFB] shadow-[0_0_12px_rgba(219,234,254,0.85),inset_-2px_-2px_4px_rgba(148,179,224,0.5)]'
            : 'bg-gradient-to-br from-[#FFF078] via-[#FFD83B] to-[#FFB81C] shadow-[0_0_12px_rgba(253,224,71,0.95),inset_-2px_-2px_4px_rgba(245,158,11,0.45)]'
        }`}
      >
        {/* Moon Craters (Visible in Night mode) */}
        <span
          className={`absolute inset-0 transition-opacity duration-300 ${
            isDark ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span
            className={`absolute rounded-full bg-[#B7CDE9]/85 ${
              isSmall ? 'w-[5px] h-[5px] top-[5px] left-[5px]' : 'w-[6.5px] h-[6.5px] top-[6px] left-[6px]'
            }`}
          />
          <span
            className={`absolute rounded-full bg-[#AEC5E5]/75 ${
              isSmall ? 'w-[3.5px] h-[3.5px] bottom-[5px] left-[9px]' : 'w-[4.5px] h-[4.5px] bottom-[6px] left-[11px]'
            }`}
          />
          <span
            className={`absolute rounded-full bg-[#C0D5EE]/80 ${
              isSmall ? 'w-[4px] h-[4px] top-[11px] right-[4px]' : 'w-[5px] h-[5px] top-[13px] right-[5px]'
            }`}
          />
        </span>
      </span>
    </button>
  );
};
