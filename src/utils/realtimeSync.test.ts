import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRemotePostLike,
  applyRemoteStoryView,
  applyServerPresenceSnapshot,
  buildCanonicalDirectChatId,
  mergeIncomingChatMessage,
  mergeIncomingPosts,
  upsertIncomingSupportTicket,
} from './realtimeSync';
import type { Chat, DirectoryUser, Message, RubinoPost, Story, SupportTicket } from '../types/rubika';

test('applyServerPresenceSnapshot sets real online status only for connected WS usernames', () => {
  const chats: Chat[] = [
    {
      id: 'chat-sara',
      title: 'سارا',
      kind: 'direct',
      peerUsername: '@sara_art',
      avatarInitials: 'س',
      avatarBg: 'bg-rose-600',
      isOnline: true,
      isPinned: false,
      isMuted: false,
      unreadCount: 0,
      messages: [],
    },
  ];
  const users: DirectoryUser[] = [
    {
      id: 'u-sara',
      name: 'سارا',
      username: '@sara_art',
      phone: '0912',
      avatarInitials: 'س',
      avatarBg: 'bg-rose-600',
      isOnline: true,
      isFollowing: false,
      followersCount: 10,
      bio: '',
      isPrivateRubino: false,
      disableIncomingMessages: false,
    },
  ];

  const offlineRes = applyServerPresenceSnapshot(chats, users, ['@reza'], {
    '@sara_art': 'آخرین بازدید ۱۱:۲۰',
  });
  assert.equal(offlineRes.chats[0].isOnline, false);
  assert.equal(offlineRes.chats[0].lastSeenText, 'آخرین بازدید ۱۱:۲۰');
  assert.equal(offlineRes.directoryUsers[0].isOnline, false);

  const staleOnlineSeedChats: Chat[] = [{ ...chats[0], lastSeenText: 'آنلاین' }];
  const staleOnlineSeedUsers: DirectoryUser[] = [{ ...users[0], lastSeenLabel: 'آنلاین' }];
  const clearedStaleRes = applyServerPresenceSnapshot(staleOnlineSeedChats, staleOnlineSeedUsers, [], {});
  assert.equal(clearedStaleRes.chats[0].isOnline, false);
  assert.notEqual(clearedStaleRes.chats[0].lastSeenText, 'آنلاین');
  assert.equal(clearedStaleRes.directoryUsers[0].isOnline, false);
  assert.notEqual(clearedStaleRes.directoryUsers[0].lastSeenLabel, 'آنلاین');

  const onlineRes = applyServerPresenceSnapshot(chats, users, ['@sara_art'], {});
  assert.equal(onlineRes.chats[0].isOnline, true);
  assert.equal(onlineRes.chats[0].lastSeenText, 'آنلاین');
});

test('mergeIncomingChatMessage deduplicates by message ID (idempotency)', () => {
  const chats: Chat[] = [
    {
      id: 'c1',
      title: 'گروه',
      kind: 'group',
      avatarInitials: 'گ',
      avatarBg: 'bg-teal-600',
      isPinned: false,
      isMuted: false,
      unreadCount: 0,
      messages: [],
    },
  ];
  const msg: Message = {
    id: 'msg-1',
    senderId: '@ali',
    senderName: 'علی',
    isMe: false,
    kind: 'text',
    text: 'سلام آنلاین!',
    timestamp: '۱۲:۰۰',
    status: 'delivered',
  };

  const once = mergeIncomingChatMessage(chats, 'c1', msg, '@reza');
  assert.equal(once[0].messages.length, 1);
  assert.equal(once[0].unreadCount, 1);

  const twice = mergeIncomingChatMessage(once, 'c1', msg, '@reza');
  assert.equal(twice[0].messages.length, 1);
  assert.equal(twice[0].unreadCount, 1);
});

