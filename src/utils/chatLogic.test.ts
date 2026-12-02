import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMessageToChat,
  computeMessageExpireAtMs,
  createDirectoryContact,
  deleteMessageFromChat,
  deleteMessagesBatchWithMode,
  editMessageInChat,
  filterChats,
  formatContactLastSeen,
  formatToman,
  generateSmartReply,
  getLastMessagePreview,
  getUnreadFolderCounts,
  markChatAsRead,
  markOutgoingMessagesAsReadByPeer,
  pruneExpiredAutoDeleteMessages,
  sortDirectoryContacts,
  toggleArchiveChat,
  togglePinChat,
  toggleReactionOnMessage,
  toPersianDigits,
  updateChatDetails,
  validateAndBuildChannelIdentity,
} from './chatLogic';
import type { Chat, DirectoryUser, Message } from '../types/rubika';

const sampleChats: Chat[] = [
  {
    id: 'c1',
    title: 'سارا رضایی',
    kind: 'direct',
    avatarInitials: 'سر',
    avatarBg: 'bg-teal-600',
    isPinned: false,
    isMuted: false,
    unreadCount: 2,
    messages: [
      {
        id: 'm1',
        senderId: 'c1',
        senderName: 'سارا رضایی',
        isMe: false,
        kind: 'text',
        text: 'سلام، فایل ارائه آماده شد؟',
        timestamp: '۱۰:۱۵',
        status: 'delivered',
      },
    ],
  },
  {
    id: 'c2',
    title: 'گروه برنامه‌نویسان ایران',
    kind: 'group',
    avatarInitials: 'گب',
    avatarBg: 'bg-sky-600',
    isPinned: true,
    isMuted: false,
    unreadCount: 0,
    messages: [
      {
        id: 'm2',
        senderId: 'u2',
        senderName: 'امیرحسین',
        isMe: false,
        kind: 'text',
        text: 'نسخه جدید ری‌اکت منتشر شد',
        timestamp: '۰۹:۴۰',
        status: 'read',
      },
    ],
  },
  {
    id: 'c3',
    title: 'کانال تکنولوژی روز',
    kind: 'channel',
    avatarInitials: 'کت',
    avatarBg: 'bg-indigo-600',
    isPinned: false,
    isMuted: true,
    unreadCount: 5,
    messages: [],
  },
];

test('toPersianDigits and formatToman format numbers cleanly', () => {
  assert.equal(toPersianDigits('12345'), '۱۲۳۴۵');
  assert.equal(formatToman(250000), '۲۵۰,۰۰۰ تومان');
  assert.equal(formatToman(-50000), '-۵۰,۰۰۰ تومان');
});

test('filterChats filters by folder and search query and preserves pinned order', () => {
  const all = filterChats(sampleChats, 'all', '');
  assert.equal(all[0].id, 'c2'); // pinned chat comes first

  const groups = filterChats(sampleChats, 'groups', '');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].id, 'c2');

  const unread = filterChats(sampleChats, 'unread', '');
  assert.equal(unread.length, 2);

  const searchHit = filterChats(sampleChats, 'all', 'ری‌اکت');
  assert.equal(searchHit.length, 1);
  assert.equal(searchHit[0].id, 'c2');
});

test('addMessageToChat appends message and resets unread count for outgoing message', () => {
  const msg: Message = {
    id: 'm-new',
    senderId: 'me',
    senderName: 'من',
    isMe: true,
    kind: 'text',
    text: 'بله آماده است',
    timestamp: '۱۰:۳۰',
    status: 'sent',
  };
  const updated = addMessageToChat(sampleChats, 'c1', msg);
  const target = updated.find((c) => c.id === 'c1');
  assert.ok(target);
  assert.equal(target.messages.length, 2);
  assert.equal(target.unreadCount, 0);
  assert.equal(target.messages[1].text, 'بله آماده است');
});

test('toggleReactionOnMessage adds and removes reaction counts', () => {
  const withLike = toggleReactionOnMessage(sampleChats, 'c1', 'm1', '❤️');
  const msgAfterAdd = withLike[0].messages[0];
  assert.equal(msgAfterAdd.reactions?.length, 1);
  assert.equal(msgAfterAdd.reactions?.[0].count, 1);
  assert.equal(msgAfterAdd.reactions?.[0].reactedByMe, true);

  const removed = toggleReactionOnMessage(withLike, 'c1', 'm1', '❤️');
  assert.equal(removed[0].messages[0].reactions?.length, 0);
});

