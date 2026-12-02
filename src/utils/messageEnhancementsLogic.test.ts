import test from 'node:test';
import assert from 'node:assert/strict';
import type { Chat, Message } from '../types/rubika';
import {
  deliverDueScheduledMessages,
  deliverScheduledMessageNow,
  findMatchingMessageIds,
  getDefaultScheduleInputs,
  parseLocalDateTimeInputs,
  setChatDraft,
  splitHighlightParts,
} from './messageEnhancementsLogic';

const SAMPLE_MESSAGES: Message[] = [
  {
    id: 'm1',
    senderId: 'sara',
    senderName: 'سارا',
    isMe: false,
    kind: 'text',
    text: 'فایل طراحی نهایی رو فرستادم',
    timestamp: '۱۰:۱۰',
    status: 'read',
  },
  {
    id: 'm2',
    senderId: 'me',
    senderName: 'آرش',
    isMe: true,
    kind: 'text',
    text: 'ممنون، طراحی خیلی تمیز شده!',
    timestamp: '۱۰:۱۲',
    status: 'read',
  },
  {
    id: 'm3',
    senderId: 'sara',
    senderName: 'سارا',
    isMe: false,
    kind: 'text',
    text: 'جلسه ساعت ۱۷ برقراره',
    timestamp: '۱۰:۱۵',
    status: 'read',
  },
];

test('findMatchingMessageIds returns matching message IDs in order and handles empty queries', () => {
  assert.deepEqual(findMatchingMessageIds(SAMPLE_MESSAGES, ''), []);
  assert.deepEqual(findMatchingMessageIds(SAMPLE_MESSAGES, 'طراحی'), ['m1', 'm2']);
  assert.deepEqual(findMatchingMessageIds(SAMPLE_MESSAGES, 'جلسه'), ['m3']);
  assert.deepEqual(findMatchingMessageIds(SAMPLE_MESSAGES, 'ناموجود'), []);
});

test('splitHighlightParts isolates matching substrings safely including regex special chars', () => {
  const parts = splitHighlightParts('سلام دنیا! سلام روبیکا', 'سلام');
  assert.equal(parts.filter((p) => p.isMatch).length, 2);
  assert.equal(parts.map((p) => p.text).join(''), 'سلام دنیا! سلام روبیکا');

  const safeParts = splitHighlightParts('آیدی @test.ir است', '@test.ir');
  assert.deepEqual(
    safeParts.map((p) => ({ text: p.text, isMatch: p.isMatch })),
    [
      { text: 'آیدی ', isMatch: false },
      { text: '@test.ir', isMatch: true },
      { text: ' است', isMatch: false },
    ]
  );
});

test('parseLocalDateTimeInputs validates future timestamps and rejects past or invalid dates', () => {
  const now = new Date(2026, 10, 15, 10, 0, 0, 0).getTime();

  const past = parseLocalDateTimeInputs('2026-11-15', '09:50', now);
  assert.equal(past.ok, false);

  const empty = parseLocalDateTimeInputs('', '12:00', now);
  assert.equal(empty.ok, false);

  const future = parseLocalDateTimeInputs('2026-11-15', '12:30', now);
  assert.equal(future.ok, true);
  assert.ok(typeof future.scheduledAt === 'number' && future.scheduledAt > now);

  const defaults = getDefaultScheduleInputs(45, new Date(now));
  assert.equal(defaults.date, '2026-11-15');
  assert.equal(defaults.time, '10:45');
});

test('deliverDueScheduledMessages and deliverScheduledMessageNow transition due scheduled messages', () => {
  const now = new Date(2026, 10, 15, 12, 0, 0, 0).getTime();
  const baseChat: Chat = {
    id: 'c1',
    title: 'سارا',
    kind: 'direct',
    avatarInitials: 'س',
    avatarBg: 'bg-teal-600',
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [
      {
        id: 'ms1',
        senderId: 'me',
        senderName: 'آرش',
        isMe: true,
        kind: 'text',
        text: 'یادآوری جلسه',
        timestamp: '۱۲:۰۰',
        status: 'scheduled',
        scheduledAt: now - 1000,
        scheduledLabel: '۲۵ آبان · ۱۲:۰۰',
      },
      {
        id: 'ms2',
        senderId: 'me',
        senderName: 'آرش',
        isMe: true,
        kind: 'text',
        text: 'پیام فردا',
        timestamp: '۰۹:۰۰',
        status: 'scheduled',
        scheduledAt: now + 86_400_000,
        scheduledLabel: '۲۶ آبان · ۰۹:۰۰',
      },
    ],
  };

  const res = deliverDueScheduledMessages([baseChat], now);
  assert.equal(res.deliveredItems.length, 1);
  assert.equal(res.deliveredItems[0].text, 'یادآوری جلسه');
  assert.equal(res.chats[0].messages[0].status, 'delivered');
  assert.equal(res.chats[0].messages[1].status, 'scheduled');

  const forced = deliverScheduledMessageNow(res.chats, 'c1', 'ms2', '۱۲:۰۵');
  assert.equal(forced[0].messages[1].status, 'delivered');
  assert.equal(forced[0].messages[1].timestamp, '۱۲:۰۵');
});

test('setChatDraft stores non-empty drafts per chat and removes cleared drafts', () => {
  let drafts: Record<string, string> = {};
  drafts = setChatDraft(drafts, 'chat-1', 'سلام');
  drafts = setChatDraft(drafts, 'chat-2', 'گزارش فردا');
  assert.equal(drafts['chat-1'], 'سلام');
  assert.equal(drafts['chat-2'], 'گزارش فردا');

  drafts = setChatDraft(drafts, 'chat-1', '');
  assert.equal('chat-1' in drafts, false);
  assert.equal(drafts['chat-2'], 'گزارش فردا');
});

import { computeNextRecurringTimestamp, formatRecurrenceLabel } from './messageEnhancementsLogic';

test('deliverDueScheduledMessages delivers recurring message copy and schedules next occurrence', () => {
  const now = new Date(2026, 10, 15, 12, 0, 0, 0).getTime();
  const baseChat: Chat = {
    id: 'c-rec',
    title: 'تیم محصول',
    kind: 'group',
    avatarInitials: 'تم',
    avatarBg: 'bg-teal-600',
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [
      {
        id: 'm-rec-1',
        senderId: 'me',
        senderName: 'آرش',
        isMe: true,
        kind: 'text',
        text: 'گزارش روزانه تیم ساعت ۱۲',
        timestamp: '۱۲:۰۰',
        status: 'scheduled',
        scheduledAt: now - 1000,
        scheduledLabel: '۲۵ آبان · ۱۲:۰۰',
        scheduleRecurrence: 'daily',
      },
    ],
  };

  assert.equal(formatRecurrenceLabel('daily'), 'تکرار روزانه');
  const nextTs = computeNextRecurringTimestamp(now - 1000, 'daily', now);
  assert.equal(nextTs, now - 1000 + 24 * 60 * 60 * 1000);

  const res = deliverDueScheduledMessages([baseChat], now);
  assert.equal(res.deliveredItems.length, 1);
  assert.equal(res.chats[0].messages.length, 2);
  assert.equal(res.chats[0].messages[0].status, 'delivered');
  assert.equal(res.chats[0].messages[1].status, 'scheduled');
  assert.equal(res.chats[0].messages[1].scheduleRecurrence, 'daily');
  assert.ok((res.chats[0].messages[1].scheduledAt ?? 0) > now);
});

