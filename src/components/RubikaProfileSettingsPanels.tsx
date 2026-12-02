import React from 'react';
import { Check, CheckCheck, ShieldAlert } from 'lucide-react';
import type { UserProfile } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';

interface RubikaAppearancePreviewProps {
  profile: UserProfile;
  onChangePatch: (patch: Partial<UserProfile>) => void;
}

const SWIPE_OPTIONS: Array<{
  id: NonNullable<UserProfile['chatSwipeAction']>;
  label: string;
}> = [
  { id: 'archive', label: 'بایگانی کردن' },
  { id: 'pin', label: 'سنجاق کردن' },
  { id: 'mute', label: 'بی‌صدا کردن' },
  { id: 'reply', label: 'پاسخ سریع' },
  { id: 'delete', label: 'حذف گفتگو' },
];

export const RubikaAppearancePreviewPanel: React.FC<RubikaAppearancePreviewProps> = ({
  profile,
  onChangePatch,
}) => {
  const radius = profile.bubbleCornerRadius ?? 18;
  const chatListMode = profile.chatListMode ?? 'two_line';
  const swipeAction = profile.chatSwipeAction ?? 'archive';

  const outgoingColor =
    profile.accentTheme === 'sky'
      ? 'bg-sky-600 text-white'
      : profile.accentTheme === 'indigo'
        ? 'bg-indigo-600 text-white'
        : profile.accentTheme === 'violet'
          ? 'bg-violet-600 text-white'
          : profile.accentTheme === 'rose'
            ? 'bg-rose-600 text-white'
            : profile.accentTheme === 'amber'
              ? 'bg-amber-600 text-white'
              : 'bg-teal-600 text-white';

  return (
    <section
      data-testid="rubika-appearance-preview-panel"
      className="rounded-2xl bg-[#17212b] text-white border border-white/10 p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-sky-300">پیش‌نمایش زنده حباب‌های گفتگو</h4>
        <span className="text-[11px] text-slate-400 tabular-nums">
          گردی گوشه: {toPersianDigits(radius)}px
        </span>
      </div>

      {/* Live Chat Bubble Preview Canvas */}
      <div className="rounded-2xl bg-[#0e1621] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex justify-end">
          <div
            style={{ borderRadius: `${radius}px` }}
            className="max-w-[80%] px-3.5 py-2 bg-[#1c2733] text-slate-100 text-xs leading-relaxed border border-white/10"
          >
            <p>سلام! حالت چطوره؟ قالب جدید خیلی زیبا شده ✨</p>
            <span className="block text-[10px] text-slate-400 text-left mt-1">۱۴:۲۰</span>
          </div>
        </div>
        <div className="flex justify-start">
          <div
            style={{ borderRadius: `${radius}px` }}
            className={`max-w-[80%] px-3.5 py-2 text-xs leading-relaxed ${outgoingColor}`}
          >
            <p>ممنونم! الان گوشه‌ها و رنگ‌بندی دقیقاً مطابق سلیقه خودت تنظیم شده.</p>
            <div className="flex items-center justify-end gap-1 text-[10px] opacity-85 mt-1">
              <span>۱۴:۲۱</span>
              <CheckCheck className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Corner Radius Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-200">میزان گردی گوشه پیام‌ها</span>
          <span className="text-sky-300 font-bold tabular-nums">{toPersianDigits(radius)}</span>
        </div>
        <input
          type="range"
          min={8}
          max={26}
          value={radius}
          data-testid="bubble-corner-radius-slider"
          onChange={(e) => onChangePatch({ bubbleCornerRadius: Number(e.target.value) })}
          className="w-full accent-sky-400 cursor-pointer"
        />
      </div>

      {/* 2-Line vs 3-Line Chat List Mode */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-200">نمای فهرست گفتگوها</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="chat-list-mode-two-line"
            onClick={() => onChangePatch({ chatListMode: 'two_line' })}
            className={`p-3 rounded-xl border text-right space-y-1 cursor-pointer transition-colors ${
              chatListMode === 'two_line'
                ? 'border-sky-400 bg-sky-500/15'
                : 'border-white/10 bg-[#0e1621]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold">دو خطی</span>
              {chatListMode === 'two_line' && <Check className="w-3.5 h-3.5 text-sky-400" />}
            </div>
            <p className="text-[10px] text-slate-400">فشرده و کلاسیک</p>
          </button>
          <button
            type="button"
            data-testid="chat-list-mode-three-line"
            onClick={() => onChangePatch({ chatListMode: 'three_line' })}
            className={`p-3 rounded-xl border text-right space-y-1 cursor-pointer transition-colors ${
              chatListMode === 'three_line'
                ? 'border-sky-400 bg-sky-500/15'
                : 'border-white/10 bg-[#0e1621]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold">سه خطی</span>
              {chatListMode === 'three_line' && <Check className="w-3.5 h-3.5 text-sky-400" />}
            </div>
            <p className="text-[10px] text-slate-400">نمایش جزئیات بیشتر پیام</p>
          </button>
        </div>
      </div>

      {/* Chat List Swipe Gesture Picker */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-200">عملکرد کشیدن گفتگو در فهرست</p>
        <div className="flex flex-wrap gap-1.5">
          {SWIPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangePatch({ chatSwipeAction: opt.id })}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                swipeAction === opt.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-[#0e1621] text-slate-300 border border-white/10 hover:bg-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

interface AccountAutoDestructProps {
  months: 3 | 6 | 12 | 24;
  onChangeMonths: (m: 3 | 6 | 12 | 24) => void;
}

export const AccountAutoDestructPanel: React.FC<AccountAutoDestructProps> = ({
  months,
  onChangeMonths,
}) => {
  const options: Array<{ m: 3 | 6 | 12 | 24; label: string }> = [
    { m: 3, label: '۳ ماه' },
    { m: 6, label: '۶ ماه' },
    { m: 12, label: '۱ سال' },
    { m: 24, label: '۲ سال' },
  ];

  return (
    <div
      data-testid="account-autodestruct-panel"
      className="rounded-2xl bg-[#17212b] text-white border border-white/10 p-4 space-y-2.5"
    >
      <div className="flex items-center gap-2 text-xs font-black text-amber-300">
        <ShieldAlert className="w-4 h-4" />
        <span>نابودی خودکار حساب کاربری در صورت عدم فعالیت</span>
      </div>
      <p className="text-[11px] text-slate-300 leading-relaxed">
        در صورتی که برای مدت انتخاب‌شده وارد روبی‌چت نشوید، حساب کاربری شما به صورت خودکار حذف می‌شود.
      </p>
      <div className="grid grid-cols-4 gap-2">
        {options.map((o) => (
          <button
            key={o.m}
            type="button"
            data-testid={`autodestruct-${o.m}m`}
            onClick={() => onChangeMonths(o.m)}
            className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              months === o.m
                ? 'bg-sky-500 text-slate-950 font-black'
                : 'bg-[#0e1621] text-slate-300 border border-white/10 hover:bg-white/10'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
};
