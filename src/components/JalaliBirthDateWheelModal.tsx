import React, { useMemo, useState } from 'react';
import { Calendar, Check, Trash2, X } from 'lucide-react';
import { toPersianDigits } from '../utils/chatLogic';

interface JalaliBirthDateWheelModalProps {
  open: boolean;
  initialLabel?: string;
  onClose: () => void;
  onSave: (formattedLabel: string) => void;
  onRemove?: () => void;
}

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

const JALALI_YEARS = Array.from({ length: 85 }, (_, i) => 1320 + i);
const JALALI_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

function toAsciiNum(raw: string): number {
  const pZero = '۰'.charCodeAt(0);
  const aZero = '٠'.charCodeAt(0);
  const ascii = raw
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - pZero))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - aZero))
    .replace(/[^\d]/g, '');
  const n = parseInt(ascii, 10);
  return Number.isNaN(n) ? 0 : n;
}

function parseInitialJalali(label?: string): { day: number; month: string; year: number } {
  if (!label) return { day: 15, month: 'مهر', year: 1380 };
  const slash = /^([0-9۰-۹]{4})\/([0-9۰-۹]{1,2})\/([0-9۰-۹]{1,2})$/.exec(label.trim());
  if (slash) {
    const y = toAsciiNum(slash[1]) || 1380;
    const mIdx = Math.max(1, Math.min(12, toAsciiNum(slash[2]) || 7)) - 1;
    const d = Math.max(1, Math.min(31, toAsciiNum(slash[3]) || 15));
    return { day: d, month: JALALI_MONTHS[mIdx], year: y };
  }
  const foundMonth = JALALI_MONTHS.find((m) => label.includes(m)) ?? 'مهر';
  const nums = label.match(/[0-9۰-۹]+/g) ?? [];
  const parsedNums = nums.map(toAsciiNum);
  const year = parsedNums.find((n) => n >= 1300 && n <= 1410) ?? 1380;
  const day = parsedNums.find((n) => n >= 1 && n <= 31) ?? 15;
  return { day, month: foundMonth, year };
}

export const JalaliBirthDateWheelModal: React.FC<JalaliBirthDateWheelModalProps> = ({
  open,
  initialLabel,
  onClose,
  onSave,
  onRemove,
}) => {
  const parsed = useMemo(() => parseInitialJalali(initialLabel), [initialLabel]);
  const [day, setDay] = useState(parsed.day);
  const [month, setMonth] = useState(parsed.month);
  const [year, setYear] = useState(parsed.year);

  if (!open) return null;

  const formattedLabel = `${toPersianDigits(day)} ${month} ${toPersianDigits(year)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="انتخاب تاریخ تولد شمسی"
      data-testid="jalali-birthdate-wheel-modal"
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#17212b] text-white border border-white/10 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 bg-[#1c2733] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-black">تاریخ تولد</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 rounded-2xl bg-[#0e1621] border border-sky-400/25 text-center">
            <p className="text-[11px] text-slate-400 mb-0.5">تاریخ انتخاب‌شده:</p>
            <p className="text-base font-black text-sky-300">{formattedLabel}</p>
          </div>

          {/* 3-Column Rubika-Style Jalali Wheel */}
          <div className="grid grid-cols-3 gap-2">
            {/* Day Column */}
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-slate-400 text-center">روز</p>
              <div className="h-44 overflow-y-auto rounded-2xl bg-[#0e1621] border border-white/10 p-1 space-y-1">
                {JALALI_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDay(d)}
                    className={`w-full py-1.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                      day === d
                        ? 'bg-sky-500 text-slate-950 font-black'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {toPersianDigits(d)}
                  </button>
                ))}
              </div>
            </div>

            {/* Month Column */}
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-slate-400 text-center">ماه</p>
              <div className="h-44 overflow-y-auto rounded-2xl bg-[#0e1621] border border-white/10 p-1 space-y-1">
                {JALALI_MONTHS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonth(m)}
                    className={`w-full py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      month === m
                        ? 'bg-sky-500 text-slate-950 font-black'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Year Column */}
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-slate-400 text-center">سال</p>
              <div className="h-44 overflow-y-auto rounded-2xl bg-[#0e1621] border border-white/10 p-1 space-y-1">
                {JALALI_YEARS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYear(y)}
                    className={`w-full py-1.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                      year === y
                        ? 'bg-sky-500 text-slate-950 font-black'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {toPersianDigits(y)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            {onRemove && initialLabel && (
              <button
                type="button"
                data-testid="jalali-remove-birthdate-btn"
                onClick={() => {
                  onRemove();
                  onClose();
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف کردن تاریخ تولد</span>
              </button>
            )}
            <button
              type="button"
              data-testid="jalali-save-birthdate-btn"
              onClick={() => {
                onSave(formattedLabel);
                onClose();
              }}
              className="flex-1 min-h-[42px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>ذخیره تاریخ تولد</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
