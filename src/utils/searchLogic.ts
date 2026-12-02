import type { DirectoryUser } from '../types/rubika';

export type RubinoSearchFilter = 'all' | 'online' | 'open_dm' | 'following';

export function searchRubinoUsersById(
  users: DirectoryUser[],
  rawQuery: string,
  filter: RubinoSearchFilter = 'all'
): DirectoryUser[] {
  const q = rawQuery.trim().toLowerCase();
  const handleQuery = q.startsWith('@') ? q : `@${q}`;

  const filtered = users.filter((user) => {
    if (user.isDeletedByUser) return false;
    if (filter === 'online' && !user.isOnline) return false;
    if (filter === 'open_dm' && user.disableIncomingMessages) return false;
    if (filter === 'following' && !user.isFollowing) return false;

    if (!q) return true;

    const uname = user.username.toLowerCase();
    const cleanQ = q.replace(/^@+/, '');
    return (
      uname.includes(q) ||
      uname.includes(handleQuery) ||
      uname.replace(/^@+/, '').includes(cleanQ) ||
      user.name.toLowerCase().includes(q) ||
      user.bio.toLowerCase().includes(q)
    );
  });

  if (!q) {
    return [...filtered].sort((a, b) => b.followersCount - a.followersCount);
  }

  return [...filtered].sort((a, b) => {
    const aHandle = a.username.toLowerCase();
    const bHandle = b.username.toLowerCase();
    const aExact = aHandle === handleQuery ? 3 : aHandle.startsWith(handleQuery) ? 2 : aHandle.includes(q) ? 1 : 0;
    const bExact = bHandle === handleQuery ? 3 : bHandle.startsWith(handleQuery) ? 2 : bHandle.includes(q) ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    return b.followersCount - a.followersCount;
  });
}
