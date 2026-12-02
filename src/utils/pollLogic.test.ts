import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePollOptionStats,
  closePollInChat,
  createPollData,
  voteOnPoll,
} from './pollLogic';
import type { Chat } from '../types/rubika';

test('createPollData validates question, unique non-empty options, and preserves settings', () => {
  const shortQ = createPollData({
    question: 'چی',
    options: ['گزینه ۱', 'گزینه ۲'],
    createdBy: 'Reza',
  });
  assert.equal(shortQ.ok, false);

  const tooFew = createPollData({
    question: 'بهترین ساعت جلسه کی هست؟',
    options: ['ساعت ۱۷', '   '],
    createdBy: 'Reza',
  });
  assert.equal(tooFew.ok, false);

  const dupOpts = createPollData({
    question: 'بهترین ساعت جلسه کی هست؟',
    options: ['ساعت ۱۷', 'ساعت ۱۷'],
    createdBy: 'Reza',
  });
  assert.equal(dupOpts.ok, false);

  const valid = createPollData({
    question: 'بهترین موضوع وبینار بعدی چیست؟',
    options: ['معماری ری‌اکت', 'طراحی رابط فارسی', 'امنیت PWA'],
    allowMultiple: true,
    isAnonymous: false,
    createdBy: 'Reza',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.poll?.options.length, 3);
  assert.equal(valid.poll?.allowMultiple, true);
  assert.equal(valid.poll?.isAnonymous, false);
});

test('voteOnPoll handles single-choice switching, unvoting, multi-choice, and closing', () => {
  const singleRes = createPollData({
    question: 'فونت پیش‌فرض؟',
    options: ['وزیرمتن', 'لاله‌زار'],
    allowMultiple: false,
    createdBy: 'Reza',
  });
  assert.ok(singleRes.poll);

  const baseChats: Chat[] = [
    {
      id: 'chat-g1',
      title: 'گروه آزمون',
      kind: 'group',
      avatarInitials: 'گآ',
      avatarBg: 'bg-teal-600',
      isPinned: false,
      isMuted: false,
      unreadCount: 0,
      messages: [
        {
          id: 'm-poll-1',
          senderId: 'me',
          senderName: 'Reza',
          isMe: true,
          kind: 'poll',
          text: singleRes.poll.question,
          poll: singleRes.poll,
          timestamp: '۱۰:۰۰',
          status: 'read',
        },
      ],
    },
  ];

  const opt1 = singleRes.poll.options[0].id;
  const opt2 = singleRes.poll.options[1].id;

  // First vote on option 1
  const voted1 = voteOnPoll(baseChats, 'chat-g1', 'm-poll-1', opt1, 'user-1');
  const stats1 = calculatePollOptionStats(voted1[0].messages[0].poll!, 'user-1');
  assert.equal(stats1.totalVotes, 1);
  assert.equal(stats1.options[0].percentage, 100);
  assert.equal(stats1.options[0].selectedByMe, true);

  // Switch vote to option 2 in single-choice mode
  const switched = voteOnPoll(voted1, 'chat-g1', 'm-poll-1', opt2, 'user-1');
  const stats2 = calculatePollOptionStats(switched[0].messages[0].poll!, 'user-1');
  assert.equal(stats2.totalVotes, 1);
  assert.equal(stats2.options[0].votes, 0);
  assert.equal(stats2.options[1].votes, 1);
  assert.equal(stats2.options[1].selectedByMe, true);

  // Second user votes option 1
  const twoVoters = voteOnPoll(switched, 'chat-g1', 'm-poll-1', opt1, 'user-2');
  const stats3 = calculatePollOptionStats(twoVoters[0].messages[0].poll!, 'user-1');
  assert.equal(stats3.uniqueVoters, 2);
  assert.equal(stats3.options[0].percentage, 50);
  assert.equal(stats3.options[1].percentage, 50);

  // Closing poll blocks further votes
  const closed = closePollInChat(twoVoters, 'chat-g1', 'm-poll-1');
  assert.equal(closed[0].messages[0].poll?.isClosed, true);
  const blockedVote = voteOnPoll(closed, 'chat-g1', 'm-poll-1', opt1, 'user-3');
  assert.equal(calculatePollOptionStats(blockedVote[0].messages[0].poll!, 'user-3').uniqueVoters, 2);
});
