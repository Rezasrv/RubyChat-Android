import test from 'node:test';
import assert from 'node:assert/strict';
import type { Chat } from '../types/rubika';
import {
  buildExportFilename,
  formatChatHistoryAsJson,
  formatChatHistoryAsText,
} from './chatExportLogic';

const sampleChat: Chat = {
  id: 'chat-sara',
  title: 'سارا رضایی',
  kind: 'direct',
  peerUsername: '@sara_design',
  avatarInitials: 'سر',
  avatarBg: 'bg-rose-600',
  isPinned: true,
  isMuted: false,
  unreadCount: 0,
  messages: [
    {
      id: 'm1',
      senderId: 'chat-sara',
      senderName: 'سارا رضایی',
      isMe: false,
      kind: 'text',
      text: 'سلام آرش، فایل آماده شد.',
      timestamp: '۱۰:۱۲',
      status: 'read',
    },
    {
      id: 'm2',
      senderId: 'me',
      senderName: 'آرش محمدی',
      isMe: true,
      kind: 'text',
      text: 'ممنون! الان بررسی می‌کنم.',
      timestamp: '۱۰:۱۵',
      status: 'read',
      isEdited: true,
      replyTo: {
        messageId: 'm1',
        senderName: 'سارا رضایی',
        snippet: 'سلام آرش، فایل آماده شد.',
      },
      reactions: [{ emoji: '❤️', count: 1, reactedByMe: false }],
    },
    {
      id: 'm3',
      senderId: 'chat-sara',
      senderName: 'سارا رضایی',
      isMe: false,
      kind: 'video',
      videoPosterUrl: '/src/assets/images/cafe.jpg',
      videoDurationSec: 18,
      text: 'پیش‌نمایش ویدیو',
      timestamp: '۱۰:۲۰',
      status: 'delivered',
    },
  ],
};

test('buildExportFilename produces safe lowercase json/txt names', () => {
  assert.equal(buildExportFilename(sampleChat, 'json'), 'rubichat-sara_design-history.json');
  assert.equal(buildExportFilename(sampleChat, 'txt'), 'rubichat-sara_design-history.txt');
});

test('formatChatHistoryAsJson serializes metadata, count, and messages', () => {
  const jsonStr = formatChatHistoryAsJson(sampleChat, '2026-11-16T10:30:00.000Z');
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.chat.id, 'chat-sara');
  assert.equal(parsed.chat.title, 'سارا رضایی');
  assert.equal(parsed.messageCount, 3);
  assert.equal(parsed.messages[1].isEdited, true);
  assert.equal(parsed.messages[1].replyTo.messageId, 'm1');
  assert.equal(parsed.messages[2].media.type, 'video');
  assert.equal(parsed.messages[2].media.durationSec, 18);
});

test('formatChatHistoryAsText creates readable transcript with flags and replies', () => {
  const txt = formatChatHistoryAsText(sampleChat, '۱۴۰۵/۰۸/۲۵');
  assert.ok(txt.includes('تاریخچه گفتگوی روبی‌چت: سارا رضایی'));
  assert.ok(txt.includes('[۱۰:۱۲] سارا رضایی: سلام آرش، فایل آماده شد.'));
  assert.ok(txt.includes('پاسخ به سارا رضایی'));
  assert.ok(txt.includes('آرش محمدی (ویرایش‌شده): ممنون! الان بررسی می‌کنم.'));
  assert.ok(txt.includes('[ویدیو 18 ثانیه] پیش‌نمایش ویدیو'));
});

test('formatChatHistoryAsText handles empty chat messages gracefully', () => {
  const emptyChat: Chat = { ...sampleChat, messages: [] };
  const txt = formatChatHistoryAsText(emptyChat, '۱۴۰۵/۰۸/۲۵');
  assert.ok(txt.includes('هیچ پیامی در این گفتگو ثبت نشده است.'));
});
