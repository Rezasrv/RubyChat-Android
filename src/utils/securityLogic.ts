import type { SecurityActivityEntry, UserProfile } from '../types/rubika';
import { getCurrentPersianTimeLabel } from './chatLogic';
import { getRemainingBackupCodesCount } from './backupCodesLogic';

export interface SecurityAuditCheck {
  id: string;
  label: string;
  passed: boolean;
  points: number;
}

export interface SecurityAuditResult {
  score: number;
  gradeLabel: string;
  toneClass: string;
  checks: SecurityAuditCheck[];
}

export function calculateSecurityAudit(profile: UserProfile): SecurityAuditResult {
  const remainingCodes = getRemainingBackupCodesCount(profile.twoFactorBackupCodes);

  const checks: SecurityAuditCheck[] = [
    {
      id: '2fa',
      label: 'تایید دو مرحله‌ای (2FA)',
      passed: Boolean(profile.twoFactorEnabled),
      points: 25,
    },
    {
      id: 'app_lock',
      label: 'قفل گذرواژه برنامه (Passcode)',
      passed: Boolean(profile.appLockEnabled),
      points: 20,
    },
    {
      id: 'anti_phishing',
      label: 'سپر ضد فیشینگ و لینک‌های مخرب',
      passed: profile.antiPhishingEnabled !== false,
      points: 20,
    },
    {
      id: 'backup_codes',
      label: 'کدهای پشتیبان بازیابی فعال',
      passed: remainingCodes >= 3,
      points: 15,
    },
    {
      id: 'prevent_forward',
      label: 'محافظت از محتوا (مسدودسازی هدایت)',
      passed: Boolean(profile.preventForwarding),
      points: 10,
    },
    {
      id: 'privacy_scope',
      label: 'محدودیت نمایش شماره و حذف خودکار',
      passed:
        profile.phoneVisibility === 'nobody' ||
        profile.phoneVisibility === 'contacts' ||
        (profile.autoDeleteTimer !== undefined && profile.autoDeleteTimer !== 'off'),
      points: 10,
    },
  ];

  const score = checks.reduce((sum, item) => sum + (item.passed ? item.points : 0), 0);

  if (score >= 85) {
    return {
      score,
      gradeLabel: 'حفاظت فوق‌پیشرفته (Ultra Shield)',
      toneClass: 'text-emerald-600 dark:text-emerald-400',
      checks,
    };
  }
  if (score >= 60) {
    return {
      score,
      gradeLabel: 'امنیت قوی و مطمئن',
      toneClass: 'text-teal-600 dark:text-teal-400',
      checks,
    };
  }
  return {
    score,
    gradeLabel: 'نیازمند ارتقای تنظیمات امنیتی',
    toneClass: 'text-amber-600 dark:text-amber-400',
    checks,
  };
}

const PHISHING_DOMAIN_PATTERNS = [
  'shaparak-verify',
  'bank-gift',
  'login-verify',
  'free-prize',
  'rubika-bonus',
  'gift-claim',
  'bit.ly/',
  'tinyurl.com/',
  't.co/',
];

const PHISHING_TEXT_PATTERNS = [
  'رمز کارت',
  'cvv2',
  'لینک فیشینگ',
  'درگاه جعلی',
  'برنده جایزه نقدی',
  'تایید فوری حساب بانکی',
];

export function scanUrlForPhishing(text: string): {
  suspicious: boolean;
  url?: string;
  reason?: string;
} {
  const clean = text.trim();
  if (!clean) return { suspicious: false };

  const urlMatch = clean.match(/https?:\/\/[^\s]+/i);
  const extractedUrl = urlMatch?.[0];
  const lower = clean.toLowerCase();

  if (extractedUrl) {
    const lowerUrl = extractedUrl.toLowerCase();
    for (const pattern of PHISHING_DOMAIN_PATTERNS) {
      if (lowerUrl.includes(pattern)) {
        return {
          suspicious: true,
          url: extractedUrl,
          reason: 'دامنه مشکوک یا کوتاه‌کننده لینک ناشناس (احتمال فیشینگ)',
        };
      }
    }
    if (lowerUrl.startsWith('http://')) {
      return {
        suspicious: true,
        url: extractedUrl,
        reason: 'لینک ناامن بدون رمزنگاری HTTPS',
      };
    }
  }

  for (const kw of PHISHING_TEXT_PATTERNS) {
    if (lower.includes(kw.toLowerCase())) {
      return {
        suspicious: true,
        url: extractedUrl,
        reason: 'هشدار سپر امنیتی: الگوی کلاهبرداری یا درخواست اطلاعات حساس',
      };
    }
  }

  return { suspicious: false };
}

export function appendSecurityEvent(
  currentLog: SecurityActivityEntry[] | undefined,
  event: Omit<SecurityActivityEntry, 'id' | 'timestamp'> & { timestamp?: string }
): SecurityActivityEntry[] {
  const nextEntry: SecurityActivityEntry = {
    id: `sec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: event.title,
    detail: event.detail,
    severity: event.severity,
    timestamp: event.timestamp ?? `امروز · ${getCurrentPersianTimeLabel()}`,
  };
  return [nextEntry, ...(currentLog ?? [])].slice(0, 12);
}
