import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_ACCOUNTS, INITIAL_PROFILE } from '../data/seedData';
import type { AppAccount, DirectoryUser, RubinoPost } from '../types/rubika';
import {
  buildRubinoUserConnections,
  canViewRubinoPost,
  normalizeRubinoHandle,
  resolveRubinoProfileSummary,
  sanitizeLegacyAccountStats,
} from './rubinoProfileLogic';

const SAMPLE_MEMBER_ACCOUNT: AppAccount = {
  id: 'acc-member',
  name: 'آرش محمدی',
  username: '@arash_mohammadi',
  phone: '09123456789',
  password: 'password123',
  twoFactorEnabled: true,
  twoFactorPin: '1234',
  avatarInitials: 'آم',
  avatarBg: 'bg-slate-900',
  followersCount: 150,
  followingCount: 40,
  isPrivateRubino: false,
  disableIncomingMessages: false,
  bio: 'طراح رابط کاربری',
};

const SAMPLE_DIRECTORY_USERS: DirectoryUser[] = [
  {
    id: 'dir-1',
    name: 'نیلوفر کریمی',
    username: '@niloofar_k',
    phone: '09121112233',
    avatarInitials: 'نک',
    avatarBg: 'bg-slate-800',
    isOnline: false,
    isFollowing: false,
    followersCount: 940,
    bio: 'عکاس و تولیدکننده محتوا',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
  {
    id: 'dir-2',
    name: 'امیرحسین راد',
    username: '@amir_dev',
    phone: '09129998877',
    avatarInitials: 'ار',
    avatarBg: 'bg-slate-900',
    isOnline: true,
    isFollowing: true,
    followersCount: 512,
    bio: 'برنامه‌نویس',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
  {
    id: 'dir-3',
    name: 'سارا هنری',
    username: '@sara_art',
    phone: '09127776655',
    avatarInitials: 'سه',
    avatarBg: 'bg-slate-700',
    isOnline: false,
    isFollowing: false,
    followersCount: 410,
    bio: 'تصویرگر',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
];

const SAMPLE_RUBINO_POSTS: RubinoPost[] = [
  {
    id: 'post-fixture-1',
    authorName: 'آرش محمدی',
    authorHandle: '@arash_mohammadi',
    avatarInitials: 'آم',
    avatarBg: 'bg-slate-900',
    category: 'تکنولوژی',
    location: 'تهران',
    imageUrl: '/api/media/sample-1',
    caption: 'طراحی جدید رابط کاربری',
    likesCount: 42,
    likedByMe: false,
    savedByMe: false,
    createdAt: 'امروز',
    comments: [],
  },
  {
    id: 'post-fixture-2',
    authorName: 'کافه فیروزه اصفهان',
    authorHandle: '@firoozeh_isfahan',
    avatarInitials: 'کف',
    avatarBg: 'bg-slate-800',
    category: 'آشپزی و کافه',
    location: 'اصفهان',
    imageUrl: '/api/media/sample-2',
    caption: 'معماری فیروزه‌ای میدان نقش جهان',
    likesCount: 128,
    likedByMe: false,
    savedByMe: false,
    createdAt: 'امروز',
    comments: [],
  },
];

describe('rubinoProfileLogic', () => {
  it('normalizes handles cleanly regardless of @ prefix or casing', () => {
    assert.equal(normalizeRubinoHandle('Sara_Design'), '@sara_design');
    assert.equal(normalizeRubinoHandle(' @elham_nature '), '@elham_nature');
    assert.equal(normalizeRubinoHandle(''), '');
  });

  it('resolves own Rubino profile with post count, followers, and avatarUrl', () => {
    const summary = resolveRubinoProfileSummary(SAMPLE_MEMBER_ACCOUNT.username, {
      profile: {
        ...INITIAL_PROFILE,
        name: SAMPLE_MEMBER_ACCOUNT.name,
        username: SAMPLE_MEMBER_ACCOUNT.username,
        phone: SAMPLE_MEMBER_ACCOUNT.phone,
        avatarUrl: 'data:image/png;base64,abc',
        isPremium: true,
      },
      activeAccount: SAMPLE_MEMBER_ACCOUNT,
      directoryUsers: SAMPLE_DIRECTORY_USERS,
      posts: SAMPLE_RUBINO_POSTS,
    });

    assert.ok(summary);
    assert.equal(summary.isMe, true);
    assert.equal(summary.name, SAMPLE_MEMBER_ACCOUNT.name);
    assert.equal(summary.avatarUrl, 'data:image/png;base64,abc');
    assert.equal(summary.postsCount, 1);
    assert.equal(summary.followersCount, SAMPLE_MEMBER_ACCOUNT.followersCount);

    const ownerSummary = resolveRubinoProfileSummary(INITIAL_PROFILE.username, {
      profile: {
        ...INITIAL_PROFILE,
        avatarUrl: 'data:image/png;base64,settingsAvatar',
        rubinoAvatarUrl: 'data:image/png;base64,rubinoAvatar',
      },
      activeAccount: INITIAL_ACCOUNTS[0],
      directoryUsers: SAMPLE_DIRECTORY_USERS,
      posts: SAMPLE_RUBINO_POSTS,
    });
    assert.ok(ownerSummary);
    assert.equal(ownerSummary.isMe, true);
    assert.equal(ownerSummary.name, 'Reza');
    assert.equal(ownerSummary.avatarUrl, 'data:image/png;base64,rubinoAvatar');
    assert.equal(ownerSummary.followersCount, INITIAL_ACCOUNTS[0].followersCount);
  });

  it('resolves directory user Rubino profile even when opened from direct chat info modal', () => {
    const summary = resolveRubinoProfileSummary('niloofar_k', {
      profile: INITIAL_PROFILE,
      activeAccount: INITIAL_ACCOUNTS[0],
      directoryUsers: SAMPLE_DIRECTORY_USERS,
      posts: SAMPLE_RUBINO_POSTS,
    });

    assert.ok(summary);
    assert.equal(summary.isMe, false);
    assert.equal(summary.name, 'نیلوفر کریمی');
    assert.equal(summary.followersCount, 940);
    assert.ok(summary.directoryUser);
    assert.equal(summary.postsCount, 0);

    const conns = buildRubinoUserConnections(summary, {
      directoryUsers: SAMPLE_DIRECTORY_USERS,
      activeAccount: INITIAL_ACCOUNTS[0],
    });
    assert.equal(conns.targetName, 'نیلوفر کریمی');
    assert.equal(conns.followersCount, 940);
    assert.equal(
      conns.followers.some((u) => normalizeRubinoHandle(u.username) === '@niloofar_k'),
      false
    );
  });

  it('resolves post-only creator Rubino profiles without fabricated follower counts', () => {
    const summary = resolveRubinoProfileSummary('@firoozeh_isfahan', {
      profile: INITIAL_PROFILE,
      activeAccount: INITIAL_ACCOUNTS[0],
      directoryUsers: SAMPLE_DIRECTORY_USERS,
      posts: SAMPLE_RUBINO_POSTS,
    });

    assert.ok(summary);
    assert.equal(summary.isMe, false);
    assert.equal(summary.name, 'کافه فیروزه اصفهان');
    assert.equal(summary.postsCount, 1);
    assert.equal(summary.followersCount, 0);

    const conns = buildRubinoUserConnections(summary, {
      directoryUsers: SAMPLE_DIRECTORY_USERS,
      activeAccount: INITIAL_ACCOUNTS[0],
    });
    assert.equal(conns.followers.length, 0);
    assert.equal(conns.following.length, 0);
  });

  it('enforces everyone / contacts / nobody post visibility scopes and sanitizes inflated owner counts', () => {
    const dirtyOwner: AppAccount = {
      ...INITIAL_ACCOUNTS[0],
      followersCount: 4850,
      followingCount: 121,
    };
    const cleaned = sanitizeLegacyAccountStats(dirtyOwner);
    assert.equal(cleaned.followersCount, 0);
    assert.equal(cleaned.followingCount, 0);

    const contactsPost: RubinoPost = {
      ...SAMPLE_RUBINO_POSTS[0],
      authorHandle: '@amir_dev',
      visibilityScope: 'contacts',
    };
    const privatePost: RubinoPost = {
      ...SAMPLE_RUBINO_POSTS[0],
      authorHandle: '@niloofar_k',
      visibilityScope: 'nobody',
    };

    assert.equal(
      canViewRubinoPost(contactsPost, {
        viewerHandle: '@sara_art',
        directoryUsers: SAMPLE_DIRECTORY_USERS,
        chats: [],
      }),
      true
    );
    assert.equal(
      canViewRubinoPost(privatePost, {
        viewerHandle: '@sara_art',
        directoryUsers: SAMPLE_DIRECTORY_USERS,
        chats: [],
      }),
      false
    );
    assert.equal(
      canViewRubinoPost(privatePost, {
        viewerHandle: '@niloofar_k',
        directoryUsers: SAMPLE_DIRECTORY_USERS,
        chats: [],
      }),
      true
    );
  });
});


