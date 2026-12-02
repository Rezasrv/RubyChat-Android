export type ImageFilterId = 'none' | 'vivid' | 'warm' | 'cool' | 'bw' | 'vintage';
export type CropAspectId = 'free' | '1:1' | '4:3' | '16:9';

export interface ImageFilterPreset {
  id: ImageFilterId;
  label: string;
  cssFilter: string;
}

export interface CropAspectPreset {
  id: CropAspectId;
  label: string;
  ratio: number | null;
}

export const IMAGE_FILTER_PRESETS: ImageFilterPreset[] = [
  { id: 'none', label: 'اصلی', cssFilter: 'none' },
  { id: 'vivid', label: 'درخشان', cssFilter: 'saturate(1.38) contrast(1.1)' },
  { id: 'warm', label: 'گرم', cssFilter: 'sepia(0.24) saturate(1.25) brightness(1.04)' },
  { id: 'cool', label: 'سرد', cssFilter: 'hue-rotate(14deg) saturate(1.1) contrast(1.06)' },
  { id: 'bw', label: 'سیاه‌وسفید', cssFilter: 'grayscale(1) contrast(1.16)' },
  { id: 'vintage', label: 'نوستالژیک', cssFilter: 'sepia(0.45) contrast(0.95) brightness(1.05)' },
];

export const CROP_ASPECT_PRESETS: CropAspectPreset[] = [
  { id: 'free', label: 'آزاد', ratio: null },
  { id: '1:1', label: '۱:۱ مربع', ratio: 1 },
  { id: '4:3', label: '۴:۳ استاندارد', ratio: 4 / 3 },
  { id: '16:9', label: '۱۶:۹ عریض', ratio: 16 / 9 },
];

export function normalizeRotationDeg(deg: number): number {
  const mod = ((deg % 360) + 360) % 360;
  return mod;
}

export function buildCanvasFilterString(
  presetId: ImageFilterId,
  brightnessPct: number = 100,
  contrastPct: number = 100
): string {
  const preset = IMAGE_FILTER_PRESETS.find((f) => f.id === presetId);
  const parts: string[] = [];
  if (preset && preset.id !== 'none') {
    parts.push(preset.cssFilter);
  }
  const safeBright = Math.max(50, Math.min(160, Math.round(brightnessPct)));
  const safeContrast = Math.max(50, Math.min(160, Math.round(contrastPct)));
  if (safeBright !== 100) {
    parts.push(`brightness(${(safeBright / 100).toFixed(2)})`);
  }
  if (safeContrast !== 100) {
    parts.push(`contrast(${(safeContrast / 100).toFixed(2)})`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function computeCenteredCropRect(
  srcWidth: number,
  srcHeight: number,
  aspectId: CropAspectId,
  zoomPct: number = 100
): CropRect {
  const w = Math.max(1, srcWidth);
  const h = Math.max(1, srcHeight);
  const safeZoom = Math.max(100, Math.min(250, zoomPct)) / 100;

  const preset = CROP_ASPECT_PRESETS.find((a) => a.id === aspectId);
  let targetW = w;
  let targetH = h;

  if (preset && preset.ratio !== null) {
    const srcRatio = w / h;
    if (srcRatio > preset.ratio) {
      targetH = h;
      targetW = h * preset.ratio;
    } else {
      targetW = w;
      targetH = w / preset.ratio;
    }
  }

  const sw = Math.max(1, Math.round(targetW / safeZoom));
  const sh = Math.max(1, Math.round(targetH / safeZoom));
  const sx = Math.max(0, Math.round((w - sw) / 2));
  const sy = Math.max(0, Math.round((h - sh) / 2));

  return { sx, sy, sw, sh };
}
