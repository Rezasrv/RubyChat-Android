const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function toFirestoreSafeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (cleaned.length >= 1 && SAFE_ID_RE.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

export function sanitizeHandle(raw: string): string {
  const stripped = raw
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_.]/g, '_')
    .slice(0, 38);
  const base = stripped.length >= 1 ? stripped : 'rubichat_user';
  return `@${base}`;
}

export function clampStr(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  return raw.trim().slice(0, maxLen);
}

export function clampNonEmptyStr(raw: unknown, maxLen: number, fallback: string): string {
  const s = clampStr(raw, maxLen, fallback);
  return s.length >= 1 ? s : fallback;
}

export function clampUrlForFirestore(raw: unknown, maxLen = 1024): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Reject huge inline base64 data URLs from Firestore documents (server /api/media handles binary media)
  if (trimmed.startsWith('data:') && trimmed.length > maxLen) {
    return '';
  }
  return trimmed.slice(0, maxLen);
}

export function clampStringArray(
  items: unknown,
  maxItems: number,
  maxItemLen: number
): string[] {
  if (!Array.isArray(items)) return [];
  const out: string[] = [];
  for (const entry of items) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim().slice(0, maxItemLen);
    if (trimmed && !out.includes(trimmed)) {
      out.push(trimmed);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}
