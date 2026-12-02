import type { BackupCodeEntry } from '../types/rubika';
import { getCurrentPersianTimeLabel } from './chatLogic';

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function pickSegment(length: number, seedOffset: number): string {
  let out = '';
  const now = Date.now();
  for (let i = 0; i < length; i += 1) {
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function'
        ? crypto.getRandomValues(new Uint32Array(1))[0]
        : Math.floor(Math.random() * 1_000_000) + now + seedOffset * 97 + i * 31;
    out += CODE_ALPHABET[rand % CODE_ALPHABET.length];
  }
  return out;
}

export function generateBackupCodes(count = 8): BackupCodeEntry[] {
  const seen = new Set<string>();
  const codes: BackupCodeEntry[] = [];
  let guard = 0;

  while (codes.length < count && guard < count * 10) {
    guard += 1;
    const code = `RB-${pickSegment(4, guard)}-${pickSegment(4, guard + 50)}`;
    if (!seen.has(code)) {
      seen.add(code);
      codes.push({ code, used: false });
    }
  }

  return codes;
}

export function normalizeBackupCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[\s-]+/g, '');
}

export function consumeBackupCode(
  codes: BackupCodeEntry[] | undefined,
  enteredCode: string,
  usedAtLabel?: string
): {
  valid: boolean;
  nextCodes: BackupCodeEntry[];
  matchedCode?: string;
} {
  const list = codes ?? [];
  const targetNorm = normalizeBackupCode(enteredCode);
  if (!targetNorm || targetNorm.length < 6) {
    return { valid: false, nextCodes: list };
  }

  const idx = list.findIndex(
    (entry) => !entry.used && normalizeBackupCode(entry.code) === targetNorm
  );
  if (idx === -1) {
    return { valid: false, nextCodes: list };
  }

  const matched = list[idx];
  const stamp = usedAtLabel ?? `امروز · ${getCurrentPersianTimeLabel()}`;
  const nextCodes = list.map((entry, i) =>
    i === idx ? { ...entry, used: true, usedAt: stamp } : entry
  );

  return {
    valid: true,
    nextCodes,
    matchedCode: matched.code,
  };
}

export function getRemainingBackupCodesCount(codes?: BackupCodeEntry[]): number {
  if (!codes || codes.length === 0) return 0;
  return codes.filter((c) => !c.used).length;
}

export function formatBackupCodesForExport(username: string, codes: BackupCodeEntry[]): string {
  const header = [
    `کلیدهای پشتیبان بازیابی حساب روبی‌چت (${username})`,
    'این کدها را در جای امن نگهداری کنید. هر کد فقط یک بار قابل استفاده است.',
    '----------------------------------------------------------------',
  ];
  const lines = codes.map((c, idx) => {
    const status = c.used ? `[استفاده‌شده${c.usedAt ? ` - ${c.usedAt}` : ''}]` : '[آماده استفاده]';
    return `${idx + 1}. ${c.code}   ${status}`;
  });
  return [...header, ...lines].join('\n');
}
