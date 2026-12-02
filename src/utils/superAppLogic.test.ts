import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCommentToPost,
  filterRubinoPosts,
  formatCallDuration,
  markAllRubinoActivityRead,
  prependRubinoActivityEvent,
  processWalletTransaction,
  toggleLikePost,
  toggleSavePost,
} from './superAppLogic';
import type { RubinoActivityEvent, RubinoPost, WalletTransaction } from '../types/rubika';

const samplePosts: RubinoPost[] = [
  {
    id: 'p1',
    authorName: 'الهام کاظمی',
    authorHandle: '@elham_photo',
    avatarInitials: 'اک',
    avatarBg: 'bg-rose-600',
    category: 'طبیعت ایران',
    location: 'دماوند، مازندران',
    imageUrl: '/test.jpg',
    caption: 'طلوع طلایی بر فراز ابرها',
    likesCount: 120,
    likedByMe: false,
    savedByMe: false,
    createdAt: '۲ ساعت پیش',
    comments: [],
  },
  {
    id: 'p2',
    authorName: 'کافه فیروزه',
    authorHandle: '@firoozeh_cafe',
    avatarInitials: 'کف',
    avatarBg: 'bg-teal-600',
    category: 'آشپزی و کافه',
    location: 'اصفهان',
    imageUrl: '/test2.jpg',
    caption: 'چای زعفرانی و پسته تازه',
    likesCount: 45,
    likedByMe: true,
    savedByMe: false,
    createdAt: '۴ ساعت پیش',
    comments: [],
  },
];

test('filterRubinoPosts filters by category', () => {
  assert.equal(filterRubinoPosts(samplePosts, 'همه').length, 2);
  assert.equal(filterRubinoPosts(samplePosts, 'طبیعت ایران').length, 1);
});

test('toggleLikePost and toggleSavePost update counters and flags', () => {
  const liked = toggleLikePost(samplePosts, 'p1');
  assert.equal(liked[0].likedByMe, true);
  assert.equal(liked[0].likesCount, 121);

  const unliked = toggleLikePost(liked, 'p1');
  assert.equal(unliked[0].likedByMe, false);
  assert.equal(unliked[0].likesCount, 120);

  const saved = toggleSavePost(unliked, 'p1');
  assert.equal(saved[0].savedByMe, true);
});

test('addCommentToPost appends non-empty comments and ignores whitespace', () => {
  const ignored = addCommentToPost(samplePosts, 'p1', 'آرش', '   ');
  assert.equal(ignored[0].comments.length, 0);

  const added = addCommentToPost(samplePosts, 'p1', 'آرش', 'فوق‌العاده زیباست!');
  assert.equal(added[0].comments.length, 1);
  assert.equal(added[0].comments[0].text, 'فوق‌العاده زیباست!');
});

test('processWalletTransaction validates amount and insufficient funds', () => {
  const initialTx: WalletTransaction[] = [];

  const badAmount = processWalletTransaction(100000, initialTx, {
    mode: 'debit',
    amount: 0,
    title: 'شارژ',
    subtitle: 'ایرانسل',
    category: 'mobile',
  });
  assert.equal(badAmount.ok, false);

  const insufficient = processWalletTransaction(40000, initialTx, {
    mode: 'debit',
    amount: 50000,
    title: 'شارژ',
    subtitle: 'ایرانسل',
    category: 'mobile',
  });
  assert.equal(insufficient.ok, false);
  assert.equal(insufficient.balance, 40000);

  const debitOk = processWalletTransaction(200000, initialTx, {
    mode: 'debit',
    amount: 50000,
    title: 'خرید شارژ ۵۰ هزار تومانی',
    subtitle: '۰۹۱۲۳۴۵۶۷۸۹',
    category: 'mobile',
  });
  assert.equal(debitOk.ok, true);
  assert.equal(debitOk.balance, 150000);
  assert.equal(debitOk.transactions.length, 1);
  assert.equal(debitOk.transactions[0].amount, -50000);

  const creditOk = processWalletTransaction(debitOk.balance, debitOk.transactions, {
    mode: 'credit',
    amount: 100000,
    title: 'افزایش موجودی کیف پول',
    subtitle: 'درگاه شاپرک',
    category: 'topup',
  });
  assert.equal(creditOk.ok, true);
  assert.equal(creditOk.balance, 250000);
});

test('formatCallDuration formats mm:ss in Persian digits', () => {
  assert.equal(formatCallDuration(65), '۰۱:۰۵');
});

test('prependRubinoActivityEvent and markAllRubinoActivityRead manage unread activity feed', () => {
  const initial: RubinoActivityEvent[] = [];
  const next = prependRubinoActivityEvent(initial, {
    type: 'like',
    actorName: 'سارا رضایی',
    actorHandle: '@sara_design',
    actorInitials: 'سر',
    actorBg: 'bg-rose-600',
    postId: 'post-1',
    postCaption: 'دماوند',
    postImageUrl: '/img.jpg',
  });
  assert.equal(next.length, 1);
  assert.equal(next[0].isRead, false);

  const read = markAllRubinoActivityRead(next);
  assert.equal(read[0].isRead, true);
});

import { getThreadedComments } from './superAppLogic';

test('toggleLikePost maintains likedByUsers and addCommentToPost + getThreadedComments build nested replies', () => {
  const actor = {
    id: 'u-1',
    name: 'Reza',
    username: '@Reza',
    avatarInitials: 'RZ',
    avatarBg: 'bg-sky-600',
  };
  const liked = toggleLikePost(samplePosts, 'p1', actor);
  assert.equal(liked[0].likedByUsers?.some((u) => u.username === '@Reza'), true);

  const unliked = toggleLikePost(liked, 'p1', actor);
  assert.equal(unliked[0].likedByUsers?.some((u) => u.username === '@Reza'), false);

  const withParent = addCommentToPost(samplePosts, 'p1', 'سهراب', 'خیلی عالیه', {
    authorHandle: '@sohrab',
  });
  const parentId = withParent[0].comments[0].id;
  const withReply = addCommentToPost(withParent, 'p1', 'الهام', 'ممنونم سهراب!', {
    parentCommentId: parentId,
    replyToAuthorName: 'سهراب',
    authorHandle: '@elham',
  });
  const threaded = getThreadedComments(withReply[0].comments);
  assert.equal(threaded.length, 1);
  assert.equal(threaded[0].replies.length, 1);
  assert.equal(threaded[0].replies[0].replyToAuthorName, 'سهراب');
});

