import type {
  ChannelGroupAdminPermissions,
  Chat,
  DailyViewStat,
  GlobalBroadcastItem,
  OwnerAppCategory,
  OwnerMiniApp,
} from '../types/rubika';

export const DEFAULT_ADMIN_PERMISSIONS: ChannelGroupAdminPermissions = {
  editInfo: true,
  sendMessages: true,
  editOthersMessages: false,
  deleteOthersMessages: true,
  inviteViaLink: true,
  addUsers: true,
  viewMembers: true,
  viewAdmins: true,
  pinMessages: true,
  addAdmins: false,
};

export function mergeAdminPermissions(
  existing?: Partial<ChannelGroupAdminPermissions>
): ChannelGroupAdminPermissions {
  return {
    ...DEFAULT_ADMIN_PERMISSIONS,
    ...(existing ?? {}),
  };
}

export const CURATED_CHANNEL_REACTION_EMOJIS = [
  '❤️',
  '👍',
  '👎',
  '🔥',
  '👏',
  '🤩',
  '😂',
  '😮',
  '😢',
  '💯',
  '🙏',
  '🎉',
] as const;

export function computeRealChannelAnalytics(chat: Chat): {
  totalViews: number;
  avgViewsPerPost: number;
  totalMessages: number;
  membersCount: number;
  engagementRatePct: number;
  dailyViews: DailyViewStat[];
} {
  const totalMessages = chat.messages.length;
  const membersCount = Math.max(chat.membersCount ?? chat.members?.length ?? 0, 0);
  const existingDaily = (chat.dailyViews ?? []).filter((d) => d && typeof d.views === 'number');

  const viewsFromMessages = chat.messages.reduce(
    (sum, m) => sum + (typeof m.viewsCount === 'number' ? m.viewsCount : 0),
    0
  );
  const reactionsFromMessages = chat.messages.reduce(
    (sum, m) =>
      sum + (m.reactions?.reduce((rSum, r) => rSum + (r.count || 0), 0) ?? 0),
    0
  );

  const totalViews =
    existingDaily.length > 0
      ? Math.max(
          viewsFromMessages,
          existingDaily.reduce((s, d) => s + d.views, 0)
        )
      : viewsFromMessages;

  const dailyViews: DailyViewStat[] =
    existingDaily.length > 0
      ? existingDaily
      : totalMessages > 0
        ? [
            {
              day: 'امروز',
              views: viewsFromMessages,
            },
          ]
        : [];

  const avgViewsPerPost = totalMessages > 0 ? Math.round(totalViews / totalMessages) : 0;
  const engagementRatePct =
    membersCount > 0 && totalMessages > 0
      ? Math.min(
          100,
          Math.round(((viewsFromMessages + reactionsFromMessages * 3) / (membersCount * totalMessages)) * 1000) / 10
        )
      : 0;

  return {
    totalViews,
    avgViewsPerPost,
    totalMessages,
    membersCount,
    engagementRatePct,
    dailyViews,
  };
}

export function upsertOwnerApp(apps: OwnerMiniApp[], app: OwnerMiniApp): OwnerMiniApp[] {
  const idx = apps.findIndex((a) => a.id === app.id);
  if (idx === -1) return [app, ...apps];
  const next = [...apps];
  next[idx] = app;
  return next;
}

export function deleteOwnerApp(apps: OwnerMiniApp[], appId: string): OwnerMiniApp[] {
  return apps.filter((a) => a.id !== appId);
}

export function filterOwnerApps(
  apps: OwnerMiniApp[],
  tab: 'home' | 'pinned' | 'all' | 'category',
  query = '',
  categoryFilter: OwnerAppCategory | 'همه' = 'همه'
): OwnerMiniApp[] {
  const q = query.trim().toLowerCase();
  return apps.filter((app) => {
    if (tab === 'pinned' && !app.isPinned) return false;
    if (tab === 'category' && categoryFilter !== 'همه' && app.category !== categoryFilter) {
      return false;
    }
    if (!q) return true;
    return (
      app.title.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q)
    );
  });
}

