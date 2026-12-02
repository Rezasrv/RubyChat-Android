import type { Chat, DirectoryUser } from '../types/rubika';

export const PRESENCE_INTERVAL_MS = 5000;

export function simulateLivePresenceStep(
  chats: Chat[],
  directoryUsers: DirectoryUser[],
  tick: number
): { chats: Chat[]; directoryUsers: DirectoryUser[] } {
  const directChats = chats.filter((c) => c.kind === 'direct');
  if (directChats.length === 0) {
    return { chats, directoryUsers };
  }

  // Rotate which direct contact toggles presence on each tick
  const targetIndex = Math.abs(tick) % directChats.length;
  const targetChat = directChats[targetIndex];
  const nextOnline = !Boolean(targetChat.isOnline);
  const nextLastSeen = nextOnline ? 'آنلاین' : 'آخرین بازدید لحظاتی پیش';

  const nextChats = chats.map((c) => {
    if (c.id !== targetChat.id) return c;
    return {
      ...c,
      isOnline: nextOnline,
      lastSeenText: nextLastSeen,
    };
  });

  const targetHandle = targetChat.peerUsername?.toLowerCase();
  const nextDirectoryUsers = directoryUsers.map((u) => {
    const matchesHandle = targetHandle && u.username.toLowerCase() === targetHandle;
    const matchesName = u.name === targetChat.title;
    if (!matchesHandle && !matchesName) return u;
    return {
      ...u,
      isOnline: nextOnline,
    };
  });

  return {
    chats: nextChats,
    directoryUsers: nextDirectoryUsers,
  };
}
