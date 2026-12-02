import type {
  Chat,
  DirectoryUser,
  Message,
  ModerationReport,
  RubinoPost,
  Story,
  SupportTicket,
} from '../types/rubika';

function normHandle(raw?: string): string {
  if (!raw) return '';
  const cleaned = raw.trim().toLowerCase();
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

export function applyServerPresenceSnapshot(
  chats: Chat[],
  directoryUsers: DirectoryUser[],
  onlineUsernames: string[],
  lastSeenByUsername: Record<string, string>
): { chats: Chat[]; directoryUsers: DirectoryUser[] } {
  const onlineSet = new Set(onlineUsernames.map((u) => normHandle(u)).filter(Boolean));

  const resolveOfflineSeen = (serverLabel?: string, existingLabel?: string, fallback = 'آفلاین') => {
    const cleanServer = serverLabel?.trim();
    if (cleanServer && cleanServer !== 'آنلاین') return cleanServer;
    const cleanExisting = existingLabel?.trim();
    if (cleanExisting && cleanExisting !== 'آنلاین') return cleanExisting;
    return fallback;
  };

  const nextUsers = directoryUsers.map((u) => {
    const handle = normHandle(u.username);
    if (!handle) return u;
    const online = onlineSet.has(handle);
    const lastSeen = online
      ? 'آنلاین'
      : resolveOfflineSeen(lastSeenByUsername[handle], u.lastSeenLabel, 'آفلاین');
    return {
      ...u,
      isOnline: online,
      lastSeenLabel: lastSeen,
    };
  });

  const nextChats = chats.map((c) => {
    if (c.kind !== 'direct' || c.isPermanentlyBanned) return c;
    const handle = normHandle(c.peerUsername);
    if (!handle) return c;
    const online = onlineSet.has(handle);
    return {
      ...c,
      isOnline: online,
      lastSeenText: online
        ? 'آنلاین'
        : resolveOfflineSeen(lastSeenByUsername[handle], c.lastSeenText, 'آخرین بازدید اخیراً'),
    };
  });

  return { chats: nextChats, directoryUsers: nextUsers };
}

export function buildCanonicalDirectChatId(usernameA?: string, usernameB?: string): string {
  const a = normHandle(usernameA).replace(/^@/, '');
  const b = normHandle(usernameB).replace(/^@/, '');
  if (!a || !b) return '';
  return `chat-dm--${[a, b].sort().join('--')}`;
}

export function mergeIncomingChatMessage(
  chats: Chat[],
  chatId: string,
  incomingMsg: Message,
  myUsername?: string,
  options?: { targetUsername?: string; peerName?: string }
): Chat[] {
  const myHandle = normHandle(myUsername);
  const senderHandle = normHandle(incomingMsg.senderId);
  const targetHandle = normHandle(options?.targetUsername);
  const isMe = Boolean(myHandle && senderHandle === myHandle);

  // Determine peer handle for DM matching / auto-creation
  let inferredPeerHandle = '';
  if (chatId.startsWith('chat-dm--')) {
    const pair = chatId
      .slice('chat-dm--'.length)
      .split('--')
      .map((s) => normHandle(s))
      .filter(Boolean);
    if (pair.length === 2 && myHandle) {
      if (pair[0] === myHandle) inferredPeerHandle = pair[1];
      else if (pair[1] === myHandle) inferredPeerHandle = pair[0];
      else return chats; // Canonical DM between two other users
    }
  } else if (targetHandle && myHandle) {
    if (!isMe && targetHandle !== myHandle) {
      return chats; // Intended for someone else
    }
    inferredPeerHandle = isMe ? targetHandle : senderHandle;
  } else if (chatId.startsWith('chat-dm-') && !isMe && senderHandle && myHandle) {
    inferredPeerHandle = senderHandle;
  }

  let targetIdx = chats.findIndex((c) => c.id === chatId);
  if (targetIdx === -1 && inferredPeerHandle) {
    targetIdx = chats.findIndex(
      (c) => c.kind === 'direct' && normHandle(c.peerUsername) === inferredPeerHandle
    );
  }

  const normalizedIncoming: Message = {
    ...incomingMsg,
    isMe,
  };

  if (targetIdx === -1) {
    if (!inferredPeerHandle) return chats;
    const displayName =
      (!isMe && incomingMsg.senderName?.trim()) ||
      options?.peerName?.trim() ||
      inferredPeerHandle;
    const newDirectChat: Chat = {
      id: chatId,
      title: displayName,
      kind: 'direct',
      peerUsername: inferredPeerHandle,
      avatarInitials: displayName.slice(0, 2),
      avatarBg: 'bg-slate-800',
      isOnline: !isMe,
      lastSeenText: !isMe ? 'آنلاین' : 'آخرین بازدید اخیراً',
      isPinned: false,
      isMuted: false,
      unreadCount: isMe ? 0 : 1,
      messages: [normalizedIncoming],
    };
    return [newDirectChat, ...chats];
  }

  const target = chats[targetIdx];
  if (target.messages.some((m) => m.id === incomingMsg.id)) {
    return chats;
  }

  const updated: Chat = {
    ...target,
    messages: [...target.messages, normalizedIncoming],
    unreadCount: normalizedIncoming.isMe ? target.unreadCount : target.unreadCount + 1,
  };
  return [updated, ...chats.filter((_, idx) => idx !== targetIdx)];
}

export function mergeIncomingPosts(existing: RubinoPost[], incoming: RubinoPost[]): RubinoPost[] {
  if (incoming.length === 0) return existing;
  const seen = new Set(existing.map((p) => p.id));
  const fresh = incoming.filter((p) => !seen.has(p.id));
  return fresh.length > 0 ? [...fresh, ...existing] : existing;
}

export function mergeIncomingStories(existing: Story[], incoming: Story[]): Story[] {
  if (incoming.length === 0) return existing;
  const seen = new Set(existing.map((s) => s.id));
  const fresh = incoming.filter((s) => !seen.has(s.id));
  return fresh.length > 0 ? [...fresh, ...existing] : existing;
}

export function upsertIncomingSupportTicket(
  existing: SupportTicket[],
  ticket: SupportTicket
): SupportTicket[] {
  const idx = existing.findIndex((t) => t.id === ticket.id);
  if (idx === -1) return [ticket, ...existing];
  const next = [...existing];
  next[idx] = ticket;
  return next;
}

export function upsertIncomingReport(
  existing: ModerationReport[],
  report: ModerationReport
): ModerationReport[] {
  const idx = existing.findIndex((r) => r.id === report.id);
  if (idx === -1) return [report, ...existing];
  const next = [...existing];
  next[idx] = report;
  return next;
}

export function applyRemoteStoryView(
  stories: Story[],
  storyId: string,
  viewer: {
    id: string;
    name: string;
    username: string;
    avatarInitials: string;
    avatarBg: string;
    viewedAt?: string;
  }
): Story[] {
  const cleanHandle = normHandle(viewer.username);
  return stories.map((st) => {
    if (st.id !== storyId) return st;
    const existingViewers = st.viewers ?? [];
    const alreadyViewed = existingViewers.some(
      (v) => v.id === viewer.id || (cleanHandle !== '' && normHandle(v.username) === cleanHandle)
    );
    if (alreadyViewed) return st;
    const entry = {
      id: viewer.id,
      name: viewer.name,
      username: viewer.username,
      avatarInitials: viewer.avatarInitials,
      avatarBg: viewer.avatarBg,
      viewedAt: viewer.viewedAt || 'هم‌اکنون',
    };
    const nextViewers = [entry, ...existingViewers];
    return {
      ...st,
      viewCount: Math.max((st.viewCount ?? existingViewers.length) + 1, nextViewers.length),
      viewers: nextViewers,
    };
  });
}

export function applyRemotePostLike(
  posts: RubinoPost[],
  postId: string,
  actor: {
    id: string;
    name: string;
    username: string;
    avatarInitials: string;
    avatarBg: string;
    avatarUrl?: string;
  },
  liked: boolean
): RubinoPost[] {
  const cleanHandle = normHandle(actor.username);
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const existingLikers = post.likedByUsers ?? [];
    const filtered = existingLikers.filter((u) => normHandle(u.username) !== cleanHandle);
    const nextLikers = liked ? [{ ...actor, likedAt: 'هم‌اکنون' }, ...filtered] : filtered;
    const alreadyLikedInList = existingLikers.some((u) => normHandle(u.username) === cleanHandle);
    let nextCount = post.likesCount;
    if (liked && !alreadyLikedInList) {
      nextCount = post.likesCount + 1;
    } else if (!liked && alreadyLikedInList) {
      nextCount = Math.max(0, post.likesCount - 1);
    }
    return {
      ...post,
      likesCount: nextCount,
      likedByUsers: nextLikers,
    };
  });
}