test('markChatAsRead, togglePinChat, and deleteMessageFromChat update state immutably', () => {
  const readChats = markChatAsRead(sampleChats, 'c1');
  assert.equal(readChats[0].unreadCount, 0);
  assert.equal(readChats[0].messages[0].status, 'read');

  const pinned = togglePinChat(readChats, 'c1');
  assert.equal(pinned[0].isPinned, true);

  const deleted = deleteMessageFromChat(pinned, 'c1', 'm1');
  assert.equal(deleted[0].messages.length, 0);

  const multiChat: Chat = {
    ...sampleChats[0],
    pinnedMessageId: 'm-a',
    messages: [
      { id: 'm-a', senderId: 'me', senderName: 'من', isMe: true, kind: 'text', text: 'اول', timestamp: '۱۰:۰۰', status: 'read' },
      { id: 'm-b', senderId: 'me', senderName: 'من', isMe: true, kind: 'text', text: 'دوم', timestamp: '۱۰:۰۱', status: 'read' },
      { id: 'm-c', senderId: 'c1', senderName: 'سارا', isMe: false, kind: 'text', text: 'سوم', timestamp: '۱۰:۰۲', status: 'read' },
    ],
  };
  const batchDeleted = deleteMessagesBatchWithMode([multiChat], 'c1', ['m-a', 'm-c'], 'everyone');
  assert.equal(batchDeleted[0].messages.length, 1);
  assert.equal(batchDeleted[0].messages[0].id, 'm-b');
  assert.equal(batchDeleted[0].pinnedMessageId, undefined);
});

test('generateSmartReply returns contextual Persian responses and skips channels', () => {
  assert.ok(generateSmartReply(sampleChats[0], 'سلام خوبی؟')?.includes('سلام'));
  assert.ok(generateSmartReply(sampleChats[0], 'استیکر سلام')?.includes('استیکر'));
  assert.equal(generateSmartReply(sampleChats[2], 'تست'), null);
});

test('editMessageInChat updates only outgoing text messages and marks isEdited', () => {
  const outgoingMsg: Message = {
    id: 'm-out',
    senderId: 'me',
    senderName: 'من',
    isMe: true,
    kind: 'text',
    text: 'متن اولیه',
    timestamp: '۱۱:۰۰',
    status: 'delivered',
  };
  const chatsWithOut = addMessageToChat(sampleChats, 'c1', outgoingMsg);

  const edited = editMessageInChat(chatsWithOut, 'c1', 'm-out', '  متن ویرایش‌شده  ', '۱۱:۰۵');
  const updatedMsg = edited.find((c) => c.id === 'c1')?.messages.find((m) => m.id === 'm-out');
  assert.equal(updatedMsg?.text, 'متن ویرایش‌شده');
  assert.equal(updatedMsg?.isEdited, true);
  assert.equal(updatedMsg?.editedAtLabel, '۱۱:۰۵');

  // Cannot edit incoming messages or set empty text
  const ignoredIncoming = editMessageInChat(chatsWithOut, 'c1', 'm1', 'تغییر غیرمجاز');
  assert.equal(
    ignoredIncoming.find((c) => c.id === 'c1')?.messages.find((m) => m.id === 'm1')?.isEdited,
    undefined
  );
  const ignoredEmpty = editMessageInChat(edited, 'c1', 'm-out', '   ');
  assert.equal(
    ignoredEmpty.find((c) => c.id === 'c1')?.messages.find((m) => m.id === 'm-out')?.text,
    'متن ویرایش‌شده'
  );
});

test('toggleArchiveChat hides archived chats from main folders and surfaces them in archived folder', () => {
  const archived = toggleArchiveChat(sampleChats, 'c1');
  assert.equal(archived.find((c) => c.id === 'c1')?.isArchived, true);

  const mainList = filterChats(archived, 'all', '');
  assert.equal(mainList.some((c) => c.id === 'c1'), false);

  const unreadList = filterChats(archived, 'unread', '');
  assert.equal(unreadList.some((c) => c.id === 'c1'), false);

  const archiveList = filterChats(archived, 'archived', '');
  assert.equal(archiveList.length, 1);
  assert.equal(archiveList[0].id, 'c1');

  const counts = getUnreadFolderCounts(archived);
  assert.equal(counts.archived, 1);
  assert.equal(counts.personal, 0);

  const unarchived = toggleArchiveChat(archived, 'c1');
  assert.equal(filterChats(unarchived, 'all', '').some((c) => c.id === 'c1'), true);
  assert.equal(getUnreadFolderCounts(unarchived).archived, 0);
});

test('getLastMessagePreview formats sticker messages cleanly', () => {
  const stickerChat: Chat = {
    ...sampleChats[0],
    messages: [
      {
        id: 'm-stk',
        senderId: 'me',
        senderName: 'من',
        isMe: true,
        kind: 'sticker',
        text: 'سلام رفیق!',
        stickerId: 'stk-salam',
        stickerTitle: 'سلام رفیق!',
        timestamp: '۱۲:۰۰',
        status: 'delivered',
      },
    ],
  };
  assert.equal(getLastMessagePreview(stickerChat), 'استیکر: سلام رفیق!');
});

