import type { BirthDateVisibility, Chat, DirectoryUser } from '../types/rubika';
import { toPersianDigits } from './chatLogic';

export const JALALI_MONTHS = [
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
] as const;

export const CURRENT_JALALI_DATE = {
  year: 1405,
  month: 9, // آذر
  day: 2,
};

export function normalizeAsciiDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export interface ParsedJalaliBirthDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export function parseBirthDateString(raw?: string): ParsedJalaliBirthDate | null {
  if (!raw || !raw.trim()) return null;
  const normalized = normalizeAsciiDigits(raw.trim());

  // 1) Check Jalali Month Name pattern: e.g. "آذر 01, 1362" or "14 مرداد 1378"
  for (let mIdx = 0; mIdx < JALALI_MONTHS.length; mIdx++) {
    const mName = JALALI_MONTHS[mIdx];
    if (normalized.includes(mName)) {
      const nums = normalized.match(/\d{1,4}/g) ?? [];
      const yearNum = nums.find((n) => n.length === 4);
      const dayNum = nums.find((n) => n.length <= 2);
      const year = yearNum ? Number(yearNum) : 0;
      const day = dayNum ? Number(dayNum) : 1;
      if (year >= 1300 && year <= CURRENT_JALALI_DATE.year) {
        return {
          year,
          month: mIdx + 1,
          day: Math.min(31, Math.max(1, day)),
        };
      }
    }
  }

  // 2) Check slash/dash YYYY/MM/DD or YYYY-MM-DD (Jalali or Gregorian)
  const ymd = normalized.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymd) {
    const rawYear = Number(ymd[1]);
    const rawMonth = Number(ymd[2]);
    const rawDay = Number(ymd[3]);
    if (rawYear >= 1300 && rawYear <= CURRENT_JALALI_DATE.year) {
      return {
        year: rawYear,
        month: Math.min(12, Math.max(1, rawMonth)),
        day: Math.min(31, Math.max(1, rawDay)),
      };
    }
    if (rawYear >= 1920 && rawYear <= 2026) {
      // Approximate conversion to Jalali for display consistency
      const jYear = rawMonth < 3 || (rawMonth === 3 && rawDay < 21) ? rawYear - 622 : rawYear - 621;
      const jMonth = ((rawMonth + 9 - 1) % 12) + 1;
      return {
        year: jYear,
        month: jMonth,
        day: Math.min(31, Math.max(1, rawDay)),
      };
    }
  }

  // 3) Check any standalone 4-digit Jalali year (e.g. "متولد 1378")
  const standaloneYear = normalized.match(/\b(13\d{2}|140[0-5])\b/);
  if (standaloneYear) {
    return {
      year: Number(standaloneYear[1]),
      month: 1,
      day: 1,
    };
  }

  return null;
}

export function calculateAgeYears(
  parsed: ParsedJalaliBirthDate | null,
  ref = CURRENT_JALALI_DATE
): number | null {
  if (!parsed) return null;
  let age = ref.year - parsed.year;
  if (parsed.month > ref.month || (parsed.month === ref.month && parsed.day > ref.day)) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function formatJalaliBirthDateWithAge(
  year: number,
  month: number,
  day: number,
  ref = CURRENT_JALALI_DATE
): string {
  const safeMonth = Math.min(12, Math.max(1, Math.floor(month)));
  const safeDay = Math.min(31, Math.max(1, Math.floor(day)));
  const safeYear = Math.min(ref.year, Math.max(1300, Math.floor(year)));
  const monthName = JALALI_MONTHS[safeMonth - 1];
  const dayStr = toPersianDigits(String(safeDay).padStart(2, '0'));
  const yearStr = toPersianDigits(String(safeYear));
  const age = calculateAgeYears({ year: safeYear, month: safeMonth, day: safeDay }, ref) ?? 0;
  return `${monthName} ${dayStr}، ${yearStr} (${toPersianDigits(age)} ساله)`;
}

export function formatBirthDateDisplay(
  raw?: string,
  ref = CURRENT_JALALI_DATE
): { label: string; age: number | null } | null {
  if (!raw || !raw.trim()) return null;
  const parsed = parseBirthDateString(raw);
  if (!parsed) {
    return { label: raw.trim(), age: null };
  }
  const age = calculateAgeYears(parsed, ref);
  // If raw already includes "(... ساله)" preserve normalized Persian digits; otherwise format nicely
  if (/\(\s*[۰-۹0-9]+\s*ساله\s*\)/.test(raw)) {
    const updated = raw.replace(/\(\s*[۰-۹0-9]+\s*ساله\s*\)/, `(${toPersianDigits(age ?? 0)} ساله)`);
    return { label: updated.trim(), age };
  }
  return {
    label: formatJalaliBirthDateWithAge(parsed.year, parsed.month, parsed.day, ref),
    age,
  };
}

export function resolveBirthDateVisibility(
  showBirthDate?: boolean,
  visibility?: BirthDateVisibility
): BirthDateVisibility {
  if (visibility === 'everyone' || visibility === 'contacts' || visibility === 'nobody') {
    return visibility;
  }
  return showBirthDate === false ? 'nobody' : 'everyone';
}

export function getBirthDateVisibilityLabel(visibility: BirthDateVisibility): string {
  if (visibility === 'everyone') return 'برای همه';
  if (visibility === 'contacts') return 'فقط مخاطبین';
  return 'هیچ‌کس';
}

export function hasSavedContactPhone(rawPhone?: string): boolean {
  if (!rawPhone || !rawPhone.trim()) return false;
  const digits = normalizeAsciiDigits(rawPhone).replace(/[\s\-()]/g, '');
  return /^09\d{9}$/.test(digits) || /^\+?989\d{9}$/.test(digits);
}

export function isViewerContactForUser(
  targetHandleOrName: string | undefined,
  chats: Chat[],
  directoryUsers: DirectoryUser[]
): boolean {
  const norm = (targetHandleOrName ?? '').trim().toLowerCase().replace(/^@/, '');
  if (!norm) return false;
  const inDirectChatsWithPhone = chats.some(
    (c) =>
      c.kind === 'direct' &&
      !c.isDeletedByUser &&
      hasSavedContactPhone(c.peerPhone) &&
      ((c.peerUsername ?? '').trim().toLowerCase().replace(/^@/, '') === norm ||
        c.title.trim().toLowerCase() === norm)
  );
  if (inDirectChatsWithPhone) return true;
  return directoryUsers.some(
    (u) =>
      !u.isDeletedByUser &&
      hasSavedContactPhone(u.phone) &&
      (u.username.trim().toLowerCase().replace(/^@/, '') === norm ||
        u.name.trim().toLowerCase() === norm)
  );
}

export function canDisplayBirthDate(
  birthDateLabel?: string,
  showBirthDate?: boolean,
  visibility?: BirthDateVisibility,
  options?: { isSelf?: boolean; isContact?: boolean }
): boolean {
  if (!birthDateLabel || !birthDateLabel.trim()) return false;
  const effective = resolveBirthDateVisibility(showBirthDate, visibility);
  if (effective === 'nobody') return false;
  if (effective === 'contacts') {
    if (options?.isSelf) return true;
    return Boolean(options?.isContact);
  }
  return true;
}
