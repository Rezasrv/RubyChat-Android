import type { RubinoPost, VitrinCategory, VitrinMediaItem } from '../types/rubika';
import { toPersianDigits } from './chatLogic';

export const MIN_VITRIN_VIEWS = 1000;

export const VITRIN_CATEGORIES: VitrinCategory[] = [
  'برترین‌ها',
  'اخبار مهم',
  'فروشگاه',
  'فیلم و سریال',
];

export function extractHashtags(rawText: string): string[] {
  const matches = rawText.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const tag of matches) {
    const normalized = tag.trim();
    const key = normalized.toLowerCase();
    if (normalized.length > 1 && !seen.has(key)) {
      seen.add(key);
      clean.push(normalized);
    }
  }
  return clean;
}

export function getItemHashtags(item: VitrinMediaItem): string[] {
  if (item.hashtags && item.hashtags.length > 0) {
    return item.hashtags;
  }
  const fromText = extractHashtags(`${item.title} ${item.caption}`);
  if (fromText.length > 0) return fromText;
  if (item.category === 'اخبار مهم') return ['#اخبار_مهم', '#فوری'];
  if (item.category === 'فروشگاه') return ['#فروشگاه', '#پیشنهاد_ویژه'];
  if (item.category === 'فیلم و سریال') return ['#فیلم_و_سریال', '#سینما'];
  return ['#روبینو', '#پرطرفدار'];
}

export function extractTopHashtags(items: VitrinMediaItem[], max = 8): string[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.viewsCount < MIN_VITRIN_VIEWS) continue;
    for (const tag of getItemHashtags(item)) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([tag]) => tag);
}

export function filterVitrinItems(
  items: VitrinMediaItem[],
  category: VitrinCategory,
  query = '',
  activeHashtag = ''
): VitrinMediaItem[] {
  const q = query.trim().toLowerCase();
  const tagFilter = activeHashtag.trim().toLowerCase();

  return items
    .filter((item) => {
      if (item.viewsCount < MIN_VITRIN_VIEWS) return false;
      if (category !== 'برترین‌ها' && item.category !== category) return false;
      const itemTags = getItemHashtags(item).map((t) => t.toLowerCase());
      if (tagFilter && !itemTags.includes(tagFilter)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.authorHandle.toLowerCase().includes(q) ||
        itemTags.some((t) => t.includes(q))
      );
    })
    .sort((a, b) => b.viewsCount - a.viewsCount);
}

export function syncRubinoPostsToVitrin(
  posts: RubinoPost[],
  existingVitrin: VitrinMediaItem[]
): VitrinMediaItem[] {
  const byId = new Map<string, VitrinMediaItem>(
    existingVitrin.map((item) => [item.id, item])
  );

  for (const post of posts) {
    const viewsCount = post.viewsCount ?? post.likesCount * 4 + 120;
    if (viewsCount < MIN_VITRIN_VIEWS) continue;

    const vitId = `vit-post-${post.id}`;
    const derivedCategory: VitrinCategory =
      post.vitrinCategory ??
      (post.category === 'تکنولوژی'
        ? 'اخبار مهم'
        : post.category === 'آشپزی و کافه'
          ? 'فروشگاه'
          : 'برترین‌ها');
    const tags =
      post.hashtags && post.hashtags.length > 0
        ? post.hashtags
        : extractHashtags(post.caption);

    const prev = byId.get(vitId);
    byId.set(vitId, {
      id: vitId,
      title: post.caption.slice(0, 42) || `پست ${post.authorName}`,
      authorName: post.authorName,
      authorHandle: post.authorHandle,
      category: derivedCategory,
      mediaType: post.mediaType === 'video' ? 'video' : 'image',
      thumbnailUrl: post.imageUrl,
      videoUrl: post.videoUrl,
      viewsCount: Math.max(viewsCount, prev?.viewsCount ?? 0),
      likesCount: post.likesCount,
      commentsCount: post.comments.length,
      caption: post.caption,
      hashtags: tags.length > 0 ? tags : ['#روبینو'],
      createdAt: post.createdAt,
    });
  }

  return Array.from(byId.values()).sort((a, b) => b.viewsCount - a.viewsCount);
}

export function formatCompactViewsFa(viewsCount: number): string {
  if (viewsCount >= 1_000_000) {
    const m = (viewsCount / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `${toPersianDigits(m)}M`;
  }
  if (viewsCount >= 1000) {
    const k = (viewsCount / 1000).toFixed(1).replace(/\.0$/, '');
    return `${toPersianDigits(k)}K`;
  }
  return toPersianDigits(viewsCount);
}
