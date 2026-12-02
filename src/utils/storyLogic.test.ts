import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTimedStory,
  filterActiveStories,
  filterStoriesByAudienceAndCategory,
  formatStoryRemainingTime,
  formatStoryViewsCount,
  getStoryFontCss,
  getStoryViewCount,
  getStoryViewerBreakdown,
  isStoryExpired,
  recordStoryView,
  STORY_TOPIC_CATEGORIES,
  STORY_TTL_MS,
  TEXT_STORY_BACKGROUNDS,
  voteOnStoryPoll,
} from './storyLogic';
import type { DirectoryUser } from '../types/rubika';

test('createTimedStory sets 24h expiration and expires cleanly after 24 hours', () => {
  const now = 1_750_000_000_000;
  const story = createTimedStory(
    {
      id: 'st-test',
      authorId: 'me',
      authorName: 'استوری من',
      avatarInitials: 'آم',
      avatarBg: 'bg-teal-600',
      caption: 'تست ۲۴ ساعته',
      postedAt: 'هم‌اکنون',
      viewed: false,
      isMe: true,
    },
    now
  );

  assert.equal(story.createdAtMs, now);
  assert.equal(story.expiresAtMs, now + STORY_TTL_MS);
  assert.equal(isStoryExpired(story, now + STORY_TTL_MS - 1000), false);
  assert.equal(isStoryExpired(story, now + STORY_TTL_MS), true);
  assert.equal(isStoryExpired(story, now + STORY_TTL_MS + 60_000), true);
});

test('filterActiveStories removes expired stories while keeping active ones', () => {
  const now = 1_750_000_000_000;
  const active = createTimedStory(
    {
      id: 'st-active',
      authorId: 'me',
      authorName: 'استوری من',
      avatarInitials: 'آم',
      avatarBg: 'bg-teal-600',
      caption: 'فعال',
      postedAt: 'هم‌اکنون',
      viewed: false,
      isMe: true,
    },
    now - 2 * 60 * 60 * 1000
  );
  const expired = createTimedStory(
    {
      id: 'st-expired',
      authorId: 'u-1',
      authorName: 'سارا',
      avatarInitials: 'سر',
      avatarBg: 'bg-rose-600',
      caption: 'قدیمی',
      postedAt: 'دیروز',
      viewed: true,
    },
    now - 25 * 60 * 60 * 1000
  );

  const kept = filterActiveStories([active, expired], now);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].id, 'st-active');
});

test('formatStoryRemainingTime returns Persian countdown and expired label', () => {
  const now = 1_750_000_000_000;
  const story = createTimedStory(
    {
      id: 'st-fmt',
      authorId: 'me',
      authorName: 'استوری من',
      avatarInitials: 'آم',
      avatarBg: 'bg-teal-600',
      caption: 'تست',
      postedAt: 'هم‌اکنون',
      viewed: false,
    },
    now
  );

  const atLaunch = formatStoryRemainingTime(story, now);
  assert.ok(atLaunch.includes('۲۴ ساعت'));

  const atHalfHourLeft = formatStoryRemainingTime(story, now + STORY_TTL_MS - 30 * 60_000);
  assert.ok(atHalfHourLeft.includes('۳۰ دقیقه'));

  const afterExpiry = formatStoryRemainingTime(story, now + STORY_TTL_MS + 1000);
  assert.equal(afterExpiry, 'منقضی شده');
});

test('recordStoryView increments unique view count and avoids duplicate viewers', () => {
  const story = createTimedStory(
    {
      id: 'st-views',
      authorId: 'me',
      authorName: 'استوری من',
      avatarInitials: 'آم',
      avatarBg: 'bg-teal-600',
      caption: 'تست بازدید',
      postedAt: 'هم‌اکنون',
      viewed: false,
      viewCount: 3,
      viewers: [],
      isMe: true,
    },
    1_750_000_000_000
  );

  const once = recordStoryView([story], 'st-views', {
    id: 'dir-sara',
    name: 'سارا رضایی',
    username: '@sara_design',
    avatarInitials: 'سر',
    avatarBg: 'bg-rose-600',
    viewedAt: '۱۰:۱۵',
  });
  assert.equal(getStoryViewCount(once[0]), 4);
  assert.equal(once[0].viewers?.length, 1);
  assert.ok(formatStoryViewsCount(once[0]).includes('۴ بازدید'));

  // Same viewer again should not double-increment
  const twice = recordStoryView(once, 'st-views', {
    id: 'dir-sara',
    name: 'سارا رضایی',
    username: '@sara_design',
    avatarInitials: 'سر',
    avatarBg: 'bg-rose-600',
    viewedAt: '۱۰:۱۶',
  });
  assert.equal(getStoryViewCount(twice[0]), 4);
  assert.equal(twice[0].viewers?.length, 1);
});

