import test from 'node:test';
import assert from 'node:assert/strict';
import type { CacheBucket } from '../types/rubika';
import {
  AUTO_CLEANUP_MIN_AGE_DAYS,
  calculateStorageSummary,
  clearAllCacheBuckets,
  clearCacheByCategory,
  clearOldMediaCaches,
  clearSingleCacheBucket,
  findOldMediaCaches,
  formatStorageSizeFa,
} from './storageLogic';

const MOCK_BUCKETS: CacheBucket[] = [
  {
    id: 'b-img-1',
    category: 'images',
    title: 'کش تصاویر گفتگوها',
    description: 'تصاویر ذخیره شده چت‌ها',
    sizeMb: 112.5,
    filesCount: 210,
  },
  {
    id: 'b-img-2',
    category: 'images',
    title: 'کش تصاویر روبینو',
    description: 'پیش‌نمایش پست‌ها',
    sizeMb: 48.2,
    filesCount: 95,
  },
  {
    id: 'b-vid-1',
    category: 'videos',
    title: 'کش ویدیوها و استوری‌ها',
    description: 'ویدیوهای کوتاه',
    sizeMb: 320.4,
    filesCount: 28,
  },
  {
    id: 'b-doc-1',
    category: 'audio_docs',
    title: 'پیام‌های صوتی و اسناد',
    description: 'ویس‌ها و فایل‌ها',
    sizeMb: 36.0,
    filesCount: 64,
  },
];

test('calculateStorageSummary aggregates images, videos, and audioDocs cleanly', () => {
  const summary = calculateStorageSummary(MOCK_BUCKETS);
  assert.equal(summary.imagesMb, 160.7);
  assert.equal(summary.videosMb, 320.4);
  assert.equal(summary.audioDocsMb, 36);
  assert.equal(summary.totalUsedMb, 517.1);
});

test('clearCacheByCategory clears only images or only videos selectively', () => {
  const imgCleared = clearCacheByCategory(MOCK_BUCKETS, 'images');
  assert.equal(imgCleared.freedMb, 160.7);
  assert.equal(imgCleared.freedFiles, 305);

  const afterImg = calculateStorageSummary(imgCleared.buckets);
  assert.equal(afterImg.imagesMb, 0);
  assert.equal(afterImg.videosMb, 320.4);

  const vidCleared = clearCacheByCategory(imgCleared.buckets, 'videos');
  assert.equal(vidCleared.freedMb, 320.4);
  const afterVid = calculateStorageSummary(vidCleared.buckets);
  assert.equal(afterVid.videosMb, 0);
  assert.equal(afterVid.audioDocsMb, 36);
});

test('clearSingleCacheBucket and clearAllCacheBuckets free expected space', () => {
  const single = clearSingleCacheBucket(MOCK_BUCKETS, 'b-img-1');
  assert.equal(single.freedMb, 112.5);
  assert.equal(calculateStorageSummary(single.buckets).imagesMb, 48.2);

  const all = clearAllCacheBuckets(MOCK_BUCKETS);
  assert.equal(all.freedMb, 517.1);
  assert.equal(calculateStorageSummary(all.buckets).totalUsedMb, 0);
});

test('formatStorageSizeFa formats MB and GB with Persian numerals', () => {
  assert.equal(formatStorageSizeFa(0), '۰ مگابایت');
  assert.equal(formatStorageSizeFa(148.5), '۱۴۸.۵ مگابایت');
  assert.equal(formatStorageSizeFa(2048), '۲ گیگابایت');
});

test('findOldMediaCaches and clearOldMediaCaches detect and delete only media older than 30 days', () => {
  const mixedBuckets: CacheBucket[] = [
    { ...MOCK_BUCKETS[0], ageDays: 10 },
    { ...MOCK_BUCKETS[1], ageDays: 42 },
    { ...MOCK_BUCKETS[2], ageDays: 30 },
    { ...MOCK_BUCKETS[3], ageDays: 55 },
  ];

  assert.equal(AUTO_CLEANUP_MIN_AGE_DAYS, 30);
  const old = findOldMediaCaches(mixedBuckets);
  assert.deepEqual(
    old.map((b) => b.id),
    ['b-img-2', 'b-doc-1']
  );

  const cleaned = clearOldMediaCaches(mixedBuckets);
  assert.equal(cleaned.cleanedCount, 2);
  assert.equal(cleaned.freedFiles, 159);
  assert.equal(cleaned.freedMb, 84.2);

  // Recent and exactly 30-day buckets remain intact
  assert.equal(cleaned.buckets[0].sizeMb, 112.5);
  assert.equal(cleaned.buckets[2].sizeMb, 320.4);
  assert.equal(findOldMediaCaches(cleaned.buckets).length, 0);
});

import type { PersonalFileItem } from '../types/rubika';
import {
  clearPersonalFilesByCategory,
  deletePersonalFileById,
  filterAndSortPersonalFiles,
} from './storageLogic';

const MOCK_FILES: PersonalFileItem[] = [
  {
    id: 'f1',
    name: 'video_large.mp4',
    category: 'video',
    sizeMb: 240,
    createdAtMs: 1000,
    dateLabel: 'قدیمی',
    sourceChatTitle: 'کانال',
    extension: 'MP4',
  },
  {
    id: 'f2',
    name: 'spec_doc.pdf',
    category: 'document',
    sizeMb: 12,
    createdAtMs: 3000,
    dateLabel: 'جدید',
    sourceChatTitle: 'سارا',
    extension: 'PDF',
  },
  {
    id: 'f3',
    name: 'video_small.mp4',
    category: 'video',
    sizeMb: 45,
    createdAtMs: 2000,
    dateLabel: 'میانه',
    sourceChatTitle: 'گروه',
    extension: 'MP4',
  },
];

test('filterAndSortPersonalFiles sorts by size or date and filters by category/query', () => {
  const bySizeDesc = filterAndSortPersonalFiles(MOCK_FILES, { sortBy: 'size_desc' });
  assert.deepEqual(bySizeDesc.map((f) => f.id), ['f1', 'f3', 'f2']);

  const byDateDesc = filterAndSortPersonalFiles(MOCK_FILES, { sortBy: 'date_desc' });
  assert.deepEqual(byDateDesc.map((f) => f.id), ['f2', 'f3', 'f1']);

  const docsOnly = filterAndSortPersonalFiles(MOCK_FILES, { category: 'document' });
  assert.deepEqual(docsOnly.map((f) => f.id), ['f2']);

  const deleted = deletePersonalFileById(MOCK_FILES, 'f1');
  assert.equal(deleted.files.length, 2);
  assert.equal(deleted.deletedFile?.id, 'f1');

  const clearedVideos = clearPersonalFilesByCategory(MOCK_FILES, 'video');
  assert.equal(clearedVideos.removedCount, 2);
  assert.equal(clearedVideos.freedMb, 285);
  assert.equal(clearedVideos.files.length, 1);
});

