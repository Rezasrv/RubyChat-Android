import type {
  CategoryNotificationPref,
  CategoryNotificationPreferences,
  ChatCategoryNotificationKey,
  NotificationSoundId,
  UserProfile,
  VibrationPatternId,
} from '../types/rubika';

export interface NotificationSoundOption {
  id: NotificationSoundId;
  label: string;
  description: string;
  frequencies: number[];
  stepMs: number;
}

export interface VibrationPatternOption {
  id: VibrationPatternId;
  label: string;
  description: string;
  patternMs: number[];
}

export const NOTIFICATION_SOUND_OPTIONS: NotificationSoundOption[] = [
  {
    id: 'default',
    label: 'زنگ پیش‌فرض روبی‌چت',
    description: 'نغمه دوگانه واضح و متعادل',
    frequencies: [587.33, 880],
    stepMs: 110,
  },
  {
    id: 'chime',
    label: 'طنین کریستالی 8K',
    description: 'سه نت شفاف و مدرن',
    frequencies: [659.25, 783.99, 1046.5],
    stepMs: 95,
  },
  {
    id: 'soft_pop',
    label: 'پاپ ملایم',
    description: 'تک‌ضربه کوتاه و آرام',
    frequencies: [523.25],
    stepMs: 90,
  },
  {
    id: 'aurora_bell',
    label: 'زنگ شفق',
    description: 'طنین گرم با فرکانس ملایم',
    frequencies: [440, 554.37, 659.25],
    stepMs: 130,
  },
  {
    id: 'silent',
    label: 'بی‌صدا (Silent)',
    description: 'بدون پخش صدای اعلان',
    frequencies: [],
    stepMs: 0,
  },
];

export const VIBRATION_PATTERN_OPTIONS: VibrationPatternOption[] = [
  {
    id: 'off',
    label: 'خاموش',
    description: 'بدون لرزش هنگام دریافت پیام',
    patternMs: [],
  },
  {
    id: 'short',
    label: 'لرزش کوتاه',
    description: 'یک پالس کوتاه ۸۰ میلی‌ثانیه‌ای',
    patternMs: [80],
  },
  {
    id: 'double',
    label: 'لرزش دوتایی',
    description: 'دو ضربه سریع با وقفه کوتاه',
    patternMs: [90, 60, 90],
  },
  {
    id: 'long',
    label: 'لرزش بلند',
    description: 'پالس پیوسته ۲۵۰ میلی‌ثانیه‌ای',
    patternMs: [250],
  },
  {
    id: 'pulse',
    label: 'پالس ریتمیک',
    description: 'سه ضربه متوالی برای پیام‌های مهم',
    patternMs: [60, 45, 60, 45, 130],
  },
];

export const CHAT_NOTIFICATION_CATEGORIES: Array<{
  id: ChatCategoryNotificationKey;
  label: string;
  subtitle: string;
}> = [
  {
    id: 'direct',
    label: 'گفتگوهای خصوصی',
    subtitle: 'تنظیم صدای زنگ و الگوی لرزش چت‌های دونفره',
  },
  {
    id: 'group',
    label: 'گروه‌ها',
    subtitle: 'تنظیم صدای اعلان و لرزش پیام‌های گروهی',
  },
  {
    id: 'channel',
    label: 'کانال‌ها',
    subtitle: 'تنظیم صدای اعلان و لرزش انتشار پست در کانال‌ها',
  },
];

export const DEFAULT_CATEGORY_NOTIFICATION_PREFS: CategoryNotificationPreferences = {
  direct: { sound: 'default', vibration: 'double' },
  group: { sound: 'soft_pop', vibration: 'short' },
  channel: { sound: 'aurora_bell', vibration: 'off' },
};

export function resolveCategoryNotificationPrefs(
  profile?: Pick<UserProfile, 'categoryNotificationPrefs'>
): CategoryNotificationPreferences {
  const custom = profile?.categoryNotificationPrefs;
  return {
    direct: {
      sound: custom?.direct?.sound ?? DEFAULT_CATEGORY_NOTIFICATION_PREFS.direct.sound,
      vibration: custom?.direct?.vibration ?? DEFAULT_CATEGORY_NOTIFICATION_PREFS.direct.vibration,
    },
    group: {
      sound: custom?.group?.sound ?? DEFAULT_CATEGORY_NOTIFICATION_PREFS.group.sound,
      vibration: custom?.group?.vibration ?? DEFAULT_CATEGORY_NOTIFICATION_PREFS.group.vibration,
    },
    channel: {
      sound: custom?.channel?.sound ?? DEFAULT_CATEGORY_NOTIFICATION_PREFS.channel.sound,
      vibration: custom?.channel?.vibration ?? DEFAULT_CATEGORY_NOTIFICATION_PREFS.channel.vibration,
    },
  };
}

export function updateCategoryNotificationPref(
  current: CategoryNotificationPreferences | undefined,
  category: ChatCategoryNotificationKey,
  patch: Partial<CategoryNotificationPref>
): CategoryNotificationPreferences {
  const resolved = resolveCategoryNotificationPrefs({ categoryNotificationPrefs: current });
  return {
    ...resolved,
    [category]: {
      ...resolved[category],
      ...patch,
    },
  };
}

export function getVibrationPatternOption(id: VibrationPatternId): VibrationPatternOption {
  return VIBRATION_PATTERN_OPTIONS.find((v) => v.id === id) ?? VIBRATION_PATTERN_OPTIONS[0];
}

export function getNotificationSoundOption(id: NotificationSoundId): NotificationSoundOption {
  return NOTIFICATION_SOUND_OPTIONS.find((s) => s.id === id) ?? NOTIFICATION_SOUND_OPTIONS[0];
}

export function playNotificationSoundPreview(soundId: NotificationSoundId): boolean {
  const opt = getNotificationSoundOption(soundId);
  if (opt.frequencies.length === 0) return false;
  try {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    const start = ctx.currentTime;
    opt.frequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start + (idx * opt.stepMs) / 1000);
      gain.gain.setValueAtTime(0.001, start + (idx * opt.stepMs) / 1000);
      gain.gain.exponentialRampToValueAtTime(0.14, start + (idx * opt.stepMs) / 1000 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + (idx * opt.stepMs) / 1000 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + (idx * opt.stepMs) / 1000);
      osc.stop(start + (idx * opt.stepMs) / 1000 + 0.24);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
    return true;
  } catch {
    return false;
  }
}

export function triggerVibrationPreview(vibrationId: VibrationPatternId): boolean {
  const opt = getVibrationPatternOption(vibrationId);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      return navigator.vibrate(opt.patternMs.length > 0 ? opt.patternMs : 0);
    }
    return false;
  } catch {
    return false;
  }
}