test('getStoryViewerBreakdown separates contacts, following, and other viewers accurately', () => {
  const dirUsers: DirectoryUser[] = [
    {
      id: 'dir-sara',
      name: 'سارا',
      username: '@sara_design',
      phone: '09124457810',
      avatarInitials: 'س',
      avatarBg: 'bg-rose-600',
      isOnline: true,
      isFollowing: true,
      followersCount: 100,
      bio: '',
      isPrivateRubino: false,
      disableIncomingMessages: false,
    },
  ];
  const story = createTimedStory({
    id: 'st-bk',
    authorId: 'me',
    authorName: 'من',
    avatarInitials: 'م',
    avatarBg: 'bg-teal-600',
    caption: 'تست تفکیک بازدید',
    postedAt: 'هم‌اکنون',
    viewed: false,
    viewCount: 5,
    viewers: [
      {
        id: 'dir-sara',
        name: 'سارا',
        username: '@sara_design',
        avatarInitials: 'س',
        avatarBg: 'bg-rose-600',
        viewedAt: '۱۰:۰۰',
      },
      {
        id: 'guest-1',
        name: 'مهمان',
        username: '@guest_1',
        avatarInitials: 'م',
        avatarBg: 'bg-slate-600',
        viewedAt: '۱۰:۰۵',
      },
    ],
  });

  const breakdown = getStoryViewerBreakdown(story, dirUsers);
  assert.equal(breakdown.totalViews, 5);
  assert.equal(breakdown.recordedCount, 2);
  assert.equal(breakdown.contactsCount, 1);
  assert.equal(breakdown.followingCount, 1);
  assert.equal(breakdown.otherCount, 4);
});

test('voteOnStoryPoll records and switches votes cleanly', () => {
  const story = createTimedStory({
    id: 'st-poll',
    authorId: 'me',
    authorName: 'استوری شما',
    avatarInitials: 'RZ',
    avatarBg: 'bg-teal-600',
    caption: 'نظرسنجی',
    postedAt: 'هم‌اکنون',
    viewed: false,
    isMe: true,
    poll: {
      id: 'p1',
      question: 'کدام قالب بهتر است؟',
      options: [
        { id: 'o1', text: 'تیره', voterIds: [] },
        { id: 'o2', text: 'روشن', voterIds: [] },
      ],
      allowMultiple: false,
      createdBy: 'me',
    },
  });

  const voted1 = voteOnStoryPoll([story], 'st-poll', 'o1', '@ali');
  assert.deepEqual(voted1[0].poll?.options[0].voterIds, ['@ali']);
  assert.deepEqual(voted1[0].poll?.options[1].voterIds, []);

  const switched = voteOnStoryPoll(voted1, 'st-poll', 'o2', '@ali');
  assert.deepEqual(switched[0].poll?.options[0].voterIds, []);
  assert.deepEqual(switched[0].poll?.options[1].voterIds, ['@ali']);
});

test('filterStoriesByAudienceAndCategory filters followers, topics, and text stories without deleted authors cleanly', () => {
  const users: DirectoryUser[] = [
    {
      id: 'u-all',
      name: 'سارا رضایی',
      username: '@sara_design',
      phone: '09124457810',
      avatarInitials: 'سر',
      avatarBg: 'bg-rose-600',
      isOnline: true,
      isFollowing: false,
      followersCount: 1200,
      bio: '',
      isPrivateRubino: false,
      disableIncomingMessages: false,
    },
    {
      id: 'u-fol',
      name: 'امیرحسین',
      username: '@amir_h',
      phone: '09120002211',
      avatarInitials: 'اه',
      avatarBg: 'bg-sky-600',
      isOnline: false,
      isFollowing: true,
      followersCount: 400,
      bio: '',
      isPrivateRubino: false,
      disableIncomingMessages: false,
    },
  ];

  const stories = [
    createTimedStory({
      id: 'st-text-all',
      authorId: 'u-all',
      authorName: 'سارا رضایی',
      avatarInitials: 'سر',
      avatarBg: 'bg-rose-600',
      mediaType: 'text',
      category: 'هنر و عکاسی',
      audienceScope: 'all',
      textBgColor: TEXT_STORY_BACKGROUNDS[0].cssGradient,
      textFontId: 'gulzar',
      caption: 'یک متن الهام‌بخش',
      postedAt: '۱۰ دقیقه پیش',
      viewed: false,
    }),
    createTimedStory({
      id: 'st-tech-fol',
      authorId: 'u-fol',
      authorName: 'امیرحسین',
      avatarInitials: 'اه',
      avatarBg: 'bg-sky-600',
      mediaType: 'image',
      category: 'تکنولوژی',
      audienceScope: 'followers',
      caption: 'خبر فناوری',
      postedAt: '۱ ساعت پیش',
      viewed: false,
    }),
  ];

  assert.equal(STORY_TOPIC_CATEGORIES.includes('تکنولوژی'), true);
  assert.ok(getStoryFontCss('gulzar').includes('Gulzar'));

  const artOnly = filterStoriesByAudienceAndCategory(stories, users, {
    audience: 'all',
    category: 'هنر و عکاسی',
  });
  assert.equal(artOnly.length, 1);
  assert.equal(artOnly[0].id, 'st-text-all');

  const techFollowersOnly = filterStoriesByAudienceAndCategory(stories, users, {
    audience: 'followers',
    category: 'تکنولوژی',
  });
  assert.equal(techFollowersOnly.length, 1);
  assert.equal(techFollowersOnly[0].id, 'st-tech-fol');
});

