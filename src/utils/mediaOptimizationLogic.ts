export const MAX_8K_EDGE_PX = 7680;
export const WEBP_QUALITY_8K = 0.9;
export const LAZY_MEDIA_ROOT_MARGIN = '320px';

export function shouldConvertToWebP(mimeType: string): boolean {
  const clean = mimeType.trim().toLowerCase();
  if (!clean.startsWith('image/')) return false;
  if (clean === 'image/gif' || clean === 'image/svg+xml') return false;
  return true;
}

export function computeTargetDimensions(
  width: number,
  height: number,
  maxEdge = MAX_8K_EDGE_PX
): { width: number; height: number; resized: boolean } {
  const safeW = Math.max(1, Math.round(width || 1));
  const safeH = Math.max(1, Math.round(height || 1));
  const safeMax = Math.max(64, Math.round(maxEdge));
  const longest = Math.max(safeW, safeH);

  if (longest <= safeMax) {
    return { width: safeW, height: safeH, resized: false };
  }

  const scale = safeMax / longest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
    resized: true,
  };
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const payload = dataUrl.slice(commaIdx + 1);
  if (dataUrl.slice(0, commaIdx).includes(';base64')) {
    const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((payload.length * 3) / 4) - padding);
  }
  return payload.length;
}

export function formatCompressionSavings(
  originalBytes: number,
  compressedBytes: number
): { percentSaved: number; labelFa: string } {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) {
    return { percentSaved: 0, labelFa: 'WebP 8K بهینه' };
  }
  const saved = Math.max(0, Math.round(((originalBytes - compressedBytes) / originalBytes) * 100));
  return {
    percentSaved: saved,
    labelFa: saved > 0 ? `${saved}٪ فشرده‌سازی WebP (کیفیت 8K)` : 'فرمت WebP با وضوح کامل 8K',
  };
}

export function buildOptimizedImageAttributes(options?: { eager?: boolean }): {
  loading: 'lazy' | 'eager';
  decoding: 'async';
  fetchPriority: 'high' | 'auto';
} {
  const eager = Boolean(options?.eager);
  return {
    loading: eager ? 'eager' : 'lazy',
    decoding: 'async',
    fetchPriority: eager ? 'high' : 'auto',
  };
}
