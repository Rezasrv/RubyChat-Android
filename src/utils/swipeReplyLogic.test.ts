import test from 'node:test';
import assert from 'node:assert/strict';
import type { Message } from '../types/rubika';
import {
  buildReplyPreviewFromMessage,
  computeSwipeOffset,
  MAX_SWIPE_OFFSET_PX,
  shouldTriggerSwipeReply,
} from './swipeReplyLogic';

test('computeSwipeOffset ignores mostly vertical scrolling and clamps horizontal swipe', () => {
  assert.equal(computeSwipeOffset(8, 35), 0);
  assert.equal(computeSwipeOffset(40, 5), 31);
  assert.equal(computeSwipeOffset(200, 0), MAX_SWIPE_OFFSET_PX);
  assert.equal(computeSwipeOffset(-200, 0), -MAX_SWIPE_OFFSET_PX);
});

test('shouldTriggerSwipeReply triggers only when horizontal swipe exceeds threshold cleanly', () => {
  assert.equal(shouldTriggerSwipeReply(60, 10), true);
  assert.equal(shouldTriggerSwipeReply(-55, 8), true);
  assert.equal(shouldTriggerSwipeReply(30, 5), false);
  assert.equal(shouldTriggerSwipeReply(52, 70), false);
});

test('buildReplyPreviewFromMessage builds descriptive snippet for text and non-text kinds', () => {
  const textMsg: Message = {
    id: 'm1',
    senderId: 'u1',
    senderName: 'سارا رضایی',
    isMe: false,
    kind: 'text',
    text: 'سلام، فایل ارسال شد',
    timestamp: '۱۰:۰۰',
    status: 'read',
  };
  assert.deepEqual(buildReplyPreviewFromMessage(textMsg), {
    messageId: 'm1',
    senderName: 'سارا رضایی',
    snippet: 'سلام، فایل ارسال شد',
  });

  const stickerMsg: Message = {
    id: 'm2',
    senderId: 'u1',
    senderName: 'امیرحسین',
    isMe: false,
    kind: 'sticker',
    text: '',
    stickerTitle: 'سلام پرانرژی',
    timestamp: '۱۰:۰۱',
    status: 'read',
  };
  assert.equal(buildReplyPreviewFromMessage(stickerMsg).snippet, 'استیکر: سلام پرانرژی');
});
