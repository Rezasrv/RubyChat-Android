import type { ArchiveLockConfig, UserProfile } from '../types/rubika';

export const DEFAULT_ARCHIVE_LOCK_CONFIG: ArchiveLockConfig = {
  enabled: false,
  mode: 'both',
  pin: '2580',
  pattern: [0, 1, 2, 5, 8],
};

export function validateArchivePin(pin: string): { ok: boolean; error?: string } {
  const clean = pin.trim();
  if (!/^\d{4,8}$/.test(clean)) {
    return { ok: false, error: 'رمز بایگانی باید بین ۴ تا ۸ رقم عددی باشد.' };
  }
  return { ok: true };
}

export function validateArchivePattern(pattern: number[]): { ok: boolean; error?: string } {
  if (!Array.isArray(pattern) || pattern.length < 4) {
    return { ok: false, error: 'الگو باید حداقل ۴ نقطه متصل داشته باشد.' };
  }
  const unique = new Set(pattern);
  if (unique.size !== pattern.length) {
    return { ok: false, error: 'نقاط الگو نباید تکراری باشند.' };
  }
  if (pattern.some((n) => !Number.isInteger(n) || n < 0 || n > 8)) {
    return { ok: false, error: 'نقاط الگو نامعتبر هستند.' };
  }
  return { ok: true };
}

export function verifyArchiveLockPin(config: ArchiveLockConfig, inputPin: string): boolean {
  if (!config.enabled) return true;
  if (config.mode === 'pattern') return false;
  return inputPin.trim() === config.pin;
}

export function verifyArchiveLockPattern(
  config: ArchiveLockConfig,
  inputPattern: number[]
): boolean {
  if (!config.enabled) return true;
  if (config.mode === 'pin') return false;
  if (inputPattern.length !== config.pattern.length) return false;
  return config.pattern.every((node, idx) => node === inputPattern[idx]);
}

export function verifyAppLockCredentials(
  profile: Pick<UserProfile, 'appLockEnabled' | 'appLockMode' | 'appLockPin' | 'appLockPattern'>,
  attempt: { pin?: string; pattern?: number[]; biometricVerified?: boolean }
): boolean {
  if (!profile.appLockEnabled) return true;
  const mode = profile.appLockMode ?? 'pin';
  const expectedPin = (profile.appLockPin ?? '1234').trim();
  const expectedPattern =
    profile.appLockPattern && profile.appLockPattern.length >= 4
      ? profile.appLockPattern
      : [0, 1, 2, 5, 8];

  if (attempt.biometricVerified && mode === 'biometric') {
    return true;
  }
  if (typeof attempt.pin === 'string' && attempt.pin.trim() !== '') {
    if (attempt.pin.trim() === expectedPin) return true;
  }
  if (Array.isArray(attempt.pattern) && attempt.pattern.length >= 4) {
    if (
      attempt.pattern.length === expectedPattern.length &&
      expectedPattern.every((node, i) => node === attempt.pattern![i])
    ) {
      return true;
    }
  }
  return false;
}

