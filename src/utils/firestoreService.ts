import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Chat,
  DirectoryUser,
  Message,
  ModerationReport,
  RubinoComment,
  RubinoPost,
  Story,
  SupportTicket,
  UserProfile,
  WalletTransaction,
} from '../types/rubika';
import { resolveBirthDateVisibility } from './birthDateLogic';
import {
  clampNonEmptyStr,
  clampStr,
  clampStringArray,
  clampUrlForFirestore,
  sanitizeHandle,
  toFirestoreSafeId,
} from './firestoreSanitizer';

export async function syncUserProfileToFirestore(
  firebaseUser: User,
  profile: UserProfile,
  walletBalance: number,
  blockedUsernames: string[]
): Promise<void> {
  if (!firebaseUser.emailVerified) return;
  const uid = toFirestoreSafeId(firebaseUser.uid, 'user');
  const publicPath = `users_public/${uid}`;
  const privatePath = `users_private/${uid}`;

  const effectiveBirthVisibility = resolveBirthDateVisibility(
    profile.showBirthDate,
    profile.birthDateVisibility
  );
  const publicPayload = {
    uid,
    name: clampNonEmptyStr(profile.name || firebaseUser.displayName, 80, 'کاربر روبی‌چت'),
    username: sanitizeHandle(profile.username || firebaseUser.email?.split('@')[0] || uid),
    avatarInitials: clampNonEmptyStr(profile.avatarInitials, 4, 'ک'),
    avatarBg: 'bg-teal-600',
    avatarUrl: clampUrlForFirestore(profile.avatarUrl ?? firebaseUser.photoURL ?? '', 512),
    bio: clampStr(profile.bio, 300),
    birthDateLabel: effectiveBirthVisibility === 'nobody' ? '' : clampStr(profile.birthDateLabel ?? '', 80),
    showBirthDate: effectiveBirthVisibility !== 'nobody',
    birthDateVisibility: effectiveBirthVisibility,
    isOnline: true,
    lastSeenText: 'آنلاین',
    isPremium: Boolean(profile.isPremium),
    premiumBadgeIcon: profile.premiumBadgeIcon === 'emerald_tick' ? 'emerald_tick' : 'blue_tick',
    followersCount: 0,
    isPrivateRubino: Boolean(profile.isPrivateRubino),
    disableIncomingMessages: Boolean(profile.disableIncomingMessages),
    isPublicProfile: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users_public', uid), publicPayload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, publicPath);
  }

  const privatePayload = {
    uid,
    email: clampNonEmptyStr(firebaseUser.email, 160, `${uid}@users.rubichat.ir`),
    phone: clampStr(profile.phone, 24),
    walletBalance: Math.max(0, Number(walletBalance) || 0),
    twoFactorEnabled: Boolean(profile.twoFactorEnabled),
    blockedUsernames: clampStringArray(blockedUsernames, 100, 64),
    settings: {
      accentTheme: profile.accentTheme,
      uiFont: profile.uiFont ?? 'vazirmatn',
      language: profile.language,
      notificationsEnabled: profile.notificationsEnabled,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users_private', uid), privatePayload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, privatePath);
  }
}

export function subscribePublicDirectory(
  firebaseUser: User,
  onUsers: (users: DirectoryUser[]) => void
): Unsubscribe {
  const path = 'users_public';
  const q = query(
    collection(db, path),
    where('isPublicProfile', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: DirectoryUser[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: String(data.uid ?? d.id),
            name: String(data.name ?? 'کاربر'),
            username: String(data.username ?? '@user'),
            phone: '',
            avatarInitials: String(data.avatarInitials ?? 'ک'),
            avatarBg: String(data.avatarBg ?? 'bg-teal-600'),
            avatarUrl: typeof data.avatarUrl === 'string' && data.avatarUrl ? data.avatarUrl : undefined,
            isOnline: Boolean(data.isOnline),
            lastSeenLabel: typeof data.lastSeenText === 'string' ? data.lastSeenText : 'آنلاین',
            isFollowing: false,
            followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
            bio: typeof data.bio === 'string' ? data.bio : '',
            birthDateLabel:
              data.showBirthDate !== false &&
              data.birthDateVisibility !== 'nobody' &&
              typeof data.birthDateLabel === 'string' &&
              data.birthDateLabel
                ? data.birthDateLabel
                : undefined,
            showBirthDate: data.showBirthDate !== false && data.birthDateVisibility !== 'nobody',
            birthDateVisibility: resolveBirthDateVisibility(
              typeof data.showBirthDate === 'boolean' ? data.showBirthDate : true,
              typeof data.birthDateVisibility === 'string'
                ? (data.birthDateVisibility as UserProfile['birthDateVisibility'])
                : undefined
            ),
            isPrivateRubino: Boolean(data.isPrivateRubino),
            disableIncomingMessages: Boolean(data.disableIncomingMessages),
            isPremium: Boolean(data.isPremium),
          };
        })
        .filter((u) => u.id !== firebaseUser.uid);
      onUsers(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function upsertCloudChatThread(
  chat: Chat,
  ownerUid: string,
  memberUids: string[]
): Promise<void> {
  const chatId = toFirestoreSafeId(chat.id, 'chat');
  const members = clampStringArray([ownerUid, ...memberUids], 50, 128);
  const path = `chats/${chatId}`;
  const lastMsg = chat.messages[chat.messages.length - 1];
  try {
    await setDoc(
      doc(db, 'chats', chatId),
      {
        id: chatId,
        title: clampNonEmptyStr(chat.title, 120, 'گفتگو'),
        kind: chat.kind,
        accessLevel: chat.accessLevel ?? (chat.kind === 'direct' || chat.kind === 'saved' ? 'private' : 'public'),
        ownerUid: toFirestoreSafeId(ownerUid, 'user'),
        memberUids: members.length > 0 ? members : [toFirestoreSafeId(ownerUid, 'user')],
        lastMessageText: clampStr(lastMsg?.text ?? '', 300),
        lastMessageTime: clampStr(lastMsg?.timestamp ?? '', 40),
        description: clampStr(chat.description ?? '', 500),
        handle: clampStr(chat.handle ?? '', 64),
        inviteLink: clampStr(chat.inviteLink ?? '', 200),
        autoDeleteTimer: chat.autoDeleteTimer ?? 'off',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function writeCloudChatMessage(
  chatIdRaw: string,
  msg: Message,
  senderUidRaw: string,
  allowedUidsRaw: string[],
  isPublicChat: boolean
): Promise<void> {
  const chatId = toFirestoreSafeId(chatIdRaw, 'chat');
  const msgId = toFirestoreSafeId(msg.id, 'msg');
  const senderUid = toFirestoreSafeId(senderUidRaw, 'user');
  const allowedUids = clampStringArray([senderUid, ...allowedUidsRaw], 50, 128);
  const path = `chats/${chatId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'chats', chatId, 'messages', msgId), {
      id: msgId,
      chatId,
      senderUid,
      senderName: clampNonEmptyStr(msg.senderName, 80, 'کاربر'),
      kind: msg.kind,
      text: clampStr(msg.text, 4000),
      imageUrl: clampUrlForFirestore(msg.imageUrl ?? '', 1024),
      videoUrl: clampUrlForFirestore(msg.videoUrl ?? '', 1024),
      timestamp: clampNonEmptyStr(msg.timestamp, 40, 'هم‌اکنون'),
      isEdited: Boolean(msg.isEdited),
      allowedUids: allowedUids.length > 0 ? allowedUids : [senderUid],
      isPublicChat,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createCloudRubinoPost(
  post: RubinoPost,
  authorUidRaw: string
): Promise<void> {
  const postId = toFirestoreSafeId(post.id, 'post');
  const authorUid = toFirestoreSafeId(authorUidRaw, 'user');
  const path = `rubino_posts/${postId}`;
  try {
    await setDoc(doc(db, 'rubino_posts', postId), {
      id: postId,
      authorUid,
      authorName: clampNonEmptyStr(post.authorName, 80, 'کاربر'),
      authorHandle: sanitizeHandle(post.authorHandle),
      category: clampNonEmptyStr(post.category, 40, 'طبیعت ایران'),
      location: clampStr(post.location, 80),
      mediaType: post.mediaType ?? 'image',
      imageUrl: clampUrlForFirestore(post.imageUrl, 1024),
      videoUrl: clampUrlForFirestore(post.videoUrl ?? '', 1024),
      caption: clampStr(post.caption, 2000),
      hashtags: clampStringArray(post.hashtags ?? [], 20, 40),
      likesCount: Math.max(0, post.likesCount),
      viewsCount: Math.max(0, post.viewsCount ?? 0),
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleCloudPostLike(
  postIdRaw: string,
  nextLiked: boolean,
  nextLikesCount: number,
  userUidRaw: string,
  profile: UserProfile
): Promise<void> {
  const postId = toFirestoreSafeId(postIdRaw, 'post');
  const userUid = toFirestoreSafeId(userUidRaw, 'user');
  const batch = writeBatch(db);
  const likeRef = doc(db, 'rubino_posts', postId, 'likes', userUid);
  const postRef = doc(db, 'rubino_posts', postId);

  if (nextLiked) {
    batch.set(likeRef, {
      userId: userUid,
      postId,
      name: clampNonEmptyStr(profile.name, 80, 'کاربر'),
      username: sanitizeHandle(profile.username),
      avatarInitials: clampStr(profile.avatarInitials, 4),
      avatarBg: 'bg-teal-600',
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(likeRef);
  }
  batch.update(postRef, {
    likesCount: Math.max(0, nextLikesCount),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `rubino_posts/${postId}`);
  }
}

export async function createCloudPostComment(
  postIdRaw: string,
  comment: RubinoComment,
  authorUidRaw: string
): Promise<void> {
  const postId = toFirestoreSafeId(postIdRaw, 'post');
  const commentId = toFirestoreSafeId(comment.id, 'cmt');
  const authorUid = toFirestoreSafeId(authorUidRaw, 'user');
  const path = `rubino_posts/${postId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, 'rubino_posts', postId, 'comments', commentId), {
      id: commentId,
      postId,
      authorUid,
      authorName: clampNonEmptyStr(comment.authorName, 80, 'کاربر'),
      authorHandle: sanitizeHandle(comment.authorHandle ?? comment.authorName),
      text: clampNonEmptyStr(comment.text, 1000, 'دیدگاه'),
      parentCommentId: clampStr(comment.parentCommentId ?? '', 128),
      replyToAuthorName: clampStr(comment.replyToAuthorName ?? '', 80),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createCloudStory(story: Story, authorUidRaw: string): Promise<void> {
  const storyId = toFirestoreSafeId(story.id, 'story');
  const authorUid = toFirestoreSafeId(authorUidRaw, 'user');
  const path = `stories/${storyId}`;
  try {
    await setDoc(doc(db, 'stories', storyId), {
      id: storyId,
      authorUid,
      authorName: clampNonEmptyStr(story.authorName, 80, 'کاربر'),
      avatarInitials: clampStr(story.avatarInitials, 4),
      avatarBg: clampStr(story.avatarBg, 40),
      mediaType: story.mediaType ?? 'image',
      imageUrl: clampUrlForFirestore(story.imageUrl ?? '', 1024),
      videoUrl: clampUrlForFirestore(story.videoUrl ?? '', 1024),
      gradientBg: clampStr(story.gradientBg ?? '', 160),
      category: clampStr(story.category ?? 'همه', 40),
      audienceScope: story.audienceScope ?? 'all',
      textBgColor: clampStr(story.textBgColor ?? '', 160),
      textFontId: story.textFontId ?? 'vazirmatn',
      textColor: clampStr(story.textColor ?? '#ffffff', 32),
      textAlign: story.textAlign ?? 'center',
      caption: clampStr(story.caption, 500),
      expiresAtMs: story.expiresAtMs ?? Date.now() + 24 * 60 * 60 * 1000,
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCloudStory(storyIdRaw: string): Promise<void> {
  const storyId = toFirestoreSafeId(storyIdRaw, 'story');
  try {
    await deleteDoc(doc(db, 'stories', storyId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `stories/${storyId}`);
  }
}

export async function createCloudModerationReport(
  report: ModerationReport,
  reporterUidRaw: string
): Promise<void> {
  const reportId = toFirestoreSafeId(report.id, 'rep');
  const reporterUid = toFirestoreSafeId(reporterUidRaw, 'user');
  const path = `moderation_reports/${reportId}`;
  try {
    await setDoc(doc(db, 'moderation_reports', reportId), {
      id: reportId,
      reporterUid,
      reporterName: clampNonEmptyStr(report.reporterName, 80, 'کاربر'),
      reporterUsername: sanitizeHandle(report.reporterUsername ?? '@user'),
      targetType: report.targetType,
      targetId: toFirestoreSafeId(report.targetId, 'target'),
      reportedUserName: clampNonEmptyStr(report.reportedUserName, 80, 'کاربر'),
      reportedUsername: clampNonEmptyStr(report.reportedUsername, 40, '@unknown'),
      reason: clampNonEmptyStr(report.reason, 120, 'سایر موارد'),
      contentPreview: clampStr(report.contentPreview, 600),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function upsertCloudSupportTicket(
  ticket: SupportTicket,
  ownerUidRaw: string
): Promise<void> {
  const ticketId = toFirestoreSafeId(ticket.id, 'tkt');
  const userUid = toFirestoreSafeId(ownerUidRaw, 'user');
  const path = `support_tickets/${ticketId}`;
  try {
    await setDoc(
      doc(db, 'support_tickets', ticketId),
      {
        id: ticketId,
        userUid,
        userName: clampNonEmptyStr(ticket.userName, 80, 'کاربر'),
        username: sanitizeHandle(ticket.username),
        category: clampNonEmptyStr(ticket.category, 60, 'پشتیبانی عمومی'),
        status: ticket.status,
        messages: ticket.messages.slice(-100).map((m) => ({
          id: m.id,
          sender: m.sender,
          senderName: clampStr(m.senderName, 80),
          text: clampStr(m.text, 2000),
          timestamp: clampStr(m.timestamp, 40),
        })),
        unreadByOwner: Math.max(0, ticket.unreadByOwner),
        unreadByUser: Math.max(0, ticket.unreadByUser),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createCloudWalletTransaction(
  tx: WalletTransaction,
  userUidRaw: string
): Promise<void> {
  const txId = toFirestoreSafeId(tx.id, 'tx');
  const userUid = toFirestoreSafeId(userUidRaw, 'user');
  const path = `wallet_transactions/${txId}`;
  try {
    await setDoc(doc(db, 'wallet_transactions', txId), {
      id: txId,
      userUid,
      title: clampNonEmptyStr(tx.title, 140, 'تراکنش مالی'),
      subtitle: clampStr(tx.subtitle, 140),
      amount: Number(tx.amount) || 0,
      category: tx.category,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
