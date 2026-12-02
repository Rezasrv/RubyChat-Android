import type {
  RubinoActivityEvent,
  RubinoCategory,
  RubinoComment,
  RubinoLikeUser,
  RubinoPost,
  WalletTransaction,
} from '../types/rubika';
import { getCurrentPersianTimeLabel, toPersianDigits } from './chatLogic';

export function filterRubinoPosts(posts: RubinoPost[], category: RubinoCategory): RubinoPost[] {
  if (category === 'همه') return posts;
  return posts.filter((p) => p.category === category);
}

export function toggleLikePost(
  posts: RubinoPost[],
  postId: string,
  actor?: RubinoLikeUser
): RubinoPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const likedByMe = !post.likedByMe;
    const existingLikers = post.likedByUsers ?? [];
    let nextLikers = existingLikers;

    if (actor) {
      if (likedByMe) {
        const filtered = existingLikers.filter(
          (u) => u.username.toLowerCase() !== actor.username.toLowerCase()
        );
        nextLikers = [{ ...actor, likedAt: 'هم‌اکنون' }, ...filtered];
      } else {
        nextLikers = existingLikers.filter(
          (u) => u.username.toLowerCase() !== actor.username.toLowerCase()
        );
      }
    }

    return {
      ...post,
      likedByMe,
      likesCount: likedByMe ? post.likesCount + 1 : Math.max(0, post.likesCount - 1),
      likedByUsers: nextLikers,
    };
  });
}

export function toggleSavePost(posts: RubinoPost[], postId: string): RubinoPost[] {
  return posts.map((post) => (post.id === postId ? { ...post, savedByMe: !post.savedByMe } : post));
}

export function addCommentToPost(
  posts: RubinoPost[],
  postId: string,
  authorName: string,
  text: string,
  replyMeta?: {
    parentCommentId?: string;
    replyToAuthorName?: string;
    authorHandle?: string;
    avatarInitials?: string;
    avatarBg?: string;
  }
): RubinoPost[] {
  const clean = text.trim();
  if (!clean) return posts;
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const newComment: RubinoComment = {
      id: `c-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      authorName,
      authorHandle: replyMeta?.authorHandle,
      avatarInitials: replyMeta?.avatarInitials,
      avatarBg: replyMeta?.avatarBg,
      text: clean,
      createdAt: getCurrentPersianTimeLabel(),
      parentCommentId: replyMeta?.parentCommentId,
      replyToAuthorName: replyMeta?.replyToAuthorName,
    };
    return {
      ...post,
      comments: [...post.comments, newComment],
    };
  });
}

export interface ThreadedCommentNode {
  comment: RubinoComment;
  replies: RubinoComment[];
}

export function getThreadedComments(comments: RubinoComment[]): ThreadedCommentNode[] {
  const topLevel: RubinoComment[] = [];
  const repliesByParent = new Map<string, RubinoComment[]>();
  const topLevelIds = new Set<string>();

  for (const comment of comments) {
    if (!comment.parentCommentId) {
      topLevel.push(comment);
      topLevelIds.add(comment.id);
    }
  }

  for (const comment of comments) {
    if (comment.parentCommentId) {
      const targetParent = topLevelIds.has(comment.parentCommentId)
        ? comment.parentCommentId
        : topLevel[0]?.id;
      if (targetParent) {
        const list = repliesByParent.get(targetParent) ?? [];
        list.push(comment);
        repliesByParent.set(targetParent, list);
      } else {
        topLevel.push(comment);
      }
    }
  }

  return topLevel.map((comment) => ({
    comment,
    replies: repliesByParent.get(comment.id) ?? [],
  }));
}

export interface WalletOperationInput {
  mode: 'credit' | 'debit';
  amount: number;
  title: string;
  subtitle: string;
  category: WalletTransaction['category'];
}

export interface WalletOperationResult {
  ok: boolean;
  error?: string;
  balance: number;
  transactions: WalletTransaction[];
}

export function processWalletTransaction(
  currentBalance: number,
  currentTransactions: WalletTransaction[],
  input: WalletOperationInput
): WalletOperationResult {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return {
      ok: false,
      error: 'مبلغ وارد شده باید بیشتر از صفر باشد.',
      balance: currentBalance,
      transactions: currentTransactions,
    };
  }

  if (input.mode === 'debit' && input.amount > currentBalance) {
    return {
      ok: false,
      error: 'موجودی کیف پول برای انجام این تراکنش کافی نیست.',
      balance: currentBalance,
      transactions: currentTransactions,
    };
  }

  const signedAmount = input.mode === 'credit' ? Math.round(input.amount) : -Math.round(input.amount);
  const nextBalance = currentBalance + signedAmount;
  const tx: WalletTransaction = {
    id: `tx-${Date.now()}`,
    title: input.title,
    subtitle: input.subtitle,
    amount: signedAmount,
    createdAt: `امروز · ${getCurrentPersianTimeLabel()}`,
    category: input.category,
  };

  return {
    ok: true,
    balance: nextBalance,
    transactions: [tx, ...currentTransactions],
  };
}

export function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return toPersianDigits(`${mm}:${ss}`);
}

export function prependRubinoActivityEvent(
  events: RubinoActivityEvent[],
  input: Omit<RubinoActivityEvent, 'id' | 'createdAt' | 'isRead'>
): RubinoActivityEvent[] {
  const next: RubinoActivityEvent = {
    ...input,
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: `هم‌اکنون · ${getCurrentPersianTimeLabel()}`,
    isRead: false,
  };
  return [next, ...events].slice(0, 60);
}

export function markAllRubinoActivityRead(
  events: RubinoActivityEvent[]
): RubinoActivityEvent[] {
  return events.map((ev) => (ev.isRead ? ev : { ...ev, isRead: true }));
}