test('buildCanonicalDirectChatId and mergeIncomingChatMessage auto-create direct thread for recipient', () => {
  const canonicalId = buildCanonicalDirectChatId('@Reza', '@ali_test1');
  assert.equal(canonicalId, buildCanonicalDirectChatId('@ali_test1', '@Reza'));
  assert.equal(canonicalId, 'chat-dm--ali_test1--reza');

  const incomingFromAli: Message = {
    id: 'msg-dm-1',
    senderId: '@ali_test1',
    senderName: 'علی تستی',
    isMe: false,
    kind: 'text',
    text: 'سلام رضا جان!',
    timestamp: '۱۲:۰۵',
    status: 'delivered',
  };

  // Recipient (@Reza) does not have any chat yet -> thread is auto-created
  const afterReceive = mergeIncomingChatMessage([], canonicalId, incomingFromAli, '@Reza', {
    targetUsername: '@Reza',
  });
  assert.equal(afterReceive.length, 1);
  assert.equal(afterReceive[0].kind, 'direct');
  assert.equal(afterReceive[0].peerUsername, '@ali_test1');
  assert.equal(afterReceive[0].unreadCount, 1);
  assert.equal(afterReceive[0].messages[0].text, 'سلام رضا جان!');

  // Third user (@sara) ignores canonical DM between @ali_test1 and @Reza
  const thirdUser = mergeIncomingChatMessage([], canonicalId, incomingFromAli, '@sara', {
    targetUsername: '@Reza',
  });
  assert.equal(thirdUser.length, 0);
});

test('mergeIncomingPosts and upsertIncomingSupportTicket merge without duplication', () => {
  const p1: RubinoPost = {
    id: 'post-1',
    authorName: 'رضا',
    authorHandle: '@Reza',
    avatarInitials: 'RZ',
    avatarBg: 'bg-teal-600',
    category: 'تکنولوژی',
    location: 'تهران',
    imageUrl: '/api/media/1',
    caption: 'تست',
    likesCount: 1,
    likedByMe: false,
    savedByMe: false,
    createdAt: 'الان',
    comments: [],
  };
  assert.equal(mergeIncomingPosts([p1], [p1]).length, 1);

  const t1: SupportTicket = {
    id: 'tkt-1',
    userId: 'u1',
    userName: 'کاربر',
    username: '@u1',
    phone: '0912',
    status: 'waiting_agent',
    category: 'پشتیبانی',
    updatedAt: 'الان',
    unreadByOwner: 1,
    unreadByUser: 0,
    messages: [],
  };
  const updated = upsertIncomingSupportTicket([t1], { ...t1, status: 'resolved' });
  assert.equal(updated.length, 1);
  assert.equal(updated[0].status, 'resolved');
});

test('applyRemoteStoryView increments viewCount idempotently per viewer', () => {
  const stories: Story[] = [
    {
      id: 'st-real-1',
      authorId: 'acc-owner',
      authorName: 'رضا',
      avatarInitials: 'RZ',
      avatarBg: 'bg-slate-900',
      mediaType: 'text',
      caption: 'سلام',
      postedAt: '۱۴:۱۰',
      viewed: false,
      audienceScope: 'all',
      viewCount: 0,
      viewers: [],
    },
  ];
  const viewer = {
    id: 'u-2',
    name: 'علی',
    username: '@ali_real',
    avatarInitials: 'ع',
    avatarBg: 'bg-slate-800',
  };

  const viewedOnce = applyRemoteStoryView(stories, 'st-real-1', viewer);
  assert.equal(viewedOnce[0].viewCount, 1);
  assert.equal(viewedOnce[0].viewers?.length, 1);

  const viewedTwice = applyRemoteStoryView(viewedOnce, 'st-real-1', viewer);
  assert.equal(viewedTwice[0].viewCount, 1);
  assert.equal(viewedTwice[0].viewers?.length, 1);
});

test('applyRemotePostLike updates likesCount and likedByUsers idempotently', () => {
  const posts: RubinoPost[] = [
    {
      id: 'post-real-1',
      authorName: 'رضا',
      authorHandle: '@Reza',
      avatarInitials: 'RZ',
      avatarBg: 'bg-slate-900',
      category: 'تکنولوژی',
      location: 'تهران',
      imageUrl: '/api/media/1',
      caption: 'پست واقعی',
      likesCount: 0,
      likedByMe: false,
      likedByUsers: [],
      savedByMe: false,
      createdAt: 'الان',
      comments: [],
    },
  ];
  const actor = {
    id: 'u-2',
    name: 'علی',
    username: '@ali_real',
    avatarInitials: 'ع',
    avatarBg: 'bg-slate-800',
  };

  const liked = applyRemotePostLike(posts, 'post-real-1', actor, true);
  assert.equal(liked[0].likesCount, 1);
  assert.equal(liked[0].likedByUsers?.length, 1);

  const likedAgain = applyRemotePostLike(liked, 'post-real-1', actor, true);
  assert.equal(likedAgain[0].likesCount, 1);

  const unliked = applyRemotePostLike(likedAgain, 'post-real-1', actor, false);
  assert.equal(unliked[0].likesCount, 0);
  assert.equal(unliked[0].likedByUsers?.length, 0);
});
