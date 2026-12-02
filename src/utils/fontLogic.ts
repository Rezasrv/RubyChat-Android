import type { UiFontId } from '../types/rubika';

export interface UiFontOption {
  id: UiFontId;
  label: string;
  subtitle: string;
  sample: string;
  fontFamily: string;
}

export const DEFAULT_UI_FONT: UiFontId = 'vazirmatn';

export const UI_FONT_OPTIONS: UiFontOption[] = [
  {
    id: 'vazirmatn',
    label: 'وزیرمتن',
    subtitle: 'فونت استاندارد، مدرن و بسیار خوانا برای تمام بخش‌ها',
    sample: 'سلام! خوش آمدید به روبی‌چت نسخه حرفه‌ای',
    fontFamily: "'Vazirmatn', system-ui, -apple-system, sans-serif",
  },
  {
    id: 'lalezar',
    label: 'لاله‌زار',
    subtitle: 'تیترهای پرانرژی، ضخیم و چشم‌گیر در رابط کاربری',
    sample: 'سلام! خوش آمدید به روبی‌چت نسخه حرفه‌ای',
    fontFamily: "'Lalezar', 'Vazirmatn', system-ui, sans-serif",
  },
  {
    id: 'gulzar',
    label: 'گلزار',
    subtitle: 'نستعلیق تحریری اصیل و خوش‌تراش برای متون فارسی',
    sample: 'سلام! خوش آمدید به روبی‌چت نسخه حرفه‌ای',
    fontFamily: "'Gulzar', 'Vazirmatn', serif",
  },
];

export function getUiFontOption(fontId?: UiFontId): UiFontOption {
  return UI_FONT_OPTIONS.find((f) => f.id === fontId) ?? UI_FONT_OPTIONS[0];
}

export function getUiFontCss(fontId?: UiFontId): string {
  return getUiFontOption(fontId).fontFamily;
}
