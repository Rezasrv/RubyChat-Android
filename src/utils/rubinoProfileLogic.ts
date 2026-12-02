import type {
  AppAccount,
  BirthDateVisibility,
  Chat,
  DirectoryUser,
  RubinoPost,
  UserProfile,
} from '../types/rubika';
import { resolveBirthDateVisibility } from './birthDateLogic';

export interface RubinoUserSummary {
  isMe: boolean;
  name: string;
  username: string;
  bio: string;
  avatarInitials: string;
  avatarBg: string;
  avatarUrl?: string;
  isOnline: boolean;
  isVerified: boolean;
  isPrivate: boolean;
  disableIncomingMessages: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  birthDateLabel?: string;
  showBirthDate?: boolean;
  birthDateVisibility?: BirthDateVisibility;
  posts: RubinoPost[];
  directoryUser?: DirectoryUser;
}

export interface RubinoUserConnections {
  isSelf: boolean;
  targetName: string;
  targetHandle: string;
  followersCount: number;
  followingCount: number;
  followers: DirectoryUser[];
  following: DirectoryUser[];
}

export function normalizeRubinoHandle(handle: string): string {
  const trimmed = handle.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

export function canViewRubinoPost(
  post: RubinoPost,
  params: {
    viewerHandle: string;
    isOwner?: boolean;
    directoryUsers: DirectoryUser[];
    chats: Chat[];
  }
): boolean {
  const scope = post.visibilityScope ?? 'everyone';
  if (scope === 'everyone') return true;
  if (params.isOwner) return true;

  const viewer = normalizeRubinoHandle(params.viewerHandle);
  const author = normalizeRubinoHandle(post.authorHandle);
  if (viewer && author && viewer === author) return true;

  if (scope === 'nobody') return false;

  // 'contacts': allowed if viewer has a direct chat with author or follows them in directory
  const inContactsDir = params.directoryUsers.some(
    (u) => !u.isDeletedByUser && normalizeRubinoHandle(u.username) === author && u.isFollowing
  );
  if (inContactsDir) return true;

  const hasDirectChat = params.chats.some(
    (c) =>
      c.kind === 'direct' &&
      !c.isDeletedByUser &&
      normalizeRubinoHandle(c.peerUsername ?? '') === author
  );
  return hasDirectChat;
}

export function sanitizeLegacyAccountStats(account: AppAccount): AppAccount {
  // Strip known seeded/test inflated counts on owner or migrated accounts
  if (
    account.id === 'acc-owner' &&
    (account.followersCount === 4850 || account.followingCount === 121)
  ) {
    return {
      ...account,
      followersCount: 0,
      followingCount: 0,
    };
  }
  return account;
}

export function resolveRubinoProfileSummary(
  targetHandle: string,
  params: {
    profile: UserProfile;
    activeAccount: AppAccount;
    directoryUsers: DirectoryUser[];
    posts: RubinoPost[];
  }
): RubinoUserSummary | null {
  const normalizedTarget = normalizeRubinoHandle(targetHandle);
  if (!normalizedTarget) return null;

  const { profile, activeAccount, directoryUsers, posts } = params;
  const myHandle = normalizeRubinoHandle(profile.username);

  const userPosts = posts.filter(
    (p) => normalizeRubinoHandle(p.authorHandle) === normalizedTarget
  );

  if (normalizedTarget === myHandle) {
    const followedDirCount = directoryUsers.filter((u) => !u.isDeletedByUser && u.isFollowing).length;
    const visibility = resolveBirthDateVisibility(
      profile.showBirthDate,
      profile.birthDateVisibility
    );
    return {
      isMe: true,
      name: profile.name,
      username: profile.username,
      bio: profile.bio,
      avatarInitials: profile.avatarInitials,
      avatarBg: activeAccount.avatarBg || 'bg-teal-600',
      avatarUrl:
        profile.rubinoAvatarUrl ??
        activeAccount.rubinoAvatarUrl ??
        profile.avatarUrl ??
        activeAccount.avatarUrl,
      isOnline: true,
      isVerified: Boolean(profile.isPremium),
      isPrivate: profile.isPrivateRubino,
      disableIncomingMessages: profile.disableIncomingMessages,
      followersCount: activeAccount.followersCount ?? 0,
      followingCount: followedDirCount + (activeAccount.followingCount ?? 0),
      postsCount: userPosts.length,
      birthDateLabel: profile.birthDateLabel,
      showBirthDate: visibility !== 'nobody',
      birthDateVisibility: visibility,
      posts: userPosts,
    };
  }

  const dirUser = directoryUsers.find(
    (u) => normalizeRubinoHandle(u.username) === normalizedTarget
  );

  if (dirUser) {
    if (dirUser.isDeletedByUser) {
      return null;
    }
    const samplePost = userPosts[0];
    const visibility = resolveBirthDateVisibility(
      dirUser.showBirthDate,
      dirUser.birthDateVisibility
    );
    return {
      isMe: false,
      name: dirUser.name,
      username: dirUser.username,
      bio: dirUser.bio,
      avatarInitials: dirUser.avatarInitials,
      avatarBg: dirUser.avatarBg,
      avatarUrl: dirUser.avatarUrl,
      isOnline: dirUser.isOnline,
      isVerified: Boolean(samplePost?.isVerified),
      isPrivate: dirUser.isPrivateRubino,
      disableIncomingMessages: dirUser.disableIncomingMessages,
      followersCount: dirUser.followersCount ?? 0,
      followingCount: 0,
      postsCount: userPosts.length,
      birthDateLabel: dirUser.birthDateLabel,
      showBirthDate: visibility !== 'nobody',
      birthDateVisibility: visibility,
      posts: userPosts,
      directoryUser: dirUser,
    };
  }

  const samplePost = userPosts[0];
  if (!samplePost) return null;

  return {
    isMe: false,
    name: samplePost.authorName,
    username: samplePost.authorHandle,
    bio: '',
    avatarInitials: samplePost.avatarInitials,
    avatarBg: samplePost.avatarBg,
    avatarUrl: samplePost.avatarUrl,
    isOnline: false,
    isVerified: Boolean(samplePost.isVerified),
    isPrivate: false,
    disableIncomingMessages: false,
    followersCount: 0,
    followingCount: 0,
    postsCount: userPosts.length,
    posts: userPosts,
  };
}

export function buildRubinoUserConnections(
  summary: RubinoUserSummary,
  params: {
    directoryUsers: DirectoryUser[];
    activeAccount: AppAccount;
  }
): RubinoUserConnections {
  const targetHandleNorm = normalizeRubinoHandle(summary.username);
  const { directoryUsers, activeAccount } = params;

  if (summary.isMe) {
    const activeDirectory = directoryUsers.filter((u) => !u.isDeletedByUser);
    const following = activeDirectory.filter((u) => u.isFollowing);
    return {
      isSelf: true,
      targetName: summary.name,
      targetHandle: summary.username,
      followersCount: activeAccount.followersCount ?? 0,
      followingCount: following.length + (activeAccount.followingCount ?? 0),
      followers: [],
      following,
    };
  }

  const realFollowers = directoryUsers.filter(
    (u) => !u.isDeletedByUser && normalizeRubinoHandle(u.username) !== targetHandleNorm && u.isFollowing
  );

  return {
    isSelf: false,
    targetName: summary.name,
    targetHandle: summary.username,
    followersCount: summary.followersCount,
    followingCount: summary.followingCount,
    followers: summary.followersCount > 0 ? realFollowers.slice(0, summary.followersCount) : [],
    following: [],
  };
}

