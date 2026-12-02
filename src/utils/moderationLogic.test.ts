import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blockAdminSuspiciousMemberOrMessage,
  broadcastToOfficialChannels,
  buildContactJoinNotification,
  buildOwnerAnalyticsData,
  buildOwnerModerationItems,
  buildUserActivityHistory,
  buildUserAuditConversations,
  classifyViolationCategory,
  createModerationReport,
  enrollInOfficialChannels,
  filterOwnerModerationItems,
  FREE_MAX_ACCOUNTS,
  generateUnique2FACode,
  getLoginLockoutRemainingMs,
  getMaxAllowedAccounts,
  isAppOwner,
  isPhoneAlreadyRegistered,
  isSelfDeletedAccount,
  isUserCurrentlyBanned,
  issueAccountDeletionSupportCode,
  LOGIN_MAX_FAILURES,
  loginExistingAccount,
  logoutAccountFromList,
  logoutSessionPreserveData,
  MAX_ACCOUNTS,
  normalizeUsername,
   permanentlyTerminateAccount,
  PREMIUM_MAX_ACCOUNTS,
  recordLoginFailure,
  recoverAccountTwoFactorPin,
  registerNewAccount,
  RESERVED_CREATOR_HANDLES,
  resolveModerationReport,
  scanChatForSuspiciousItems,
  searchUsersForOwnerBlueKey,
  toggleUserPremiumAccess,
  validateIranianMobileNumber,
  validateProfileUsername,
  verifyAndSelfDeleteAccount,
  verifyTwoFactorCode,
} from './moderationLogic';
import type {
  AppAccount,
  Chat,
  DirectoryUser,
  ModerationReport,
  TerminatedAccountRecord,
} from '../types/rubika';

