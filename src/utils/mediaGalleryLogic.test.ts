import test from 'node:test';
import assert from 'node:assert/strict';
import type { Chat } from '../types/rubika';
import { countChatMedia, extractChatMediaGallery } from './mediaGalleryLogic';

const mediaChat: Chat = {
  id: 'chat-media',
  title: 'گروه آزمایشی',
  kind: 'group',
  avatarInitials: 'گآ',
  avatarBg: 'bg-sky-600',
  isPinned: false,
  isMuted: false,
  unreadCount: 0,
  messages: [
    {
      id: 'm1',
      senderId: 'u1',
      senderName: 'سارا',
      isMe: false,
      kind: 'text',
      text: 'سلام',
      timestamp: '۰۹:۰۰',
      status: 'read',
    },
    {
      id: 'm2',
      senderId: 'u1',
      senderName: 'سارا',
      isMe: false,
      kind: 'image',
      imageUrl: '/img/photo1.jpg',
      text: 'عکس شیراز',
      timestamp: '۰۹:۰۵',
      status: 'read',
    },
    {
      id: 'm3',
      senderId: 'me',
      senderName: 'آرش',
      isMe: true,
      kind: 'video',
      videoPosterUrl: '/img/poster1.jpg',
      videoDurationSec: 22,
      text: 'ویدیو طبیعت',
      timestamp: '۰۹:۱۰',
      status: 'delivered',
    },
    {
      id: 'm4',
      senderId: 'u2',
      senderName: 'امیر',
      isMe: false,
      kind: 'voice',
      voiceDurationSec: 8,
      text: 'ویس',
      timestamp: '۰۹:۱۲',
      status: 'read',
    },
  ],
};

test('countChatMedia counts images and videos separately and in total', () => {
  assert.deepEqual(countChatMedia(mediaChat), { total: 2, images: 1, videos: 1 });
  assert.deepEqual(countChatMedia(null), { total: 0, images: 0, videos: 0 });
});

test('extractChatMediaGallery returns all, image-only, and video-only items', () => {
  const all = extractChatMediaGallery(mediaChat, 'all');
  assert.equal(all.length, 2);
  assert.equal(all[0].mediaType, 'image');
  assert.equal(all[1].mediaType, 'video');

  const images = extractChatMediaGallery(mediaChat, 'image');
  assert.equal(images.length, 1);
  assert.equal(images[0].messageId, 'm2');
  assert.equal(images[0].url, '/img/photo1.jpg');

  const videos = extractChatMediaGallery(mediaChat, 'video');
  assert.equal(videos.length, 1);
  assert.equal(videos[0].messageId, 'm3');
  assert.equal(videos[0].durationSec, 22);
  assert.equal(videos[0].posterUrl, '/img/poster1.jpg');
});
