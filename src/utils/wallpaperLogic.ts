import type { ChatWallpaper } from '../types/rubika';

export interface SolidWallpaperOption {
  id: ChatWallpaper;
  hex: string;
  label: string;
}

export interface PresetImageWallpaperOption {
  id: ChatWallpaper;
  url: string;
  label: string;
}

export const SOLID_WALLPAPER_COLORS: SolidWallpaperOption[] = [
  { id: 'color:#f1f5f9', hex: '#f1f5f9', label: 'خاکستری روشن' },
  { id: 'color:#ecfdf5', hex: '#ecfdf5', label: 'نعنایی ملایم' },
  { id: 'color:#eff6ff', hex: '#eff6ff', label: 'آبی آرام' },
  { id: 'color:#fef3c7', hex: '#fef3c7', label: 'شنی گرم' },
  { id: 'color:#fdf2f8', hex: '#fdf2f8', label: 'رز لطیف' },
  { id: 'color:#134e4a', hex: '#134e4a', label: 'سبز فیروزه‌ای تیره' },
  { id: 'color:#1e293b', hex: '#1e293b', label: 'سرمه‌ای تیره' },
  { id: 'color:#0f172a', hex: '#0f172a', label: 'شب عمیق' },
];

export const PRESET_WALLPAPER_IMAGES: PresetImageWallpaperOption[] = [
  {
    id: 'image:/src/assets/images/scenic_qr_dark_backdrop_1796039550639.jpg',
    url: '/src/assets/images/scenic_qr_dark_backdrop_1796039550639.jpg',
    label: 'آسمان شب و کوهستان',
  },
  {
    id: 'image:/src/assets/images/anime_blue_moon_wallpaper_1796039550391.jpg',
    url: '/src/assets/images/anime_blue_moon_wallpaper_1796039550391.jpg',
    label: 'ماه آبی آرامش‌بخش',
  },
];

export function makeSolidColorWallpaper(hex: string): ChatWallpaper {
  const cleaned = hex.trim();
  const normalized = /^#[0-9a-fA-F]{3,8}$/.test(cleaned) ? cleaned.toLowerCase() : '#f1f5f9';
  return `color:${normalized}`;
}

export function makeImageWallpaper(url: string): ChatWallpaper {
  const cleaned = url.trim();
  if (!cleaned) return 'clean';
  return `image:${cleaned}`;
}

export function isHexColorDark(hex: string): boolean {
  const normalized = hex.replace('#', '');
  const fullHex =
    normalized.length === 3
      ? normalized
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : normalized;
  if (fullHex.length < 6) return false;
  const r = parseInt(fullHex.slice(0, 2), 16);
  const g = parseInt(fullHex.slice(2, 4), 16);
  const b = parseInt(fullHex.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return false;
  // Relative perceptual luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export interface ParsedChatWallpaper {
  kind: 'preset' | 'color' | 'image';
  presetId?: 'clean' | 'dots' | 'waves';
  colorHex?: string;
  imageUrl?: string;
  label: string;
  isDarkSurface: boolean;
}

export function parseChatWallpaper(wallpaper?: ChatWallpaper | string | null): ParsedChatWallpaper {
  if (!wallpaper || wallpaper === 'clean') {
    return {
      kind: 'preset',
      presetId: 'clean',
      label: 'ساده',
      isDarkSurface: false,
    };
  }
  if (wallpaper === 'dots') {
    return {
      kind: 'preset',
      presetId: 'dots',
      label: 'نقطه‌ای',
      isDarkSurface: false,
    };
  }
  if (wallpaper === 'waves') {
    return {
      kind: 'preset',
      presetId: 'waves',
      label: 'موج رنگ',
      isDarkSurface: false,
    };
  }
  if (wallpaper.startsWith('color:')) {
    const rawHex = wallpaper.slice('color:'.length).trim();
    const validHex = /^#[0-9a-fA-F]{3,8}$/.test(rawHex) ? rawHex.toLowerCase() : '#f1f5f9';
    const matched = SOLID_WALLPAPER_COLORS.find((c) => c.hex.toLowerCase() === validHex);
    return {
      kind: 'color',
      colorHex: validHex,
      label: matched ? matched.label : `رنگ سفارشی (${validHex})`,
      isDarkSurface: isHexColorDark(validHex),
    };
  }
  if (wallpaper.startsWith('image:')) {
    const imageUrl = wallpaper.slice('image:'.length).trim();
    if (!imageUrl) {
      return {
        kind: 'preset',
        presetId: 'clean',
        label: 'ساده',
        isDarkSurface: false,
      };
    }
    const matched = PRESET_WALLPAPER_IMAGES.find((img) => img.url === imageUrl);
    return {
      kind: 'image',
      imageUrl,
      label: matched ? `تصویر ${matched.label}` : 'تصویر سفارشی کاربر',
      isDarkSurface: true,
    };
  }

  return {
    kind: 'preset',
    presetId: 'clean',
    label: 'ساده',
    isDarkSurface: false,
  };
}
