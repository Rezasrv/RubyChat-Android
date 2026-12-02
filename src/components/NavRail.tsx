import React from 'react';
import {
  Bell,
  Compass,
  LayoutGrid,
  MessageCircle,
  Phone,
  Settings,
} from 'lucide-react';
import type { AppTab } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import { DayNightSwitch } from './DayNightSwitch';

interface NavRailProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  totalUnreadChats: number;
  missedCallsCount: number;
  unreadBroadcastsCount?: number;
  onOpenNotifications?: () => void;
  hideMobileBottomBar?: boolean;
  isDark?: boolean;
  onToggleDark?: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'chats', label: 'پیام‌ها', icon: MessageCircle },
  { id: 'rubino', label: 'روبینو', icon: Compass },
  { id: 'services', label: 'ویترین', icon: LayoutGrid },
  { id: 'calls', label: 'تماس‌ها', icon: Phone },
  { id: 'settings', label: 'تنظیمات', icon: Settings },
];

const BubbleFloatEmitter: React.FC = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 w-11 h-7 overflow-visible"
  >
    <span
      className="animate-bubble-float-rise absolute left-2 top-3 w-2 h-2 rounded-full border border-sky-300/90 bg-sky-400/20 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
      style={{ '--bx': '-5px', '--bdur': '1.85s', '--bdelay': '0s' } as React.CSSProperties}
    />
    <span
      className="animate-bubble-float-rise absolute right-2 top-3.5 w-2.5 h-2.5 rounded-full border border-cyan-300/85 bg-cyan-400/15 shadow-[0_0_10px_rgba(34,211,238,0.75)]"
      style={{ '--bx': '6px', '--bdur': '2.15s', '--bdelay': '0.45s' } as React.CSSProperties}
    />
    <span
      className="animate-bubble-float-rise absolute left-1/2 -translate-x-1/2 top-2.5 w-1.5 h-1.5 rounded-full border border-sky-200 bg-sky-300/40 shadow-[0_0_6px_rgba(125,211,252,0.9)]"
      style={{ '--bx': '2px', '--bdur': '1.6s', '--bdelay': '0.9s' } as React.CSSProperties}
    />
    <span
      className="animate-bubble-float-sparkle absolute left-1.5 top-2 w-1 h-1 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,1)]"
      style={{ '--sx': '-6px', '--sdur': '1.7s', '--sdelay': '0.2s' } as React.CSSProperties}
    />
    <span
      className="animate-bubble-float-sparkle absolute right-1.5 top-2 w-1 h-1 rounded-full bg-cyan-200 shadow-[0_0_8px_rgba(103,232,249,1)]"
      style={{ '--sx': '6px', '--sdur': '1.9s', '--sdelay': '0.7s' } as React.CSSProperties}
    />
  </span>
);

export const NavRail: React.FC<NavRailProps> = ({
  activeTab,
  onSelectTab,
  totalUnreadChats,
  missedCallsCount,
  unreadBroadcastsCount = 0,
  onOpenNotifications,
  hideMobileBottomBar = false,
  isDark = false,
  onToggleDark,
}) => {
  return (
    <>
      {/* Desktop Navigation Rail (Right side in RTL) — Bubble Float Glass Capsule */}
      <nav
        aria-label="منوی اصلی برنامه"
        data-testid="desktop-nav-rail"
        className="hidden lg:flex flex-col items-center justify-between w-[84px] shrink-0 py-3.5 px-2 bg-[#101522] border-l border-white/10 text-slate-300 shadow-[0_12px_36px_rgba(2,6,23,0.45)]"
      >
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-400 to-cyan-500 flex items-center justify-center text-slate-950 font-black text-lg shadow-[0_0_18px_rgba(56,189,248,0.45)]">
              ر
            </div>
            <span className="text-[11px] font-bold text-slate-100 whitespace-nowrap">
              روبی‌چت
            </span>
          </div>

          <div className="flex flex-col items-center gap-1.5 w-full rounded-2xl bg-[#161c2c]/90 border border-white/10 p-1.5 backdrop-blur-xl">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badgeCount =
                item.id === 'chats'
                  ? totalUnreadChats
                  : item.id === 'calls'
                    ? missedCallsCount
                    : 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`desktop-nav-tab-${item.id}`}
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`relative w-full py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-sky-400/12 text-sky-400 -translate-y-0.5 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.3)]'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                  }`}
                >
                  {isActive && <BubbleFloatEmitter />}
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                      isActive
                        ? 'text-sky-400 drop-shadow-[0_0_10px_rgba(56,189,248,0.85)] scale-105'
                        : ''
                    }`}
                  />
                  <span className="text-[10.5px] font-semibold whitespace-nowrap">{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.95)]"
                    />
                  )}
                  {badgeCount > 0 && (
                    <span className="absolute top-1.5 left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-sky-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-[0_0_8px_rgba(56,189,248,0.6)]">
                      {toPersianDigits(badgeCount)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5 w-full">
          {onToggleDark && (
            <div className="flex flex-col items-center gap-1 py-1">
              <DayNightSwitch
                isDark={isDark}
                onToggle={onToggleDark}
                size="sm"
                testId="desktop-day-night-toggle"
              />
            </div>
          )}
          {onOpenNotifications && (
            <button
              type="button"
              data-testid="global-notifications-bell-btn"
              onClick={onOpenNotifications}
              aria-label="اعلان‌ها و به‌روزرسانی برنامه"
              className="relative w-12 h-12 rounded-2xl flex items-center justify-center bg-white/5 border border-white/10 text-slate-200 hover:bg-sky-400/15 hover:text-sky-300 hover:border-sky-400/35 transition-all cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadBroadcastsCount > 0 && (
                <span
                  data-testid="global-notifications-badge"
                  className="absolute -top-1 -left-1 min-w-[19px] h-[19px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-md"
                >
                  {toPersianDigits(unreadBroadcastsCount)}
                </span>
              )}
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Elevated Bubble Float Capsule Dock */}
      {!hideMobileBottomBar && (
        <nav
          aria-label="نوار پیمایش پایین"
          data-testid="mobile-bubble-dock"
          className="lg:hidden fixed bottom-3 inset-x-3 z-40 h-[66px] rounded-[24px] bg-[#141824]/95 border border-white/10 backdrop-blur-2xl shadow-[0_14px_38px_rgba(2,6,23,0.65)] grid grid-cols-5 items-center px-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badgeCount =
              item.id === 'chats'
                ? totalUnreadChats
                : item.id === 'calls'
                  ? missedCallsCount
                  : 0;

            return (
              <button
                key={item.id}
                type="button"
                data-testid={`mobile-nav-tab-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={`relative min-h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'text-sky-400 font-bold -translate-y-0.5'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isActive && <BubbleFloatEmitter />}
                <Icon
                  className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                    isActive
                      ? 'text-sky-400 drop-shadow-[0_0_10px_rgba(56,189,248,0.9)] scale-110'
                      : ''
                  }`}
                />
                <span className="text-[10.5px] font-semibold whitespace-nowrap">{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,1)]"
                  />
                )}
                {badgeCount > 0 && (
                  <span className="absolute top-1 left-2 min-w-[16px] h-[16px] px-1 rounded-full bg-sky-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-[0_0_8px_rgba(56,189,248,0.65)]">
                    {toPersianDigits(badgeCount)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
};
