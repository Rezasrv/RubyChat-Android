import test from 'node:test';
import assert from 'node:assert/strict';
import type { Chat, GlobalBroadcastItem, OwnerMiniApp } from '../types/rubika';
import {
  BUILTIN_SYSTEM_DESKTOP_APPS,
  compareSemver,
  computeRealChannelAnalytics,
  DEFAULT_ADMIN_PERMISSIONS,
  deleteOwnerApp,
  filterOwnerApps,
  getLatestAppUpdateBroadcast,
  getUnreadBroadcastsCount,
  markAppVersionDownloaded,
  markAppVersionInstalled,
  mergeAdminPermissions,
  mergeDesktopAppsWithDefaults,
  prependBroadcastItem,
  readDownloadedAppVersion,
  readInstalledAppVersion,
  resolveEffectiveInstalledVersion,
  type StorageLike,
  upsertOwnerApp,
} from './ownerAppsLogic';

const SAMPLE_APP_1: OwnerMiniApp = {
  id: 'app-calc',
  title: 'ماشین‌حساب مهندسی',
  description: 'محاسبات دقیق و تبدیل سریع',
  category: 'ابزارها',
  iconKey: 'calculator',
  accentGradient: 'from-sky-500 to-indigo-600',
  launchType: 'builtin_calculator',
  isPinned: true,
  createdBy: '@Reza',
  createdAtMs: 1000,
  createdAtLabel: 'امروز',
};

const SAMPLE_APP_2: OwnerMiniApp = {
  id: 'app-notes',
  title: 'دفترچه یادداشت رمزدار',
  description: 'ذخیره یادداشت‌های سریع',
  category: 'بهره‌وری',
  iconKey: 'notebook',
  accentGradient: 'from-teal-500 to-emerald-600',
  launchType: 'builtin_notes',
  isPinned: false,
  createdBy: '@Reza',
  createdAtMs: 2000,
  createdAtLabel: 'امروز',
};

test('upsertOwnerApp, deleteOwnerApp, and filterOwnerApps manage Owner mini-apps cleanly', () => {
  let list = upsertOwnerApp([], SAMPLE_APP_1);
  list = upsertOwnerApp(list, SAMPLE_APP_2);
  assert.equal(list.length, 2);

  // Update existing app
  list = upsertOwnerApp(list, { ...SAMPLE_APP_1, title: 'ماشین‌حساب پیشرفته' });
  assert.equal(list.length, 2);
  assert.equal(list.find((a) => a.id === 'app-calc')?.title, 'ماشین‌حساب پیشرفته');

  // Filter pinned & search
  assert.equal(filterOwnerApps(list, 'pinned').length, 1);
  assert.equal(filterOwnerApps(list, 'all', 'یادداشت').length, 1);
  assert.equal(filterOwnerApps(list, 'category', '', 'بهره‌وری').length, 1);

  // Delete
  list = deleteOwnerApp(list, 'app-calc');
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'app-notes');
});

