import type {
  DirectoryUser,
  Story,
  StoryAudienceScope,
  StoryFontId,
  StoryTopicCategory,
  StoryViewerEntry,
} from '../types/rubika';
import { getCurrentPersianTimeLabel, toPersianDigits } from './chatLogic';

export const STORY_TTL_MS = 24 * 60 * 60 * 1000;

export const STORY_TOPIC_CATEGORIES: StoryTopicCategory[] = [
  'همه',
  'طبیعت ایران',
  'کافه و روزمره',
  'تکنولوژی',
  'هنر و عکاسی',
];

export const STORY_AUDIENCE_FILTERS: { id: StoryAudienceScope; label: string }[] = [
  { id: 'all', label: 'همه استوری‌ها' },
  { id: 'followers', label: 'فالوورها' },
];

export const TEXT_STORY_BACKGROUNDS: {
  id: string;
  label: string;
  cssGradient: string;
  defaultTextColor: string;
}[] = [
  {
    id: 'emerald-aurora',
    label: 'شفق زمردی',
    cssGradient: 'linear-gradient(135deg, #0f766e 0%, #059669 48%, #0284c7 100%)',
    defaultTextColor: '#ffffff',
  },
  {
    id: 'sunset-ruby',
    label: 'غروب یاقوتی',
    cssGradient: 'linear-gradient(135deg, #be123c 0%, #e11d48 45%, #f59e0b 100%)',
    defaultTextColor: '#ffffff',
  },
  {
    id: 'midnight-violet',
    label: 'شب کهکشانی',
    cssGradient: 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #6d28d9 100%)',
    defaultTextColor: '#ffffff',
  },
  {
    id: 'saffron-warm',
    label: 'زعفرانی گرم',
    cssGradient: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #fbbf24 100%)',
    defaultTextColor: '#1e293b',
  },
  {
    id: 'persian-turquoise',
    label: 'فیروزه‌ای کاشان',
    cssGradient: 'linear-gradient(135deg, #0369a1 0%, #0d9488 50%, #14b8a6 100%)',
    defaultTextColor: '#ffffff',
  },
  {
    id: 'obsidian-gold',
    label: 'مشکی و طلایی',
    cssGradient: 'linear-gradient(135deg, #111827 0%, #1f2937 60%, #78350f 100%)',
    defaultTextColor: '#fef08a',
  },
];

export const TEXT_STORY_FONTS: { id: StoryFontId; label: string; cssFamily: string }[] = [
  { id: 'vazirmatn', label: 'وزیرمتن (مدرن)', cssFamily: "'Vazirmatn', system-ui, sans-serif" },
  { id: 'lalezar', label: 'لاله‌زار (تیتر)', cssFamily: "'Lalezar', 'Vazirmatn', sans-serif" },
  { id: 'gulzar', label: 'گلزار (نستعلیق)', cssFamily: "'Gulzar', 'Vazirmatn', serif" },
  { id: 'mirza', label: 'میرزا (کلاسیک)', cssFamily: "'Mirza', 'Vazirmatn', serif" },
  { id: 'naskh', label: 'نسخ خوانا', cssFamily: "'Noto Naskh Arabic', 'Vazirmatn', serif" },
];

export function getStoryFontCss(fontId?: StoryFontId): string {
  return (
    TEXT_STORY_FONTS.find((f) => f.id === fontId)?.cssFamily ??
    "'Vazirmatn', system-ui, sans-serif"
  );
}

export function filterStoriesByAudienceAndCategory(
  stories: Story[],
  directoryUsers: DirectoryUser[],
  options: {
    audience: StoryAudienceScope;
    category: StoryTopicCategory;
  }
): Story[] {
  return stories.filter((story) => {
    if (options.category !== 'همه') {
      if (story.category !== options.category) return false;
    }

    if (options.audience === 'all') {
      return true;
    }

    const authorDir = directoryUsers.find(
      (u) =>
        u.id === story.authorId ||
        u.name.trim().toLowerCase() === story.authorName.trim().toLowerCase()
    );

    if (authorDir?.isDeletedByUser) {
      return false;
    }

    // options.audience === 'followers'
    return (
      Boolean(story.isMe) ||
      story.audienceScope === 'followers' ||
      Boolean(authorDir?.isFollowing)
    );
  });
}

export function createTimedStory(
  input: Omit<Story, 'createdAtMs' | 'expiresAtMs'>,
  nowMs = Date.now(),
  ttlMs = STORY_TTL_MS
): Story {
  return {
    ...input,
    viewCount: input.viewCount ?? (input.viewers?.length ?? 0),
    viewers: input.viewers ?? [],
    createdAtMs: nowMs,
    expiresAtMs: nowMs + ttlMs,
  };
}

export function getStoryViewCount(story: Story): number {
  const viewersLen = story.viewers?.length ?? 0;
  return Math.max(story.viewCount ?? 0, viewersLen);
}

export function formatStoryViewsCount(story: Story): string {
  const count = getStoryViewCount(story);
  return `${toPersianDigits(count.toLocaleString('en-US'))} بازدید`;
}

