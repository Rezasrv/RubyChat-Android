import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_CALLS,
  INITIAL_DIRECTORY_USERS,
  INITIAL_REPORTS,
  INITIAL_RUBINO_POSTS,
  INITIAL_STORIES,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_VITRIN_ITEMS,
} from '../data/seedData';
import type { RubinoPost, VitrinMediaItem } from '../types/rubika';
import {
  extractHashtags,
  filterVitrinItems,
  formatCompactViewsFa,
  MIN_VITRIN_VIEWS,
  syncRubinoPostsToVitrin,
} from './vitrinLogic';

const SAMPLE_VITRIN_ITEMS: VitrinMediaItem[] = [
  {
    id: 'v-top-1',
    title: 'قله دماوند در مه صبحگاهی',
    authorName: 'الهام کاظمی',
    authorHandle: '@elham_nature',
    category: 'برترین‌ها',
    mediaType: 'image',
    thumbnailUrl: '/media/damavand.jpg',
    viewsCount: 4200,
    likesCount: 950,
    commentsCount: 42,
    caption: 'طلوع آفتاب بر فراز دماوند #طبیعت_ایران',
    hashtags: ['#طبیعت_ایران', '#دماوند'],
    createdAt: '۱ ساعت پیش',
  },
  {
    id: 'v-shop-1',
    title: 'ست قهوه دمی دست‌ساز',
    authorName: 'کافه فیروزه',
    authorHandle: '@firoozeh_isfahan',
    category: 'فروشگاه',
    mediaType: 'image',
    thumbnailUrl: '/media/cafe.jpg',
    viewsCount: 2800,
    likesCount: 620,
    commentsCount: 19,
    caption: 'مجموعه جدید ظروف سفالی #فروشگاه',
    hashtags: ['#فروشگاه', '#اصفهان'],
    createdAt: '۳ ساعت پیش',
  },
];

const SAMPLE_RUBINO_POST: RubinoPost = {
  id: 'post-base',
  authorName: 'کاربر آزمایشی',
  authorHandle: '@user_one',
  avatarInitials: 'کا',
  avatarBg: 'bg-slate-900',
  category: 'عکاسی',
  location: 'تهران',
  imageUrl: '/media/sample.jpg',
  caption: 'پست واقعی برای بررسی ویترین',
  likesCount: 40,
  likedByMe: false,
  savedByMe: false,
  createdAt: 'الان',
  comments: [],
};

test('initial seed stories, rubino posts, vitrin and demo data are completely empty', () => {
  assert.deepEqual(INITIAL_STORIES, []);
  assert.deepEqual(INITIAL_VITRIN_ITEMS, []);
  assert.deepEqual(INITIAL_RUBINO_POSTS, []);
  assert.deepEqual(INITIAL_DIRECTORY_USERS, []);
  assert.deepEqual(INITIAL_CALLS, []);
  assert.deepEqual(INITIAL_REPORTS, []);
  assert.deepEqual(INITIAL_SUPPORT_TICKETS, []);
  assert.deepEqual(INITIAL_TRANSACTIONS, []);
});

test('filterVitrinItems includes ONLY items with >= 1000 views and filters by category, hashtag & query', () => {
  assert.equal(MIN_VITRIN_VIEWS, 1000);
  const lowViewsSample: VitrinMediaItem = {
    ...SAMPLE_VITRIN_ITEMS[0],
    id: 'low-view-sample',
    viewsCount: 620,
  };
  const top = filterVitrinItems([...SAMPLE_VITRIN_ITEMS, lowViewsSample], 'برترین‌ها');
  assert.equal(top.length, 2);
  assert.ok(top.every((item) => item.viewsCount >= 1000));
  assert.equal(top.some((item) => item.id === 'low-view-sample'), false);

  const shop = filterVitrinItems(SAMPLE_VITRIN_ITEMS, 'فروشگاه');
  assert.equal(shop.length, 1);
  assert.ok(shop.every((item) => item.category === 'فروشگاه' && item.viewsCount >= 1000));

  const searched = filterVitrinItems(SAMPLE_VITRIN_ITEMS, 'برترین‌ها', 'دماوند');
  assert.ok(searched.some((item) => item.id === 'v-top-1'));

  const tagged = filterVitrinItems(SAMPLE_VITRIN_ITEMS, 'برترین‌ها', '', '#فروشگاه');
  assert.equal(tagged.length, 1);
});

test('extractHashtags extracts unique Persian and English hashtags', () => {
  const tags = extractHashtags('غروب زیبای #طبیعت_ایران در #دماوند و #Nature #طبیعت_ایران');
  assert.deepEqual(tags, ['#طبیعت_ایران', '#دماوند', '#Nature']);
});

test('syncRubinoPostsToVitrin promotes Rubino posts with >= 1000 views and ignores low-view posts', () => {
  const posts = [
    {
      ...SAMPLE_RUBINO_POST,
      id: 'post-viral',
      viewsCount: 2400,
      hashtags: ['#ویژه', '#ایران'],
    },
    {
      ...SAMPLE_RUBINO_POST,
      id: 'post-low',
      viewsCount: 350,
      likesCount: 5,
    },
  ];
  const synced = syncRubinoPostsToVitrin(posts, []);
  assert.equal(synced.length, 1);
  assert.equal(synced[0]?.id, 'vit-post-post-viral');
  assert.deepEqual(synced[0]?.hashtags, ['#ویژه', '#ایران']);
});

test('formatCompactViewsFa formats numbers cleanly in Persian', () => {
  assert.equal(formatCompactViewsFa(14250), '۱۴.۳K');
  assert.equal(formatCompactViewsFa(1200000), '۱.۲M');
});