export function prependBroadcastItem(
  broadcasts: GlobalBroadcastItem[],
  item: GlobalBroadcastItem
): GlobalBroadcastItem[] {
  const withoutDup = broadcasts.filter((b) => b.id !== item.id);
  return [item, ...withoutDup].sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function getUnreadBroadcastsCount(
  broadcasts: GlobalBroadcastItem[],
  seenIds: string[]
): number {
  const seen = new Set(seenIds);
  return broadcasts.filter((b) => !seen.has(b.id)).length;
}

export function compareSemver(aRaw = '0.0.0', bRaw = '0.0.0'): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((part) => {
        const n = parseInt(part.replace(/[^\d]/g, ''), 10);
        return Number.isNaN(n) ? 0 : n;
      });
  const a = parse(aRaw);
  const b = parse(bRaw);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i += 1) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av > bv) return 1;
    if (av < bv) return -1;
  }
  return 0;
}

export function getLatestAppUpdateBroadcast(
  broadcasts: GlobalBroadcastItem[],
  installedVersion = '8.0.0'
): GlobalBroadcastItem | null {
  const updates = broadcasts
    .filter((b) => b.kind === 'app_update' && Boolean(b.version))
    .sort((a, b) => compareSemver(b.version ?? '0.0.0', a.version ?? '0.0.0'));
  const latest = updates[0];
  if (!latest?.version) return null;
  return compareSemver(latest.version, installedVersion) > 0 ? latest : null;
}

export const BUILTIN_SYSTEM_DESKTOP_APPS: OwnerMiniApp[] = [];

const REMOVED_SYSTEM_APP_IDS = new Set([
  'sys-app-chatgpt',
  'sys-app-gemini',
  'sys-app-browser',
]);

const REMOVED_LAUNCH_TYPES = new Set([
  'builtin_chatgpt',
  'builtin_gemini',
  'builtin_browser',
]);

export function mergeDesktopAppsWithDefaults(apps: OwnerMiniApp[]): OwnerMiniApp[] {
  const byId = new Map<string, OwnerMiniApp>();
  for (const app of apps) {
    if (REMOVED_SYSTEM_APP_IDS.has(app.id) || REMOVED_LAUNCH_TYPES.has(app.launchType)) {
      continue;
    }
    byId.set(app.id, app);
  }
  const merged = Array.from(byId.values());
  return merged.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export const RUBICHAT_DOWNLOADED_VERSION_KEY = 'rubichat_downloaded_version_v1';
export const RUBICHAT_INSTALLED_VERSION_KEY = 'rubichat_installed_version_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getSafeStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function readDownloadedAppVersion(storage?: StorageLike | null): string | null {
  const s = getSafeStorage(storage);
  if (!s) return null;
  const val = s.getItem(RUBICHAT_DOWNLOADED_VERSION_KEY)?.trim();
  return val || null;
}

export function markAppVersionDownloaded(version: string, storage?: StorageLike | null): string {
  const clean = version.trim();
  const s = getSafeStorage(storage);
  if (s && clean) {
    s.setItem(RUBICHAT_DOWNLOADED_VERSION_KEY, clean);
  }
  return clean;
}

export function readInstalledAppVersion(storage?: StorageLike | null): string | null {
  const s = getSafeStorage(storage);
  if (!s) return null;
  const val = s.getItem(RUBICHAT_INSTALLED_VERSION_KEY)?.trim();
  return val || null;
}

export function markAppVersionInstalled(version: string, storage?: StorageLike | null): string {
  const clean = version.trim() || '8.0.0';
  const s = getSafeStorage(storage);
  if (s) {
    s.setItem(RUBICHAT_INSTALLED_VERSION_KEY, clean);
    s.setItem(RUBICHAT_DOWNLOADED_VERSION_KEY, clean);
  }
  return clean;
}

export function resolveEffectiveInstalledVersion(
  profileVersion?: string,
  storage?: StorageLike | null
): string {
  const cleanProfile = (profileVersion || '').trim() || '8.0.0';
  const storedInstalled = readInstalledAppVersion(storage);
  if (!storedInstalled) return cleanProfile;
  return compareSemver(storedInstalled, cleanProfile) >= 0 ? storedInstalled : cleanProfile;
}