export function recordStoryView(
  stories: Story[],
  storyId: string,
  viewer: Omit<StoryViewerEntry, 'viewedAt'> & { viewedAt?: string }
): Story[] {
  const cleanHandle = viewer.username.trim().toLowerCase();
  return stories.map((story) => {
    if (story.id !== storyId) return story;
    const existingViewers = story.viewers ?? [];
    const alreadyViewed = existingViewers.some(
      (v) =>
        v.id === viewer.id ||
        (cleanHandle !== '' && v.username.trim().toLowerCase() === cleanHandle)
    );
    if (alreadyViewed) {
      return story.viewed ? story : { ...story, viewed: true };
    }
    const nextEntry: StoryViewerEntry = {
      id: viewer.id,
      name: viewer.name,
      username: viewer.username,
      avatarInitials: viewer.avatarInitials,
      avatarBg: viewer.avatarBg,
      viewedAt: viewer.viewedAt ?? `امروز · ${getCurrentPersianTimeLabel()}`,
    };
    const nextViewers = [nextEntry, ...existingViewers];
    const nextCount = Math.max((story.viewCount ?? existingViewers.length) + 1, nextViewers.length);
    return {
      ...story,
      viewed: true,
      viewCount: nextCount,
      viewers: nextViewers,
    };
  });
}

export function isStoryExpired(story: Story, nowMs = Date.now()): boolean {
  if (typeof story.expiresAtMs === 'number') {
    return nowMs >= story.expiresAtMs;
  }
  if (typeof story.createdAtMs === 'number') {
    return nowMs >= story.createdAtMs + STORY_TTL_MS;
  }
  return false;
}

export function filterActiveStories(stories: Story[], nowMs = Date.now()): Story[] {
  return stories.filter((story) => !isStoryExpired(story, nowMs));
}

export function formatStoryRemainingTime(story: Story, nowMs = Date.now()): string {
  const expiresAt =
    typeof story.expiresAtMs === 'number'
      ? story.expiresAtMs
      : typeof story.createdAtMs === 'number'
        ? story.createdAtMs + STORY_TTL_MS
        : nowMs + STORY_TTL_MS;

  const diffMs = expiresAt - nowMs;
  if (diffMs <= 0) {
    return 'منقضی شده';
  }

  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 1) {
    return 'کمتر از ۱ دقیقه باقی‌مانده';
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  if (hours <= 0) {
    return `${toPersianDigits(mins)} دقیقه تا حذف خودکار`;
  }
  if (mins === 0) {
    return `${toPersianDigits(hours)} ساعت تا حذف خودکار`;
  }
  return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(mins)} دقیقه باقی‌مانده`;
}

export interface StoryViewerBreakdown {
  totalViews: number;
  recordedCount: number;
  contactsCount: number;
  followingCount: number;
  otherCount: number;
  anonymousViewsCount: number;
}

export function getStoryViewerBreakdown(
  story: Story,
  directoryUsers: DirectoryUser[]
): StoryViewerBreakdown {
  const totalViews = getStoryViewCount(story);
  const viewers = story.viewers ?? [];
  const recordedCount = viewers.length;

  let contactsCount = 0;
  let followingCount = 0;

  for (const viewer of viewers) {
    const cleanHandle = viewer.username.trim().toLowerCase();
    const matched = directoryUsers.find(
      (u) => u.id === viewer.id || u.username.trim().toLowerCase() === cleanHandle
    );
    if (matched) {
      contactsCount += 1;
      if (matched.isFollowing) {
        followingCount += 1;
      }
    }
  }

  const otherNamedCount = Math.max(0, recordedCount - contactsCount);
  const anonymousViewsCount = Math.max(0, totalViews - recordedCount);
  const otherCount = otherNamedCount + anonymousViewsCount;

  return {
    totalViews,
    recordedCount,
    contactsCount,
    followingCount,
    otherCount,
    anonymousViewsCount,
  };
}

export function voteOnStoryPoll(
  stories: Story[],
  storyId: string,
  optionId: string,
  voterId: string
): Story[] {
  const cleanVoter = voterId.trim();
  if (!cleanVoter) return stories;

  return stories.map((story) => {
    if (story.id !== storyId || !story.poll || story.poll.isClosed) return story;
    const poll = story.poll;
    if (!poll.options.some((opt) => opt.id === optionId)) return story;

    const nextOptions = poll.options.map((opt) => {
      const hasVotedThis = opt.voterIds.includes(cleanVoter);
      if (poll.allowMultiple) {
        if (opt.id !== optionId) return opt;
        return {
          ...opt,
          voterIds: hasVotedThis
            ? opt.voterIds.filter((v) => v !== cleanVoter)
            : [...opt.voterIds, cleanVoter],
        };
      }
      if (opt.id === optionId) {
        return {
          ...opt,
          voterIds: hasVotedThis
            ? opt.voterIds.filter((v) => v !== cleanVoter)
            : [...opt.voterIds, cleanVoter],
        };
      }
      return {
        ...opt,
        voterIds: opt.voterIds.filter((v) => v !== cleanVoter),
      };
    });

    return {
      ...story,
      poll: {
        ...poll,
        options: nextOptions,
      },
    };
  });
}
