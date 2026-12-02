import test from 'node:test';
import assert from 'node:assert/strict';
import type { Chat, DirectoryUser } from '../types/rubika';
import { simulateLivePresenceStep } from './presenceLogic';

const SAMPLE_CHATS: Chat[] = [
  {
    id: 'chat-peer-1',
    title: 'کاربر آزمایشی',
    kind: 'direct',
    peerUsername: '@peer_one',
    avatarInitials: 'کآ',
    avatarBg: 'bg-slate-900',
    isOnline: true,
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  },
  {
    id: 'chat-channel-1',
    title: 'کانال رسمی',
    kind: 'channel',
    avatarInitials: 'کر',
    avatarBg: 'bg-slate-900',
    isOnline: false,
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  },
];

const SAMPLE_USERS: DirectoryUser[] = [
  {
    id: 'dir-peer-1',
    name: 'کاربر آزمایشی',
    username: '@peer_one',
    phone: '09120001122',
    avatarInitials: 'کآ',
    avatarBg: 'bg-slate-900',
    isOnline: true,
    lastSeenMinutesAgo: 0,
    lastSeenLabel: 'آنلاین',
    isFollowing: true,
    followersCount: 100,
    bio: 'پروفایل نمونه',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
];

test('simulateLivePresenceStep toggles direct chat online status and syncs directory user without altering groups/channels', () => {
  const directChatsBefore = SAMPLE_CHATS.filter((c) => c.kind === 'direct');
  const firstDirect = directChatsBefore[0];
  const beforeOnline = Boolean(firstDirect.isOnline);

  const step1 = simulateLivePresenceStep(SAMPLE_CHATS, SAMPLE_USERS, 0);
  const updatedFirst = step1.chats.find((c) => c.id === firstDirect.id);
  assert.ok(updatedFirst);
  assert.equal(updatedFirst.isOnline, !beforeOnline);
  assert.equal(
    updatedFirst.lastSeenText,
    !beforeOnline ? 'آنلاین' : 'آخرین بازدید لحظاتی پیش'
  );

  // Synced directory user status matches
  const matchedUser = step1.directoryUsers.find(
    (u) => u.name === firstDirect.title || u.username === firstDirect.peerUsername
  );
  if (matchedUser) {
    assert.equal(matchedUser.isOnline, !beforeOnline);
  }

  // Channels & groups remain unchanged
  const channelBefore = SAMPLE_CHATS.find((c) => c.kind === 'channel');
  const channelAfter = step1.chats.find((c) => c.id === channelBefore?.id);
  assert.equal(channelAfter?.isOnline, channelBefore?.isOnline);
});