const baseAccounts: AppAccount[] = [
  {
    id: 'acc-1',
    name: 'آرش محمدی',
    username: '@arash_mohammadi',
    phone: '09123456789',
    password: 'secret123',
    twoFactorEnabled: true,
    twoFactorPin: '2468',
    bio: 'طراح محصول',
    avatarInitials: 'آم',
    avatarBg: 'bg-teal-600',
    followersCount: 420,
    followingCount: 185,
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
];

const baseUsers: DirectoryUser[] = [
  {
    id: 'u-spam',
    name: 'کاربر تبلیغاتی',
    username: '@spam_bot_ir',
    phone: '09350001122',
    avatarInitials: 'کت',
    avatarBg: 'bg-rose-600',
    isOnline: true,
    isFollowing: false,
    followersCount: 12,
    bio: '',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
];

test('normalizeUsername enforces lowercase @handle', () => {
  assert.equal(normalizeUsername('Ali_Dev'), '@ali_dev');
  assert.equal(normalizeUsername('@Sara_99'), '@sara_99');
});

test('registerNewAccount enforces 3-account free cap and unlocks 6 accounts with Premium', () => {
  assert.equal(FREE_MAX_ACCOUNTS, 3);
  assert.equal(PREMIUM_MAX_ACCOUNTS, 6);
  assert.equal(MAX_ACCOUNTS, 6);
  assert.equal(getMaxAllowedAccounts(baseAccounts), 3);
  assert.equal(getMaxAllowedAccounts(baseAccounts, true), 6);

  const badPhone = registerNewAccount(baseAccounts, baseUsers, {
    name: 'مریم کاظمی',
    username: 'maryam_k',
    phone: '12345',
    password: 'password1',
    twoFactorEnabled: true,
    twoFactorPin: '1357',
  });
  assert.equal(badPhone.ok, false);

  const okRes = registerNewAccount(baseAccounts, baseUsers, {
    name: 'مریم کاظمی',
    username: 'maryam_k',
    phone: '09351112233',
    password: 'password1',
    twoFactorEnabled: true,
    twoFactorPin: '1357',
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.accounts.length, 2);
  assert.ok(okRes.matchedContactAlert?.includes('ساخته شد'));

  const third = registerNewAccount(okRes.accounts, baseUsers, {
    name: 'کاربر سوم',
    username: 'user_num_3',
    phone: '09121112203',
    password: 'password3',
    twoFactorEnabled: false,
    twoFactorPin: '',
  });
  assert.equal(third.ok, true);
  assert.equal(third.accounts.length, FREE_MAX_ACCOUNTS);

  // 4th account blocked on free plan
  const fourthFree = registerNewAccount(third.accounts, baseUsers, {
    name: 'کاربر چهارم',
    username: 'user_num_4',
    phone: '09121112204',
    password: 'password4',
    twoFactorEnabled: false,
    twoFactorPin: '',
  });
  assert.equal(fourthFree.ok, false);
  assert.ok(fourthFree.error?.includes('پریمیوم'));

  // With Premium enabled, up to 6 accounts can be created
  let premiumAccs = third.accounts.map((a, idx) => (idx === 0 ? { ...a, isPremium: true } : a));
  for (let i = 4; i <= PREMIUM_MAX_ACCOUNTS; i += 1) {
    const next = registerNewAccount(premiumAccs, baseUsers, {
      name: `کاربر ${i}`,
      username: `user_num_${i}`,
      phone: `0912111220${i}`,
      password: `password${i}`,
      twoFactorEnabled: false,
      twoFactorPin: '',
    });
    assert.equal(next.ok, true);
    premiumAccs = next.accounts;
  }
  assert.equal(premiumAccs.length, PREMIUM_MAX_ACCOUNTS);

  const overLimit = registerNewAccount(premiumAccs, baseUsers, {
    name: 'مازاد',
    username: 'user_overflow',
    phone: '09129998877',
    password: 'password7',
    twoFactorEnabled: false,
    twoFactorPin: '',
  });
  assert.equal(overLimit.ok, false);
});

test('moderation report creation and 24-hour ban resolution works deterministically', () => {
  const initialReports: ModerationReport[] = [];
  const reports = createModerationReport(initialReports, {
    targetType: 'message',
    targetId: 'm-99',
    chatId: 'c-1',
    chatTitle: 'گروه برنامه‌نویسان',
    reportedUserName: 'کاربر تبلیغاتی',
    reportedUsername: '@spam_bot_ir',
    contentPreview: 'لینک هرزنامه و تبلیغات مزاحم',
    reason: 'هرزنامه (اسپم)',
    reporterName: 'آرش محمدی',
  });
  assert.equal(reports.length, 1);
  assert.equal(reports[0].status, 'pending');

  const now = 1_700_000_000_000;
  const resolved = resolveModerationReport(
    reports,
    baseUsers,
    baseAccounts,
    reports[0].id,
    'ban_24h',
    now
  );
  assert.equal(resolved.reports[0].status, 'banned_24h');
  assert.equal(isUserCurrentlyBanned(resolved.directoryUsers[0], now + 1000), true);
  assert.equal(
    isUserCurrentlyBanned(resolved.directoryUsers[0], now + 24 * 60 * 60 * 1000 + 1),
    false
  );
});

test('verifyTwoFactorCode verifies OTP and PIN accurately', () => {
  assert.equal(verifyTwoFactorCode('482910', '482910'), true);
  assert.equal(verifyTwoFactorCode('482910', '000000'), false);
});

test('Owner Blue Key search and permanent account termination blocks future login and registration', () => {
  const suspiciousAcc: AppAccount = {
    id: 'acc-suspect',
    name: 'سعید مشکوک',
    username: '@saeed_suspect',
    phone: '09128887766',
    password: 'suspectPass1',
    twoFactorEnabled: false,
    twoFactorPin: '1234',
    bio: 'اکانت آزمایشی',
    avatarInitials: 'سم',
    avatarBg: 'bg-rose-600',
    followersCount: 10,
    followingCount: 5,
    isPrivateRubino: false,
    disableIncomingMessages: false,
  };
  const suspectChat: Chat = {
    id: 'chat-dm-suspect',
    title: 'سعید مشکوک',
    kind: 'direct',
    peerUsername: '@saeed_suspect',
    peerPhone: '09128887766',
    avatarInitials: 'سم',
    avatarBg: 'bg-rose-600',
    isOnline: true,
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  };
  const allAccounts = [...baseAccounts, suspiciousAcc];
  const terminated: TerminatedAccountRecord[] = [];

  const found = searchUsersForOwnerBlueKey(allAccounts, baseUsers, terminated, '09128887766');
  assert.equal(found.length, 1);
  assert.equal(found[0].username, '@saeed_suspect');

  const res = permanentlyTerminateAccount({
    accounts: allAccounts,
    directoryUsers: baseUsers,
    chats: [suspectChat],
    reports: [],
    terminatedAccounts: terminated,
    activeAccountId: 'acc-1',
    target: { username: '@saeed_suspect', phone: '09128887766', name: 'سعید مشکوک' },
    reason: 'این اکانت متخلف است و برای همیشه پاک شد.',
  });

  assert.equal(res.ok, true);
  assert.equal(res.accounts.length, 1); // permanently removed from accounts
  assert.equal(res.terminatedAccounts.length, 1);
  assert.equal(res.chats[0].isPermanentlyBanned, true);

  // Blocked from logging in with phone or username + password
  const loginByPhone = loginExistingAccount(
    res.accounts,
    '09128887766',
    'suspectPass1',
    res.terminatedAccounts
  );
  assert.equal(loginByPhone.ok, false);

  const loginByUsername = loginExistingAccount(
    res.accounts,
    '@saeed_suspect',
    'suspectPass1',
    res.terminatedAccounts
  );
  assert.equal(loginByUsername.ok, false);

  // Blocked from registering again with terminated phone/username
  const reRegister = registerNewAccount(
    res.accounts,
    res.directoryUsers,
    {
      name: 'سعید جدید',
      username: '@saeed_suspect',
      phone: '09128887766',
      password: 'newPassword1',
      twoFactorEnabled: false,
      twoFactorPin: '',
    },
    res.terminatedAccounts
  );
  assert.equal(reRegister.ok, false);
});

test('isAppOwner recognizes Reza and prevents Owner termination', () => {
  assert.equal(isAppOwner({ username: '@Reza', phone: '09023542281' }), true);
  assert.equal(isAppOwner({ username: 'reza' }), true);
  assert.equal(isAppOwner({ username: '@sara_design', phone: '09124457810' }), false);

  const ownerAcc: AppAccount = {
    ...baseAccounts[0],
    id: 'acc-owner',
    name: 'Reza',
    username: '@Reza',
    phone: '09023542281',
    password: 'Reza1387fmk0',
    isOwner: true,
  };
  const ownerLogin = loginExistingAccount([ownerAcc], 'Reza', 'Reza1387fmk0');
  assert.equal(ownerLogin.ok, true);
  assert.equal(ownerLogin.account?.username, '@Reza');

  const ownerPhoneLogin = loginExistingAccount([ownerAcc], '09023542281', 'Reza1387fmk0');
  assert.equal(ownerPhoneLogin.ok, true);

  const blockOwnerTerm = permanentlyTerminateAccount({
    accounts: [ownerAcc, ...baseAccounts],
    directoryUsers: baseUsers,
    chats: [],
    reports: [],
    terminatedAccounts: [],
    activeAccountId: 'acc-1',
    target: { username: 'Reza', phone: '09023542281', name: 'Reza' },
  });
  assert.equal(blockOwnerTerm.ok, false);
});

test('scanChatForSuspiciousItems and blockAdminSuspiciousMemberOrMessage detect and remove violators', () => {
  const grpChat: Chat = {
    id: 'chat-g1',
    title: 'گروه آزمایشی',
    kind: 'group',
    avatarInitials: 'گآ',
    avatarBg: 'bg-sky-600',
    membersCount: 2,
    members: [
      {
        id: 'acc-owner',
        name: 'Reza',
        username: '@Reza',
        phone: '09023542281',
        avatarInitials: 'RZ',
        avatarBg: 'bg-sky-600',
        role: 'owner',
      },
      {
        id: 'u-spam',
        name: 'کاربر تبلیغاتی',
        username: '@spam_bot_ir',
        phone: '09350001122',
        avatarInitials: 'کت',
        avatarBg: 'bg-rose-600',
        role: 'member',
      },
    ],
    removedMembers: [],
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [
      {
        id: 'm-ok',
        senderId: 'acc-owner',
        senderName: 'Reza',
        isMe: true,
        kind: 'text',
        text: 'سلام دوستان',
        timestamp: '۱۰:۰۰',
        status: 'read',
      },
      {
        id: 'm-bad',
        senderId: 'u-spam',
        senderName: 'کاربر تبلیغاتی',
        isMe: false,
        kind: 'text',
        text: 'تبلیغ فوری و لینک فیشینگ رمز کارت',
        timestamp: '۱۰:۰۵',
        status: 'delivered',
      },
    ],
  };

  const detected = scanChatForSuspiciousItems(grpChat);
  assert.equal(detected.length, 1);
  assert.equal(detected[0].messageId, 'm-bad');

  const blocked = blockAdminSuspiciousMemberOrMessage({
    chats: [grpChat],
    reports: [],
    chatId: 'chat-g1',
    targetName: 'کاربر تبلیغاتی',
    targetUsername: '@spam_bot_ir',
    messageId: 'm-bad',
    reason: detected[0].reason,
    reporterName: 'Reza',
  });

  assert.equal(blocked.chats[0].members?.length, 1);
  assert.equal(blocked.chats[0].removedMembers?.length, 1);
  assert.equal(blocked.chats[0].messages.length, 1);
  assert.equal(blocked.reports.length, 1);
});

test('buildUserAuditConversations & toggleUserPremiumAccess support multi-chat inspection and Owner Premium control', () => {
  const threads = buildUserAuditConversations(
    { username: '@sara_design', name: 'سارا رضایی' },
    [],
    [
      {
        id: 'aud-1',
        targetUsername: '@sara_design',
        peerName: 'ناشناس سیاسی',
        peerUsername: '@unknown_pol',
        peerAvatarInitials: 'نس',
        peerAvatarBg: 'bg-rose-600',
        directionLabel: 'پیام دریافتی و ارسالی',
        unreadCount: 1,
        hasSuspiciousContent: false,
        messages: [
          {
            id: 'am-1',
            senderName: 'ناشناس سیاسی',
            senderHandle: '@unknown_pol',
            isTargetUser: false,
            text: 'فراخوان تجمع سیاسی فردا ساعت پنج',
            timestamp: '۱۴:۲۰',
          },
        ],
      },
    ]
  );

  assert.equal(threads.length, 1);
  assert.equal(threads[0].hasSuspiciousContent, true);
  assert.equal(threads[0].messages[0].isFlaggedSuspicious, true);

  const toggled = toggleUserPremiumAccess({
    accounts: baseAccounts,
    directoryUsers: baseUsers,
    profile: {
      name: 'آرش محمدی',
      username: '@arash_mohammadi',
      phone: '09123456789',
      bio: '',
      avatarInitials: 'آم',
      showLastSeen: true,
      lastSeenScope: 'everyone',
      notificationsEnabled: true,
      contactJoinAlerts: true,
      autoDownloadMedia: true,
      fontSize: 'medium',
      accentTheme: 'teal',
      language: 'fa',
      chatWallpaper: 'clean',
      twoFactorEnabled: false,
      twoFactorPin: '1234',
      isPrivateRubino: false,
      disableIncomingMessages: false,
      enabledFolders: ['all'],
      isPremium: false,
    },
    activeAccountId: 'acc-1',
    target: { username: '@arash_mohammadi', phone: '09123456789' },
    enable: true,
    planId: 'annual',
    badgeIcon: 'emerald_tick',
  });

  assert.equal(toggled.accounts[0].isPremium, true);
  assert.equal(toggled.accounts[0].premiumPlan, 'annual');
  assert.equal(toggled.accounts[0].premiumBadgeIcon, 'emerald_tick');
  assert.equal(toggled.profile.isPremium, true);
});

test('enrollInOfficialChannels & broadcastToOfficialChannels auto-subscribe new members idempotently and deliver official posts', () => {
  const officialCh: Chat = {
    id: 'ch-official',
    title: 'کانال رسمی روبی‌چت',
    kind: 'channel',
    isOfficial: true,
    isVerified: true,
    avatarInitials: 'رچ',
    avatarBg: 'bg-teal-600',
    membersCount: 100,
    members: [],
    isPinned: true,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  };
  const unofficialCh: Chat = {
    id: 'ch-normal',
    title: 'کانال عادی',
    kind: 'channel',
    isOfficial: false,
    avatarInitials: 'ع',
    avatarBg: 'bg-slate-600',
    membersCount: 10,
    members: [],
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  };

  const member = {
    id: 'acc-new',
    name: 'کاربر جدید',
    username: '@new_user',
    phone: '09120001122',
    avatarInitials: 'کج',
    avatarBg: 'bg-sky-600',
    role: 'member' as const,
  };

  const first = enrollInOfficialChannels([officialCh, unofficialCh], member);
  assert.deepEqual(first.joinedTitles, ['کانال رسمی روبی‌چت']);
  assert.equal(first.chats[0].membersCount, 101);
  assert.equal(first.chats[0].members?.length, 1);
  assert.equal(first.chats[1].members?.length, 0);

  // Calling again should be idempotent
  const second = enrollInOfficialChannels(first.chats, member);
  assert.deepEqual(second.joinedTitles, []);
  assert.equal(second.chats[0].membersCount, 101);

  const bcast = broadcastToOfficialChannels(second.chats, 'Reza', 'اطلاعیه امنیتی نسخه ۵');
  assert.equal(bcast.deliveredCount, 1);
  assert.equal(bcast.chats[0].messages.length, 1);
  assert.equal(bcast.chats[1].messages.length, 0);
});

test('Owner dashboard classification, political/spam filtering, and analytics summary work accurately', () => {
  assert.equal(classifyViolationCategory('فراخوان تجمع سیاسی فردا').category, 'political');
  assert.equal(classifyViolationCategory('تبلیغ فوری و هرزنامه').category, 'spam');
  assert.equal(classifyViolationCategory('لینک فیشینگ رمز کارت').category, 'phishing');

  const items = buildOwnerModerationItems({
    reports: [
      {
        id: 'rep-pol',
        targetType: 'message',
        targetId: 'm-pol',
        chatTitle: 'گروه عمومی',
        reportedUserName: 'کاربر آزمایشی',
        reportedUsername: '@pol_user',
        contentPreview: 'فراخوان تجمع سیاسی غیرمجاز',
        reason: 'محتوای سیاسی',
        reporterName: 'امیر',
        createdAt: 'امروز',
        status: 'pending',
      },
      {
        id: 'rep-spam',
        targetType: 'message',
        targetId: 'm-sp',
        chatTitle: 'گروه عمومی',
        reportedUserName: 'ربات تبلیغ',
        reportedUsername: '@spam_bot',
        contentPreview: 'تبلیغ فوری و لینک شرط‌بندی',
        reason: 'هرزنامه (اسپم)',
        reporterName: 'سارا',
        createdAt: 'امروز',
        status: 'pending',
      },
    ],
    chats: [],
    posts: [],
    auditThreads: [],
  });

  assert.equal(items.length, 2);
  assert.equal(filterOwnerModerationItems(items, 'political', '').length, 1);
  assert.equal(filterOwnerModerationItems(items, 'spam', '').length, 1);
  assert.equal(filterOwnerModerationItems(items, 'all', 'ربات').length, 1);

  const summary = buildOwnerAnalyticsData(items, baseUsers, []);
  assert.equal(summary.politicalCount, 1);
  assert.equal(summary.spamCount, 1);
  assert.equal(summary.categoryChart.length, 4);
  assert.equal(summary.dailyTrendChart.length, 7);
});

test('logoutAccountFromList removes only active account and switches when others exist', () => {
  const twoAccounts: AppAccount[] = [
    baseAccounts[0],
    {
      ...baseAccounts[0],
      id: 'acc-2',
      name: 'کاربر دوم',
      username: '@second_user',
      phone: '09120001122',
    },
  ];
  const res = logoutAccountFromList(twoAccounts, 'acc-1');
  assert.equal(res.loggedOut, false);
  assert.equal(res.accounts.length, 1);
  assert.equal(res.nextActiveAccount?.id, 'acc-2');

  const finalRes = logoutAccountFromList([baseAccounts[0]], 'acc-1');
  assert.equal(finalRes.loggedOut, true);
  assert.equal(finalRes.accounts.length, 0);
  assert.equal(finalRes.nextActiveAccount, null);
});

test('recordLoginFailure locks out after LOGIN_MAX_FAILURES attempts', () => {
  const now = 1_700_000_000_000;
  let tracker = undefined;
  for (let i = 0; i < LOGIN_MAX_FAILURES - 1; i++) {
    tracker = recordLoginFailure(tracker, now + i * 100);
    assert.equal(getLoginLockoutRemainingMs(tracker, now + 500), 0);
  }
  tracker = recordLoginFailure(tracker, now + 1000);
  assert.ok(getLoginLockoutRemainingMs(tracker, now + 2000) > 20_000);
});

test('buildUserActivityHistory gathers messages, posts, stories, and reports chronologically', () => {
  const history = buildUserActivityHistory({
    targetUsername: '@sara_m',
    targetName: 'سارا محمدی',
    chats: [
      {
        id: 'c-sara',
        kind: 'direct',
        title: 'سارا محمدی',
        peerUsername: '@sara_m',
        avatarInitials: 'سم',
        avatarBg: 'bg-sky-600',
        isPinned: false,
        isMuted: false,
        unreadCount: 0,
        messages: [
          {
            id: 'ms1',
            senderId: 'u-sara',
            senderName: 'سارا محمدی',
            isMe: false,
            kind: 'text',
            text: 'سلام وقت بخیر',
            timestamp: '۱۰:۳۰',
            status: 'read',
          },
        ],
      },
    ],
    posts: [
      {
        id: 'rp-sara',
        authorName: 'سارا محمدی',
        authorHandle: '@sara_m',
        avatarInitials: 'سم',
        avatarBg: 'bg-sky-600',
        category: 'عکاسی',
        location: 'تهران',
        caption: 'غروب زیبای پاییز',
        imageUrl: 'https://example.com/p.jpg',
        likesCount: 10,
        likedByMe: false,
        savedByMe: false,
        comments: [],
        viewsCount: 120,
        createdAt: 'دیروز',
      },
    ],
    stories: [
      {
        id: 'st-sara',
        authorId: 'u-sara',
        authorName: 'سارا محمدی',
        avatarInitials: 'سم',
        avatarBg: 'bg-sky-600',
        imageUrl: 'https://example.com/s.jpg',
        mediaType: 'image',
        caption: 'در حال سفر',
        postedAt: '۱ ساعت پیش',
        viewed: false,
        viewCount: 25,
        viewers: [],
      },
    ],
    reports: [
      {
        id: 'rep-sara',
        targetType: 'message',
        targetId: 'ms1',
        chatId: 'c-sara',
        chatTitle: 'سارا محمدی',
        reportedUserName: 'سارا محمدی',
        reportedUsername: '@sara_m',
        contentPreview: 'گزارش تستی',
        reason: 'هرزنامه (اسپم)',
        reporterName: 'امیر',
        createdAt: 'امروز',
        status: 'pending',
      },
    ],
  });

  assert.equal(history.length, 4);
  assert.ok(history.some((h) => h.kind === 'message'));
  assert.ok(history.some((h) => h.kind === 'post'));
  assert.ok(history.some((h) => h.kind === 'story'));
  assert.ok(history.some((h) => h.kind === 'report'));
});

test('validateProfileUsername and registerNewAccount reject IDs taken by any user while allowing keeping own ID', () => {
  // Own current username is NOT treated as duplicate for same user
  const ownCheck = validateProfileUsername('@arash_mohammadi', {
    currentAccountId: 'acc-1',
    currentOwnUsername: '@arash_mohammadi',
    accounts: baseAccounts,
    directoryUsers: baseUsers,
  });
  assert.equal(ownCheck.ok, true);

  // Username owned by another directory user IS rejected
  const dupDirCheck = validateProfileUsername('spam_bot_ir', {
    currentAccountId: 'acc-1',
    currentOwnUsername: '@arash_mohammadi',
    accounts: baseAccounts,
    directoryUsers: baseUsers,
  });
  assert.equal(dupDirCheck.ok, false);

  // Reserved creator handle IS rejected
  const dupReserved = validateProfileUsername(RESERVED_CREATOR_HANDLES[0], {
    currentAccountId: 'acc-1',
    currentOwnUsername: '@arash_mohammadi',
    accounts: baseAccounts,
    directoryUsers: baseUsers,
  });
  assert.equal(dupReserved.ok, false);

  // Registering with a username already taken in directoryUsers IS rejected
  const dupReg = registerNewAccount(baseAccounts, baseUsers, {
    name: 'کاربر جدید',
    username: '@spam_bot_ir',
    phone: '09129991100',
    password: 'password123',
    twoFactorEnabled: false,
    twoFactorPin: '1234',
  });
  assert.equal(dupReg.ok, false);
});

test('generateUnique2FACode produces non-trivial 4-digit codes and never emits 2468', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 20; i += 1) {
    const code = generateUnique2FACode();
    assert.match(code, /^\d{4}$/);
    assert.notEqual(code, '2468');
    seen.add(code);
  }
  assert.ok(seen.size > 5);
  assert.equal(verifyTwoFactorCode('7394', '۷۳۹۴'), true);
  assert.equal(verifyTwoFactorCode('7394', '7395'), false);

  const notif = buildContactJoinNotification(
    { name: 'مریم کاظمی', phone: '09350001122', username: '@maryam_k' },
    baseUsers
  );
  assert.equal(notif.hasDirectContact, true);
  assert.ok(notif.body.includes('09350001122'));
});

test('logoutSessionPreserveData logs out completely without erasing accounts', () => {
  const twoAccounts: AppAccount[] = [
    baseAccounts[0],
    {
      ...baseAccounts[0],
      id: 'acc-2',
      name: 'نگار رحیمی',
      username: '@negar_r',
      phone: '09123334455',
    },
  ];
  const out = logoutSessionPreserveData(twoAccounts, 'acc-1');
  assert.equal(out.isLoggedOut, true);
  assert.equal(out.activeAccountId, '');
  assert.equal(out.accounts.length, 2);
  assert.equal(out.accounts[0].id, 'acc-1');
});

test('issueAccountDeletionSupportCode and verifyAndSelfDeleteAccount permanently remove account and mark user deleted', () => {
  const code = issueAccountDeletionSupportCode();
  assert.match(code, /^\d{6}$/);

  const targetAcc = {
    ...baseAccounts[0],
    id: 'acc-selfdel',
    name: 'سهراب مرادی',
    username: '@sohrab_m',
    phone: '09127778899',
  };
  const dirUsers: DirectoryUser[] = [
    ...baseUsers,
    {
      id: 'dir-sohrab',
      name: 'سهراب مرادی',
      username: '@sohrab_m',
      phone: '09127778899',
      avatarInitials: 'سم',
      avatarBg: 'bg-sky-600',
      isOnline: true,
      isFollowing: true,
      followersCount: 55,
      bio: 'بیو قدیمی',
      isPrivateRubino: false,
      disableIncomingMessages: false,
    },
  ];
  const dmChat: Chat = {
    id: 'dm-sohrab',
    title: 'سهراب مرادی',
    kind: 'direct',
    peerUsername: '@sohrab_m',
    peerPhone: '09127778899',
    avatarInitials: 'سم',
    avatarBg: 'bg-sky-600',
    isOnline: true,
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  };

  const wrongCode = verifyAndSelfDeleteAccount({
    accounts: [targetAcc],
    directoryUsers: dirUsers,
    chats: [dmChat],
    selfDeletedAccounts: [],
    activeAccountId: 'acc-selfdel',
    expectedSupportCode: code,
    enteredSupportCode: '000000',
  });
  assert.equal(wrongCode.ok, false);
  assert.equal(wrongCode.accounts.length, 1);

  const deleted = verifyAndSelfDeleteAccount({
    accounts: [targetAcc],
    directoryUsers: dirUsers,
    chats: [dmChat],
    selfDeletedAccounts: [],
    activeAccountId: 'acc-selfdel',
    expectedSupportCode: code,
    enteredSupportCode: code,
  });
  assert.equal(deleted.ok, true);
  assert.equal(deleted.isLoggedOut, true);
  assert.equal(deleted.activeAccountId, '');
  assert.equal(deleted.accounts.length, 0);
  assert.equal(deleted.directoryUsers[1].isDeletedByUser, true);
  assert.equal(deleted.directoryUsers[1].name, 'این کاربر حذف شده');
  assert.equal(deleted.chats[0].isDeletedByUser, true);
  assert.equal(deleted.chats[0].title, 'این کاربر حذف شده');
  assert.equal(isSelfDeletedAccount(deleted.selfDeletedAccounts, { username: '@sohrab_m' }), true);

  const blockedLogin = loginExistingAccount(
    deleted.accounts,
    '09127778899',
    targetAcc.password,
    [],
    deleted.selfDeletedAccounts
  );
  assert.equal(blockedLogin.ok, false);
  assert.ok(blockedLogin.error?.includes('حذف شده'));
});

test('validateIranianMobileNumber accepts real Iranian operators and rejects foreign or fake numbers', () => {
  const mci = validateIranianMobileNumber('۰۹۱۲۳۴۵۶۷۸۹');
  assert.equal(mci.ok, true);
  assert.equal(mci.normalized, '09123456789');
  assert.equal(mci.operatorName, 'همراه اول');

  const irancell = validateIranianMobileNumber('+98 935 123 4567');
  assert.equal(irancell.ok, true);
  assert.equal(irancell.normalized, '09351234567');
  assert.equal(irancell.operatorName, 'ایرانسل');

  const rightel = validateIranianMobileNumber('00989214567890');
  assert.equal(rightel.ok, true);
  assert.equal(rightel.normalized, '09214567890');
  assert.equal(rightel.operatorName, 'رایتل');

  assert.equal(validateIranianMobileNumber('09441234567').ok, false);
  assert.equal(validateIranianMobileNumber('+12025550123').ok, false);
  assert.equal(validateIranianMobileNumber('09120000000').ok, false);
  assert.equal(validateIranianMobileNumber('12345').ok, false);

  const regFake = registerNewAccount(baseAccounts, baseUsers, {
    name: 'کاربر آزمایشی',
    username: 'test_fake_num',
    phone: '09441234567',
    password: 'password123',
    twoFactorEnabled: true,
    twoFactorPin: '1357',
  });
  assert.equal(regFake.ok, false);
  assert.ok(regFake.error?.includes('اپراتور'));
});

test('registerNewAccount strictly rejects duplicate phone numbers across accounts, directory, self-deleted, and serverPhones', () => {
  // Duplicate with existing account using +98 formatting
  const dupAcc = registerNewAccount(baseAccounts, baseUsers, {
    name: 'کاربر تکراری',
    username: 'dup_acc_user',
    phone: '+98 912 345 6789',
    password: 'password123',
    twoFactorEnabled: false,
    twoFactorPin: '',
  });
  assert.equal(dupAcc.ok, false);
  assert.ok(dupAcc.error?.includes('قبلاً ثبت‌نام شده'));

  // Duplicate with existing account using Persian numerals
  const dupPersian = registerNewAccount(baseAccounts, baseUsers, {
    name: 'کاربر فارسی تکراری',
    username: 'dup_persian_user',
    phone: '۰۹۱۲۳۴۵۶۷۸۹',
    password: 'password123',
    twoFactorEnabled: false,
    twoFactorPin: '',
  });
  assert.equal(dupPersian.ok, false);

  // Duplicate with directoryUsers
  const dupDir = registerNewAccount(baseAccounts, baseUsers, {
    name: 'کاربر دایرکتوری',
    username: 'dup_dir_user',
    phone: '09350001122',
    password: 'password123',
    twoFactorEnabled: false,
    twoFactorPin: '',
  });
  assert.equal(dupDir.ok, false);
  assert.ok(dupDir.error?.includes('تکراری'));

  // Duplicate with serverPhones
  const dupServer = registerNewAccount(
    baseAccounts,
    baseUsers,
    {
      name: 'کاربر سرور',
      username: 'dup_server_user',
      phone: '09128889900',
      password: 'password123',
      twoFactorEnabled: false,
      twoFactorPin: '',
    },
    [],
    false,
    { serverPhones: ['09128889900'] }
  );
  assert.equal(dupServer.ok, false);
  assert.ok(dupServer.error?.includes('قبلاً ثبت‌نام شده'));

  assert.equal(
    isPhoneAlreadyRegistered('+989123456789', {
      accounts: baseAccounts,
      directoryUsers: baseUsers,
    }),
    true
  );
});

test('recoverAccountTwoFactorPin validates reason and reveals saved 2FA PIN for matching handle or phone', () => {
  const noReason = recoverAccountTwoFactorPin({
    accounts: baseAccounts,
    identifier: '@arash_mohammadi',
    reason: 'کم',
  });
  assert.equal(noReason.ok, false);

  const notFound = recoverAccountTwoFactorPin({
    accounts: baseAccounts,
    identifier: '09120000001',
    reason: 'کد تایید دو مرحله‌ای را فراموش کرده‌ام و گوشی عوض شده',
  });
  assert.equal(notFound.ok, false);

  const byPhone = recoverAccountTwoFactorPin({
    accounts: baseAccounts,
    identifier: '۰۹۱۲۳۴۵۶۷۸۹',
    reason: 'کد دوم را گم کرده‌ام و نیاز به ورود دارم',
  });
  assert.equal(byPhone.ok, true);
  assert.equal(byPhone.twoFactorPin, '2468');
  assert.equal(byPhone.username, '@arash_mohammadi');

  const byHandle = recoverAccountTwoFactorPin({
    accounts: baseAccounts,
    identifier: 'arash_mohammadi',
    reason: 'فراموشی رمز تایید دو مرحله‌ای',
  });
  assert.equal(byHandle.ok, true);
  assert.equal(byHandle.twoFactorPin, '2468');
});