test('mergeDesktopAppsWithDefaults strips legacy ChatGPT, Gemini, and Web Browser apps and keeps owner apps sorted', () => {
  assert.equal(BUILTIN_SYSTEM_DESKTOP_APPS.length, 0);
  const merged = mergeDesktopAppsWithDefaults([
    SAMPLE_APP_1,
    {
      ...SAMPLE_APP_1,
      id: 'sys-app-chatgpt',
      title: 'ChatGPT',
      launchType: 'builtin_chatgpt',
    },
    {
      ...SAMPLE_APP_1,
      id: 'sys-app-gemini',
      title: 'Gemini',
      launchType: 'builtin_gemini',
    },
    {
      ...SAMPLE_APP_1,
      id: 'sys-app-browser',
      title: 'مرورگر وب',
      launchType: 'builtin_browser',
    },
    SAMPLE_APP_2,
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'app-notes');
  assert.equal(merged[1].id, 'app-calc');
});

test('broadcast unread counter, semver comparison, and 2-step download/install persistence work accurately', () => {
  const b1: GlobalBroadcastItem = {
    id: 'bc-1',
    kind: 'announcement',
    title: 'اطلاعیه سرور',
    body: 'سرورهای روبی‌چت ارتقا یافتند.',
    authorName: 'Reza',
    authorHandle: '@Reza',
    createdAtMs: 1000,
    createdAtLabel: '۱۰:۰۰',
  };
  const b2: GlobalBroadcastItem = {
    id: 'bc-2',
    kind: 'app_update',
    title: 'نسخه جدید ۸.۱.۰ منتشر شد',
    body: 'بهبود سرعت و امنیت پیام‌رسان',
    version: '8.1.0',
    authorName: 'Reza',
    authorHandle: '@Reza',
    createdAtMs: 2000,
    createdAtLabel: '۱۰:۱۵',
  };

  const list = prependBroadcastItem(prependBroadcastItem([], b1), b2);
  assert.equal(list[0].id, 'bc-2');
  assert.equal(getUnreadBroadcastsCount(list, []), 2);
  assert.equal(getUnreadBroadcastsCount(list, ['bc-1']), 1);
  assert.equal(getUnreadBroadcastsCount(list, ['bc-1', 'bc-2']), 0);

  assert.equal(compareSemver('8.1.0', '8.0.0'), 1);
  assert.equal(compareSemver('8.0.0', '8.0.0'), 0);
  assert.equal(compareSemver('7.9.9', '8.0.0'), -1);

  assert.equal(getLatestAppUpdateBroadcast(list, '8.0.0')?.version, '8.1.0');
  assert.equal(getLatestAppUpdateBroadcast(list, '8.1.0'), null);

  // 2-step download -> install persistence
  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };

  assert.equal(resolveEffectiveInstalledVersion('8.0.0', mockStorage), '8.0.0');
  assert.equal(readDownloadedAppVersion(mockStorage), null);

  // Step 1: Download version 8.1.0 (installed remains 8.0.0)
  markAppVersionDownloaded('8.1.0', mockStorage);
  assert.equal(readDownloadedAppVersion(mockStorage), '8.1.0');
  assert.equal(readInstalledAppVersion(mockStorage), null);
  assert.equal(resolveEffectiveInstalledVersion('8.0.0', mockStorage), '8.0.0');

  // Step 2: Install version 8.1.0
  markAppVersionInstalled('8.1.0', mockStorage);
  assert.equal(readInstalledAppVersion(mockStorage), '8.1.0');
  assert.equal(resolveEffectiveInstalledVersion('8.0.0', mockStorage), '8.1.0');
  assert.equal(getLatestAppUpdateBroadcast(list, resolveEffectiveInstalledVersion('8.0.0', mockStorage)), null);
});

test('mergeAdminPermissions and computeRealChannelAnalytics compute real stats without mock inflation', () => {
  const perms = mergeAdminPermissions({ addAdmins: true, sendMessages: false });
  assert.equal(perms.addAdmins, true);
  assert.equal(perms.sendMessages, false);
  assert.equal(perms.pinMessages, DEFAULT_ADMIN_PERMISSIONS.pinMessages);

  const emptyChannel: Chat = {
    id: 'ch-empty',
    title: 'کانال تازه',
    kind: 'channel',
    avatarInitials: 'کت',
    avatarBg: 'bg-sky-600',
    membersCount: 1,
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  };
  const emptyStats = computeRealChannelAnalytics(emptyChannel);
  assert.equal(emptyStats.totalViews, 0);
  assert.equal(emptyStats.totalMessages, 0);
  assert.deepEqual(emptyStats.dailyViews, []);

  const activeChannel: Chat = {
    ...emptyChannel,
    membersCount: 10,
    messages: [
      {
        id: 'm1',
        senderId: 'acc-owner',
        senderName: 'Reza',
        isMe: true,
        kind: 'text',
        text: 'پست اول',
        timestamp: '۱۲:۰۰',
        status: 'read',
        viewsCount: 8,
      },
    ],
  };
  const activeStats = computeRealChannelAnalytics(activeChannel);
  assert.equal(activeStats.totalViews, 8);
  assert.equal(activeStats.avgViewsPerPost, 8);
  assert.equal(activeStats.dailyViews.length, 1);
});