test('sortDirectoryContacts, formatContactLastSeen, and createDirectoryContact handle contacts cleanly', () => {
  const users: DirectoryUser[] = [
    {
      id: 'u-off',
      name: 'نیلوفر',
      username: '@niloofar',
      phone: '09130001122',
      avatarInitials: 'ن',
      avatarBg: 'bg-amber-600',
      isOnline: false,
      lastSeenMinutesAgo: 60,
      isFollowing: false,
      followersCount: 10,
      bio: '',
      isPrivateRubino: false,
      disableIncomingMessages: false,
    },
    {
      id: 'u-on',
      name: 'سارا',
      username: '@sara',
      phone: '09120001122',
      avatarInitials: 'س',
      avatarBg: 'bg-rose-600',
      isOnline: true,
      lastSeenMinutesAgo: 0,
      isFollowing: true,
      followersCount: 20,
      bio: '',
      isPrivateRubino: false,
      disableIncomingMessages: false,
    },
  ];

  const byLastSeen = sortDirectoryContacts(users, 'last_seen');
  assert.equal(byLastSeen[0].id, 'u-on');
  assert.equal(formatContactLastSeen(byLastSeen[0]), 'آنلاین');
  assert.ok(formatContactLastSeen(byLastSeen[1]).includes('آخرین بازدید'));

  const badContact = createDirectoryContact(users, { name: 'ع', phone: '123' });
  assert.equal(badContact.ok, false);

  const dupPhone = createDirectoryContact(users, { name: 'تکراری', phone: '09120001122' });
  assert.equal(dupPhone.ok, false);

  const created = createDirectoryContact(users, {
    name: 'سهراب سپهری',
    phone: '۰۹۳۵۴۴۴۵۵۶۶',
    username: 'sohrab_art',
  });
  assert.equal(created.ok, true);
  assert.equal(created.user?.phone, '09354445566');
  assert.equal(created.user?.username, '@sohrab_art');
  assert.equal(created.users.length, 3);
});

test('markOutgoingMessagesAsReadByPeer and auto-delete pruning work accurately', () => {
  const now = 1_750_000_000_000;
  const exp = computeMessageExpireAtMs('1d', undefined, now);
  assert.equal(exp, now + 24 * 60 * 60 * 1000);

  const directChat: Chat = {
    ...sampleChats[0],
    messages: [
      {
        id: 'm-sent',
        senderId: 'me',
        senderName: 'من',
        isMe: true,
        kind: 'text',
        text: 'سلام',
        timestamp: '۱۲:۰۰',
        status: 'delivered',
        expireAtMs: now - 10,
      },
      {
        id: 'm-keep',
        senderId: 'me',
        senderName: 'من',
        isMe: true,
        kind: 'file',
        fileName: 'app.apk',
        text: 'app.apk',
        timestamp: '۱۲:۰۱',
        status: 'sent',
        expireAtMs: now + 60_000,
      },
    ],
  };

  assert.equal(getLastMessagePreview(directChat), 'فایل: app.apk');

  const markedRead = markOutgoingMessagesAsReadByPeer([directChat], 'c1');
  assert.equal(markedRead[0].messages[0].status, 'read');
  assert.equal(markedRead[0].messages[1].status, 'read');

  const pruned = pruneExpiredAutoDeleteMessages(markedRead, now);
  assert.equal(pruned[0].messages.length, 1);
  assert.equal(pruned[0].messages[0].id, 'm-keep');
});

test('validateAndBuildChannelIdentity enforces 4-20 char handle, uniqueness, and builds rubichat.ir link', () => {
  const emptyRes = validateAndBuildChannelIdentity('   ');
  assert.equal(emptyRes.ok, false);

  const shortRes = validateAndBuildChannelIdentity('abc');
  assert.equal(shortRes.ok, false);

  const persianRes = validateAndBuildChannelIdentity('کانال_من');
  assert.equal(persianRes.ok, false);

  const valid = validateAndBuildChannelIdentity('rubi_news_24', {
    existingChats: [{ id: 'ch-1', handle: '@other_news', inviteLink: 'rubichat.ir/other_news' }],
    accounts: [{ username: '@reza' }],
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.slug, 'rubi_news_24');
  assert.equal(valid.handle, '@rubi_news_24');
  assert.equal(valid.inviteLink, 'rubichat.ir/rubi_news_24');
  assert.equal(valid.fullUrl, 'https://rubichat.ir/rubi_news_24');

  const duplicate = validateAndBuildChannelIdentity('@OTHER_NEWS', {
    existingChats: [{ id: 'ch-1', handle: '@other_news', inviteLink: 'rubichat.ir/other_news' }],
  });
  assert.equal(duplicate.ok, false);

  const sameChannel = validateAndBuildChannelIdentity('@other_news', {
    existingChats: [{ id: 'ch-1', handle: '@other_news', inviteLink: 'rubichat.ir/other_news' }],
    currentChatId: 'ch-1',
  });
  assert.equal(sameChannel.ok, true);

  const updatedChats = updateChatDetails(sampleChats, 'c3', {
    avatarUrl: '/api/media/med_ch_avatar',
    handle: valid.handle,
    inviteLink: valid.inviteLink,
  });
  assert.equal(updatedChats[2].avatarUrl, '/api/media/med_ch_avatar');
  assert.equal(updatedChats[2].handle, '@rubi_news_24');
  assert.equal(updatedChats[2].inviteLink, 'rubichat.ir/rubi_news_24');
});


