import type { CacheBucket, CacheMediaCategory, StorageCacheSummary } from '../types/rubika';
import { toPersianDigits } from './chatLogic';

export const DEFAULT_DEVICE_QUOTA_MB = 2048;

export function calculateStorageSummary(
  buckets: CacheBucket[],
  deviceQuotaMb: number = DEFAULT_DEVICE_QUOTA_MB
): StorageCacheSummary {
  let imagesMb = 0;
  let videosMb = 0;
  let audioDocsMb = 0;

  for (const b of buckets) {
    if (b.category === 'images') imagesMb += b.sizeMb;
    else if (b.category === 'videos') videosMb += b.sizeMb;
    else audioDocsMb += b.sizeMb;
  }

  imagesMb = Math.round(imagesMb * 10) / 10;
  videosMb = Math.round(videosMb * 10) / 10;
  audioDocsMb = Math.round(audioDocsMb * 10) / 10;
  const totalUsedMb = Math.round((imagesMb + videosMb + audioDocsMb) * 10) / 10;

  return {
    imagesMb,
    videosMb,
    audioDocsMb,
    totalUsedMb,
    deviceQuotaMb,
  };
}

export function clearCacheByCategory(
  buckets: CacheBucket[],
  category: CacheMediaCategory
): { buckets: CacheBucket[]; freedMb: number; freedFiles: number } {
  let freedMb = 0;
  let freedFiles = 0;

  const nextBuckets = buckets.map((bucket) => {
    if (bucket.category !== category) return bucket;
    freedMb += bucket.sizeMb;
    freedFiles += bucket.filesCount;
    return {
      ...bucket,
      sizeMb: 0,
      filesCount: 0,
    };
  });

  return {
    buckets: nextBuckets,
    freedMb: Math.round(freedMb * 10) / 10,
    freedFiles,
  };
}

export function clearSingleCacheBucket(
  buckets: CacheBucket[],
  bucketId: string
): { buckets: CacheBucket[]; freedMb: number; freedFiles: number } {
  let freedMb = 0;
  let freedFiles = 0;

  const nextBuckets = buckets.map((bucket) => {
    if (bucket.id !== bucketId) return bucket;
    freedMb += bucket.sizeMb;
    freedFiles += bucket.filesCount;
    return {
      ...bucket,
      sizeMb: 0,
      filesCount: 0,
    };
  });

  return {
    buckets: nextBuckets,
    freedMb: Math.round(freedMb * 10) / 10,
    freedFiles,
  };
}

export function clearAllCacheBuckets(buckets: CacheBucket[]): {
  buckets: CacheBucket[];
  freedMb: number;
  freedFiles: number;
} {
  let freedMb = 0;
  let freedFiles = 0;
  const nextBuckets = buckets.map((b) => {
    freedMb += b.sizeMb;
    freedFiles += b.filesCount;
    return { ...b, sizeMb: 0, filesCount: 0 };
  });
  return {
    buckets: nextBuckets,
    freedMb: Math.round(freedMb * 10) / 10,
    freedFiles,
  };
}

export const AUTO_CLEANUP_MIN_AGE_DAYS = 30;

export function findOldMediaCaches(
  buckets: CacheBucket[],
  minAgeDays: number = AUTO_CLEANUP_MIN_AGE_DAYS
): CacheBucket[] {
  return buckets.filter(
    (b) =>
      typeof b.ageDays === 'number' &&
      b.ageDays > minAgeDays &&
      (b.sizeMb > 0 || b.filesCount > 0)
  );
}

export function clearOldMediaCaches(
  buckets: CacheBucket[],
  minAgeDays: number = AUTO_CLEANUP_MIN_AGE_DAYS
): {
  buckets: CacheBucket[];
  freedMb: number;
  freedFiles: number;
  cleanedCount: number;
} {
  let freedMb = 0;
  let freedFiles = 0;
  let cleanedCount = 0;

  const nextBuckets = buckets.map((bucket) => {
    const isOld =
      typeof bucket.ageDays === 'number' &&
      bucket.ageDays > minAgeDays &&
      (bucket.sizeMb > 0 || bucket.filesCount > 0);
    if (!isOld) return bucket;
    freedMb += bucket.sizeMb;
    freedFiles += bucket.filesCount;
    cleanedCount += 1;
    return {
      ...bucket,
      sizeMb: 0,
      filesCount: 0,
    };
  });

  return {
    buckets: nextBuckets,
    freedMb: Math.round(freedMb * 10) / 10,
    freedFiles,
    cleanedCount,
  };
}

export function formatStorageSizeFa(sizeMb: number): string {
  const clean = Math.max(0, Math.round(sizeMb * 10) / 10);
  if (clean >= 1024) {
    const gb = (clean / 1024).toFixed(2).replace(/\.00$/, '');
    return `${toPersianDigits(gb)} گیگابایت`;
  }
  return `${toPersianDigits(clean.toFixed(1).replace(/\.0$/, ''))} مگابایت`;
}

import type { PersonalFileCategory, PersonalFileItem } from '../types/rubika';

export type PersonalFileSortBy = 'size_desc' | 'size_asc' | 'date_desc' | 'date_asc';

export function filterAndSortPersonalFiles(
  files: PersonalFileItem[],
  options: {
    category?: PersonalFileCategory | 'all';
    sortBy?: PersonalFileSortBy;
    query?: string;
  } = {}
): PersonalFileItem[] {
  const { category = 'all', sortBy = 'date_desc', query = '' } = options;
  const q = query.trim().toLowerCase();

  const filtered = files.filter((file) => {
    if (category !== 'all' && file.category !== category) return false;
    if (!q) return true;
    return (
      file.name.toLowerCase().includes(q) ||
      file.sourceChatTitle.toLowerCase().includes(q) ||
      file.extension.toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'size_desc') return b.sizeMb - a.sizeMb;
    if (sortBy === 'size_asc') return a.sizeMb - b.sizeMb;
    if (sortBy === 'date_asc') return a.createdAtMs - b.createdAtMs;
    return b.createdAtMs - a.createdAtMs;
  });
}

export function deletePersonalFileById(
  files: PersonalFileItem[],
  fileId: string
): { files: PersonalFileItem[]; deletedFile?: PersonalFileItem } {
  const target = files.find((f) => f.id === fileId);
  if (!target) return { files };
  return {
    files: files.filter((f) => f.id !== fileId),
    deletedFile: target,
  };
}

export function clearPersonalFilesByCategory(
  files: PersonalFileItem[],
  category: PersonalFileCategory | 'all'
): { files: PersonalFileItem[]; removedCount: number; freedMb: number } {
  let removedCount = 0;
  let freedMb = 0;
  const next = files.filter((file) => {
    const match = category === 'all' || file.category === category;
    if (match) {
      removedCount += 1;
      freedMb += file.sizeMb;
      return false;
    }
    return true;
  });
  return {
    files: next,
    removedCount,
    freedMb: Math.round(freedMb * 10) / 10,
  };
}

