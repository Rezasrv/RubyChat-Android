import type { LinkPreviewData } from '../types/rubika';

const URL_REGEX = /(?:https?:\/\/|www\.)[^\s<>"'`\u0600-\u06FF]+/gi;

const DOMAIN_CATALOG: Record<
  string,
  {
    siteName: string;
    title: string;
    description: string;
    imageUrl?: string;
    accentGradient: string;
  }
> = {
  'rubichat.ir': {
    siteName: 'روبی‌چت (RubiChat)',
    title: 'لینک دعوت و شبکه اجتماعی روبی‌چت Ultra 8K',
    description: 'عضویت سریع در گروه‌ها، کانال‌ها و صفحات روبینو با کیفیت تصویر و صدای استودیویی',
    accentGradient: 'from-teal-600 to-emerald-600',
  },
  'github.com': {
    siteName: 'GitHub',
    title: 'مخزن کد منبع و توسعه نرم‌افزار در گیت‌هاب',
    description: 'میزبانی پروژه، بررسی تغییرات کد، Issue Tracker و استقرار خودکار تیم‌های فنی',
    accentGradient: 'from-slate-800 to-indigo-900',
  },
  'react.dev': {
    siteName: 'React Docs',
    title: 'React — کتابخانه ساخت رابط کاربری مدرن وب و اپلیکیشن',
    description: 'مستندات رسمی کامپوننت‌ها، هوک‌ها و الگوهای رندر سریع در وب اپلیکیشن‌ها',
    accentGradient: 'from-sky-600 to-cyan-700',
  },
  'wikipedia.org': {
    siteName: 'دانشنامه آزاد ویکی‌پدیا',
    title: 'مقاله مرجع و اطلاعات جامع در ویکی‌پدیا',
    description: 'منبع آزاد و چندزبانه برای مطالعه تاریخ، علم، فناوری و جغرافیای ایران و جهان',
    accentGradient: 'from-indigo-600 to-sky-700',
  },
  'digikala.com': {
    siteName: 'دیجی‌کالا',
    title: 'بررسی مشخصات، قیمت و خرید آنلاین کالا در دیجی‌کالا',
    description: 'بزرگ‌ترین فروشگاه اینترنتی ایران با ارسال سریع و مقایسه تخصصی محصولات دیجیتال',
    accentGradient: 'from-rose-600 to-pink-600',
  },
  'aparat.com': {
    siteName: 'آپارات',
    title: 'تماشای آنلاین ویدیو و پخش زنده با کیفیت بالا در آپارات',
    description: 'سرویس اشتراک‌گذاری ویدیو فارسی با آرشیو آموزشی، فیلم و رویدادهای زنده',
    accentGradient: 'from-rose-600 to-amber-600',
  },
  'google.com': {
    siteName: 'Google',
    title: 'جستجو و خدمات ابری گوگل',
    description: 'دسترسی سریع به نتایج وب، نقشه‌ها، تصاویر و ابزارهای بهره‌وری آنلاین',
    accentGradient: 'from-blue-600 to-emerald-600',
  },
};

function stripTrailingPunctuation(raw: string): string {
  return raw.replace(/[.,!?;:)\]}\u060C\u061B]+$/g, '');
}

export function normalizeUrl(raw: string): string {
  const clean = stripTrailingPunctuation(raw.trim());
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

export function extractAllUrls(text: string): string[] {
  if (!text) return [];
  const matches = text.match(URL_REGEX);
  if (!matches) return [];
  const unique = new Set<string>();
  for (const m of matches) {
    const normalized = normalizeUrl(m);
    if (normalized) unique.add(normalized);
  }
  return Array.from(unique);
}

export function extractFirstUrl(text: string): string | null {
  const urls = extractAllUrls(text);
  return urls[0] ?? null;
}

export function splitTextWithLinks(
  text: string
): Array<{ text: string; isUrl: boolean; href?: string }> {
  if (!text) return [];
  const parts: Array<{ text: string; isUrl: boolean; href?: string }> = [];
  let lastIdx = 0;
  const regex = new RegExp(URL_REGEX.source, 'gi');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ text: text.slice(lastIdx, match.index), isUrl: false });
    }
    const rawFound = stripTrailingPunctuation(match[0]);
    const trailing = match[0].slice(rawFound.length);
    parts.push({
      text: rawFound,
      isUrl: true,
      href: normalizeUrl(rawFound),
    });
    if (trailing) {
      parts.push({ text: trailing, isUrl: false });
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    parts.push({ text: text.slice(lastIdx), isUrl: false });
  }

  return parts;
}

export function resolveLinkPreview(rawUrl: string): LinkPreviewData | null {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return null;

  try {
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (!hostname || !hostname.includes('.')) return null;

    // Match known domains or subdomains
    const matchedKey = Object.keys(DOMAIN_CATALOG).find(
      (key) => hostname === key || hostname.endsWith(`.${key}`)
    );

    const pathSegments = parsed.pathname
      .split('/')
      .filter(Boolean)
      .map((s) => decodeURIComponent(s).replace(/[-_]+/g, ' '));
    const readableSlug = pathSegments.slice(-2).join(' · ');

    if (matchedKey) {
      const entry = DOMAIN_CATALOG[matchedKey];
      return {
        url: normalized,
        domain: hostname,
        siteName: entry.siteName,
        title: readableSlug ? `${entry.title} — ${readableSlug}` : entry.title,
        description: entry.description,
        imageUrl: entry.imageUrl,
        accentGradient: entry.accentGradient,
      };
    }

    const baseName = hostname.split('.')[0] || hostname;
    const prettySiteName = baseName.charAt(0).toUpperCase() + baseName.slice(1);

    return {
      url: normalized,
      domain: hostname,
      siteName: prettySiteName,
      title: readableSlug
        ? `${prettySiteName} — ${readableSlug}`
        : `صفحه وب رسمی ${hostname}`,
      description: `پیش‌نمایش لینک ارسالی از دامنه ${hostname} — برای مشاهده لینک کلیک کنید.`,
      accentGradient: 'from-teal-600 to-sky-600',
    };
  } catch {
    return null;
  }
}

export async function fetchRichLinkPreview(rawUrl: string): Promise<LinkPreviewData | null> {
  const fallback = resolveLinkPreview(rawUrl);
  if (!fallback) return null;

  try {
    const response = await fetch('/api/link-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: fallback.url }),
    });
    if (!response.ok) return fallback;
    const data = (await response.json()) as {
      ok?: boolean;
      preview?: Partial<LinkPreviewData>;
    };
    if (data?.ok && data.preview?.title) {
      return {
        url: data.preview.url || fallback.url,
        domain: data.preview.domain || fallback.domain,
        siteName: data.preview.siteName || fallback.siteName,
        title: data.preview.title,
        description: data.preview.description || fallback.description,
        imageUrl: data.preview.imageUrl || fallback.imageUrl,
        accentGradient: data.preview.accentGradient || fallback.accentGradient,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

