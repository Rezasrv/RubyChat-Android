import test from 'node:test';
import assert from 'node:assert/strict';
import type { Chat, GroupMember } from '../types/rubika';
import {
  buildChatJoinQrPayload,
  buildUserQrPayload,
  generateQrMatrix,
  joinPublicChatBySlug,
  parseRubiChatQrPayload,
} from './qrLogic';

const SAMPLE_CHATS: Chat[] = [
  {
    id: 'chat-channel-news',
    title: 'استارتاپ تک ایران',
    kind: 'channel',
    handle: '@tech_startup_ir',
    inviteLink: 'rubichat.ir/c/tech_startup_ir',
    avatarInitials: 'ا',
    avatarBg: 'bg-slate-900',
    isPinned: false,
    isMuted: false,
    unreadCount: 0,
    messages: [],
  },
];

const currentMember: GroupMember = {
  id: 'acc-test',
  name: 'آرش محمدی',
  username: '@arash_mohammadi',
  phone: '09123456789',
  avatarInitials: 'آم',
  avatarBg: 'bg-slate-900',
  role: 'member',
};

test('generateQrMatrix produces deterministic 25x25 matrix with 3 finder patterns', () => {
  const m1 = generateQrMatrix('rubichat://user/@arash_mohammadi');
  const m2 = generateQrMatrix('rubichat://user/@arash_mohammadi');
  const m3 = generateQrMatrix('rubichat://join/tech_startup_ir');

  assert.equal(m1.length, 25);
  assert.equal(m1[0].length, 25);
  assert.deepEqual(m1, m2);
  assert.notDeepEqual(m1, m3);
  // Top-left 7x7 finder outer and center modules
  assert.equal(m1[0][0], true);
  assert.equal(m1[3][3], true);
  assert.equal(m1[1][1], false);
});

test('build and parse QR payloads for users and public communities', () => {
  const userQr = buildUserQrPayload('@sara_design');
  assert.equal(userQr, 'rubichat://user/@sara_design');
  assert.deepEqual(parseRubiChatQrPayload(userQr), {
    type: 'user',
    username: '@sara_design',
  });

  const techNewsChannel = SAMPLE_CHATS.find((c) => c.id === 'chat-channel-news');
  assert.ok(techNewsChannel);
  const channelQr = buildChatJoinQrPayload(techNewsChannel);
  assert.equal(channelQr, 'rubichat://join/tech_startup_ir');
  assert.deepEqual(parseRubiChatQrPayload(channelQr), {
    type: 'join',
    slug: 'tech_startup_ir',
  });

  assert.deepEqual(parseRubiChatQrPayload('https://rubichat.ir/join/devs_iran'), {
    type: 'join',
    slug: 'devs_iran',
  });

  assert.deepEqual(parseRubiChatQrPayload('@amir_dev'), {
    type: 'user',
    username: '@amir_dev',
  });

  assert.equal(parseRubiChatQrPayload('not valid qr').type, 'invalid');
});

test('joinPublicChatBySlug joins discoverable public preset and opens existing public chats', () => {
  const joinNew = joinPublicChatBySlug(SAMPLE_CHATS, 'iran_ai_hub', currentMember);
  assert.equal(joinNew.ok, true);
  assert.equal(joinNew.joinedNew, true);
  assert.equal(joinNew.targetChat?.title, 'انجمن هوش مصنوعی ایران');
  assert.equal(joinNew.chats.length, SAMPLE_CHATS.length + 1);

  const joinExisting = joinPublicChatBySlug(SAMPLE_CHATS, 'tech_startup_ir', currentMember);
  assert.equal(joinExisting.ok, true);
  assert.equal(joinExisting.targetChat?.id, 'chat-channel-news');
});
