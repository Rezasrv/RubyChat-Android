import type {
  Chat,
  ChatAccessLevel,
  ChatBubbleThemeId,
  ChatFolder,
  CommunityTemplateId,
  DirectoryUser,
  GroupMember,
  GroupRole,
  Message,
} from '../types/rubika';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export const QUICK_REACTION_EMOJIS = [
  '❤️',
  '👍',
  '🔥',
  '😂',
  '👏',
  '🙏',
  '😍',
  '😮',
  '😢',
  '💯',
  '🤩',
  '🫶',
];

export const COMPOSER_EMOJIS = [
  '😊',
  '❤️',
  '🔥',
  '👍',
  '😂',
  '🎉',
  '🙏',
  '✨',
  '😍',
  '🤩',
  '🥳',
  '🫶',
  '🌈',
  '😮',
  '😢',
  '💯',
  '☕',
  '🌟',
  '🚀',
  '👏',
  '🤝',
  '💐',
  '🌺',
  '🎶',
  '🎧',
  '🕶️',
];

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatToman(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString('en-US');
  const persian = toPersianDigits(formatted);
  return amount < 0 ? `-${persian} تومان` : `${persian} تومان`;
}

export function getLastMessagePreview(chat: Chat): string {
  const last = chat.messages[chat.messages.length - 1];
  if (!last) return 'هنوز پیامی ارسال نشده است';
  if (last.status === 'scheduled') return `زمان‌بندی شده: ${last.text}`;
  if (last.kind === 'image') return last.text ? `تصویر: ${last.text}` : 'پیام تصویری';
  if (last.kind === 'video') return last.text ? `ویدیو: ${last.text}` : 'پیام ویدیویی';
  if (last.kind === 'voice') return 'پیام صوتی';
  if (last.kind === 'file') return `فایل: ${last.fileName ?? (last.text || 'پیوست')}`;
  if (last.kind === 'gif') return `گیف: ${last.gifTitle ?? last.text}`;
  if (last.kind === 'sticker') return `استیکر: ${last.stickerTitle ?? last.text}`;
  if (last.kind === 'poll') return `نظرسنجی: ${last.poll?.question ?? last.text}`;
  if (last.kind === 'post_share') return `پست روبینو: ${last.sharedPostAuthor ?? ''}`;
  return last.text;
}

export function getLastMessageTime(chat: Chat): string {
  const last = chat.messages[chat.messages.length - 1];
  return last ? last.timestamp : '';
}

export function filterChats(chats: Chat[], folder: ChatFolder, query: string): Chat[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = chats.filter((chat) => {
    const archived = Boolean(chat.isArchived);
    if (folder === 'archived') {
      if (!archived) return false;
    } else {
      if (archived) return false;
    }

    if (folder === 'personal' && chat.kind !== 'direct' && chat.kind !== 'saved') return false;
    if (folder === 'groups' && chat.kind !== 'group') return false;
    if (folder === 'channels' && chat.kind !== 'channel') return false;
    if (folder === 'unread' && chat.unreadCount === 0) return false;

    if (!normalizedQuery) return true;
    const inTitle = chat.title.toLowerCase().includes(normalizedQuery);
    const inHandle = (chat.handle ?? chat.peerUsername ?? '').toLowerCase().includes(normalizedQuery);
    const inMessages = chat.messages.some((m) => m.text.toLowerCase().includes(normalizedQuery));
    return inTitle || inHandle || inMessages;
  });

  return [...filtered].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return 0;
  });
}

export function filterDirectoryUsers(users: DirectoryUser[], query: string): DirectoryUser[] {
  const activeUsers = users.filter((u) => !u.isDeletedByUser);
  const q = query.trim().toLowerCase();
  if (!q) return activeUsers;
  return activeUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q)
  );
}

export function sortDirectoryContacts(
  users: DirectoryUser[],
  sortBy: 'last_seen' | 'name' = 'last_seen'
): DirectoryUser[] {
  return [...users].sort((a, b) => {
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name, 'fa');
    }
    if (a.isOnline !== b.isOnline) {
      return a.isOnline ? -1 : 1;
    }
    const aMin = a.lastSeenMinutesAgo ?? (a.isOnline ? 0 : 120);
    const bMin = b.lastSeenMinutesAgo ?? (b.isOnline ? 0 : 120);
    if (aMin !== bMin) return aMin - bMin;
    return a.name.localeCompare(b.name, 'fa');
  });
}

export function formatContactLastSeen(user: DirectoryUser): string {
  if (user.isOnline) return 'آنلاین';
  if (user.lastSeenLabel) return user.lastSeenLabel;
  const mins = user.lastSeenMinutesAgo;
  if (typeof mins === 'number') {
    if (mins < 60) return `آخرین بازدید ${toPersianDigits(mins)} دقیقه پیش`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `آخرین بازدید ${toPersianDigits(hours)} ساعت پیش`;
    return `آخرین بازدید در هفته گذشته`;
  }
  return 'آخرین بازدید اخیراً';
}

function normalizePhoneDigits(raw: string): string {
  const persianZero = '۰'.charCodeAt(0);
  const arabicZero = '٠'.charCodeAt(0);
  return raw
    .trim()
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - persianZero))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - arabicZero))
    .replace(/[\s\-()]/g, '');
}

export interface CreateDirectoryContactInput {
  name: string;
  phone: string;
  username?: string;
}

export interface CreateDirectoryContactResult {
  ok: boolean;
  error?: string;
  user?: DirectoryUser;
  users: DirectoryUser[];
}

export function createDirectoryContact(
  existingUsers: DirectoryUser[],
  input: CreateDirectoryContactInput
): CreateDirectoryContactResult {
  const cleanName = input.name.trim();
  if (cleanName.length < 2) {
    return {
      ok: false,
      error: 'نام مخاطب باید حداقل ۲ حرف باشد.',
      users: existingUsers,
    };
  }

  const cleanPhone = normalizePhoneDigits(input.phone);
  if (!/^09\d{9}$/.test(cleanPhone)) {
    return {
      ok: false,
      error: 'شماره موبایل معتبر نیست (باید ۱۱ رقم و با ۰۹ شروع شود).',
      users: existingUsers,
    };
  }

  if (existingUsers.some((u) => normalizePhoneDigits(u.phone) === cleanPhone)) {
    return {
      ok: false,
      error: 'این شماره موبایل قبلاً در فهرست مخاطبین شما ذخیره شده است.',
      users: existingUsers,
    };
  }

  let resolvedHandle = (input.username ?? '').trim().toLowerCase().replace(/\s+/g, '_');
  if (resolvedHandle) {
    if (!resolvedHandle.startsWith('@')) resolvedHandle = `@${resolvedHandle}`;
    if (!/^@[a-z0-9_]{3,24}$/.test(resolvedHandle)) {
      return {
        ok: false,
        error: 'نام کاربری باید با حروف انگلیسی و حداقل ۳ کاراکتر باشد.',
        users: existingUsers,
      };
    }
    if (existingUsers.some((u) => u.username.toLowerCase() === resolvedHandle)) {
      return {
        ok: false,
        error: 'این @آیدی قبلاً برای مخاطب دیگری ثبت شده است.',
        users: existingUsers,
      };
    }
  } else {
    resolvedHandle = `@user_${cleanPhone.slice(-6)}`;
  }

  const initials =
    cleanName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('') || 'مخ';

  const bgPalette = [
    'bg-sky-600',
    'bg-teal-600',
    'bg-indigo-600',
    'bg-emerald-600',
    'bg-amber-600',
    'bg-rose-600',
  ];
  const avatarBg = bgPalette[existingUsers.length % bgPalette.length];

  const createdUser: DirectoryUser = {
    id: `dir-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: cleanName,
    username: resolvedHandle,
    phone: cleanPhone,
    avatarInitials: initials,
    avatarBg,
    isOnline: true,
    lastSeenMinutesAgo: 0,
    lastSeenLabel: 'آنلاین',
    isFollowing: false,
    followersCount: 1,
    bio: 'مخاطب جدید ذخیره‌شده در روبی‌چت',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  };

  return {
    ok: true,
    user: createdUser,
    users: [createdUser, ...existingUsers],
  };
}

export function addMessageToChat(
  chats: Chat[],
  chatId: string,
  newMessage: Message,
  options?: { incrementUnread?: boolean; moveToTop?: boolean }
): Chat[] {
  const incrementUnread = options?.incrementUnread ?? false;
  const moveToTop = options?.moveToTop ?? true;

  let updatedTarget: Chat | null = null;
  const rest: Chat[] = [];

  for (const chat of chats) {
    if (chat.id === chatId) {
      updatedTarget = {
        ...chat,
        unreadCount: incrementUnread ? chat.unreadCount + 1 : 0,
        messages: [...chat.messages, newMessage],
      };
    } else {
      rest.push(chat);
    }
  }

  if (!updatedTarget) return chats;

  if (!moveToTop) {
    return chats.map((c) => (c.id === chatId ? updatedTarget! : c));
  }

  const pinnedBefore = rest.filter((c) => c.isPinned && !updatedTarget!.isPinned);
  const others = rest.filter((c) => !(c.isPinned && !updatedTarget!.isPinned));
  return [...pinnedBefore, updatedTarget, ...others];
}

export function markChatAsRead(chats: Chat[], chatId: string): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      unreadCount: 0,
      messages: chat.messages.map((m) => (m.isMe ? m : { ...m, status: 'read' })),
    };
  });
}

export function markOutgoingMessagesAsReadByPeer(chats: Chat[], chatId: string): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    let changed = false;
    const nextMessages = chat.messages.map((m) => {
      if (m.isMe && m.status !== 'read' && m.status !== 'scheduled') {
        changed = true;
        return { ...m, status: 'read' as const };
      }
      return m;
    });
    return changed ? { ...chat, messages: nextMessages } : chat;
  });
}

export function computeMessageExpireAtMs(
  timer: Chat['autoDeleteTimer'] | undefined,
  customHours?: number,
  nowMs = Date.now()
): number | undefined {
  if (!timer || timer === 'off') return undefined;
  const HOUR_MS = 60 * 60 * 1000;
  if (timer === '1d') return nowMs + 24 * HOUR_MS;
  if (timer === '1w') return nowMs + 7 * 24 * HOUR_MS;
  if (timer === '1m') return nowMs + 30 * 24 * HOUR_MS;
  if (timer === 'custom') {
    const hrs = Number.isFinite(customHours) && (customHours ?? 0) > 0 ? Number(customHours) : 24;
    return nowMs + hrs * HOUR_MS;
  }
  return undefined;
}

export function pruneExpiredAutoDeleteMessages(chats: Chat[], nowMs = Date.now()): Chat[] {
  let anyChanged = false;
  const next = chats.map((chat) => {
    const hasExpired = chat.messages.some(
      (m) => typeof m.expireAtMs === 'number' && m.expireAtMs <= nowMs
    );
    if (!hasExpired) return chat;
    anyChanged = true;
    const remaining = chat.messages.filter(
      (m) => !(typeof m.expireAtMs === 'number' && m.expireAtMs <= nowMs)
    );
    return {
      ...chat,
      pinnedMessageId: remaining.some((m) => m.id === chat.pinnedMessageId)
        ? chat.pinnedMessageId
        : undefined,
      messages: remaining,
    };
  });
  return anyChanged ? next : chats;
}

export function togglePinChat(chats: Chat[], chatId: string): Chat[] {
  return chats.map((chat) => (chat.id === chatId ? { ...chat, isPinned: !chat.isPinned } : chat));
}

export function toggleMuteChat(chats: Chat[], chatId: string): Chat[] {
  return chats.map((chat) => (chat.id === chatId ? { ...chat, isMuted: !chat.isMuted } : chat));
}

export function toggleArchiveChat(chats: Chat[], chatId: string): Chat[] {
  return chats.map((chat) =>
    chat.id === chatId ? { ...chat, isArchived: !chat.isArchived } : chat
  );
}

export function editMessageInChat(
  chats: Chat[],
  chatId: string,
  messageId: string,
  newText: string,
  editedAtLabel?: string
): Chat[] {
  const cleanText = newText.trim();
  if (!cleanText) return chats;

  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    let changed = false;
    const nextMessages = chat.messages.map((msg) => {
      if (msg.id === messageId && msg.isMe && msg.kind === 'text') {
        changed = true;
        return {
          ...msg,
          text: cleanText,
          isEdited: true,
          editedAtLabel: editedAtLabel ?? msg.editedAtLabel,
        };
      }
      return msg;
    });
    return changed ? { ...chat, messages: nextMessages } : chat;
  });
}

export function toggleReactionOnMessage(
  chats: Chat[],
  chatId: string,
  messageId: string,
  emoji: string
): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      messages: chat.messages.map((msg) => {
        if (msg.id !== messageId) return msg;
        const current = msg.reactions ?? [];
        const existing = current.find((r) => r.emoji === emoji);
        let nextReactions;
        if (existing) {
          if (existing.reactedByMe) {
            const nextCount = existing.count - 1;
            nextReactions =
              nextCount <= 0
                ? current.filter((r) => r.emoji !== emoji)
                : current.map((r) => (r.emoji === emoji ? { ...r, count: nextCount, reactedByMe: false } : r));
          } else {
            nextReactions = current.map((r) =>
              r.emoji === emoji ? { ...r, count: r.count + 1, reactedByMe: true } : r
            );
          }
        } else {
          nextReactions = [...current, { emoji, count: 1, reactedByMe: true }];
        }
        return { ...msg, reactions: nextReactions };
      }),
    };
  });
}

export function deleteMessageFromChat(
  chats: Chat[],
  chatId: string,
  messageId: string
): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      pinnedMessageId: chat.pinnedMessageId === messageId ? undefined : chat.pinnedMessageId,
      messages: chat.messages.filter((m) => m.id !== messageId),
    };
  });
}

export function deleteMessageWithMode(
  chats: Chat[],
  chatId: string,
  messageId: string,
  _mode: 'me' | 'everyone'
): Chat[] {
  return deleteMessageFromChat(chats, chatId, messageId);
}

export function deleteMessagesBatchWithMode(
  chats: Chat[],
  chatId: string,
  messageIds: string[],
  _mode: 'me' | 'everyone'
): Chat[] {
  const idSet = new Set(messageIds);
  if (idSet.size === 0) return chats;
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      pinnedMessageId:
        chat.pinnedMessageId && idSet.has(chat.pinnedMessageId) ? undefined : chat.pinnedMessageId,
      messages: chat.messages.filter((m) => !idSet.has(m.id)),
    };
  });
}

export function pinMessageInChat(chats: Chat[], chatId: string, messageId: string | undefined): Chat[] {
  return chats.map((chat) => (chat.id === chatId ? { ...chat, pinnedMessageId: messageId } : chat));
}

export interface ChannelIdentityValidationResult {
  ok: boolean;
  slug: string;
  handle: string;
  inviteLink: string;
  fullUrl: string;
  error?: string;
}

export function validateAndBuildChannelIdentity(
  rawHandle: string,
  params?: {
    existingChats?: Array<Pick<Chat, 'id' | 'handle' | 'inviteLink'>>;
    accounts?: Array<{ username: string }>;
    directoryUsers?: Array<{ username: string }>;
    reservedHandles?: readonly string[];
    currentChatId?: string;
  }
): ChannelIdentityValidationResult {
  const cleanedSlug = rawHandle
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^rubichat\.ir\/(?:c\/|join\/)?/i, '')
    .replace(/^@+/, '')
    .trim();

  if (!cleanedSlug) {
    return {
      ok: false,
      slug: '',
      handle: '',
      inviteLink: '',
      fullUrl: '',
      error: 'وارد کردن آیدی کانال الزامی است (بین ۴ تا ۲۰ کاراکتر انگلیسی).',
    };
  }

  if (!/^[a-zA-Z0-9_]{4,20}$/.test(cleanedSlug)) {
    return {
      ok: false,
      slug: cleanedSlug,
      handle: `@${cleanedSlug}`,
      inviteLink: `rubichat.ir/${cleanedSlug}`,
      fullUrl: `https://rubichat.ir/${cleanedSlug}`,
      error: 'آیدی کانال باید فقط شامل حروف انگلیسی، اعداد یا _ و بین ۴ تا ۲۰ کاراکتر باشد.',
    };
  }

  const lowerSlug = cleanedSlug.toLowerCase();
  const normalizedHandle = `@${cleanedSlug}`;
  const canonicalLink = `rubichat.ir/${cleanedSlug}`;

  const takenInChats = (params?.existingChats ?? []).some((c) => {
    if (params?.currentChatId && c.id === params.currentChatId) return false;
    const h = (c.handle ?? '').trim().replace(/^@+/, '').toLowerCase();
    const l = (c.inviteLink ?? '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/^rubichat\.ir\/(?:c\/|join\/)?/i, '')
      .replace(/^@+/, '')
      .toLowerCase();
    return h === lowerSlug || l === lowerSlug;
  });

  const takenInAccounts = (params?.accounts ?? []).some(
    (a) => a.username.trim().replace(/^@+/, '').toLowerCase() === lowerSlug
  );
  const takenInDirectory = (params?.directoryUsers ?? []).some(
    (u) => u.username.trim().replace(/^@+/, '').toLowerCase() === lowerSlug
  );
  const takenInReserved = (params?.reservedHandles ?? []).some(
    (r) => r.trim().replace(/^@+/, '').toLowerCase() === lowerSlug
  );

  if (takenInChats || takenInAccounts || takenInDirectory || takenInReserved) {
    return {
      ok: false,
      slug: cleanedSlug,
      handle: normalizedHandle,
      inviteLink: canonicalLink,
      fullUrl: `https://${canonicalLink}`,
      error: 'این آیدی کانال قبلاً ثبت شده و تکراری است؛ لطفاً آیدی دیگری انتخاب کنید.',
    };
  }

  return {
    ok: true,
    slug: cleanedSlug,
    handle: normalizedHandle,
    inviteLink: canonicalLink,
    fullUrl: `https://${canonicalLink}`,
  };
}

export function updateChatDetails(
  chats: Chat[],
  chatId: string,
  patch: {
    title?: string;
    handle?: string;
    inviteLink?: string;
    description?: string;
    avatarUrl?: string;
    avatarGallery?: string[];
    coverGallery?: string[];
    accessLevel?: ChatAccessLevel;
    bubbleTheme?: ChatBubbleThemeId;
    communityTemplate?: CommunityTemplateId;
    slowModeSec?: number;
    lockMediaForMembers?: boolean;
    requireJoinApproval?: boolean;
    autoDeleteTimer?: Chat['autoDeleteTimer'];
    customAutoDeleteHours?: number;
    allReactionsEnabled?: boolean;
    enabledReactions?: string[];
    signMessages?: boolean;
  }
): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      title: patch.title?.trim() || chat.title,
      handle: patch.handle !== undefined ? patch.handle.trim() : chat.handle,
      inviteLink: patch.inviteLink !== undefined ? patch.inviteLink.trim() : chat.inviteLink,
      description: patch.description !== undefined ? patch.description.trim() : chat.description,
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : chat.avatarUrl,
      avatarGallery: patch.avatarGallery !== undefined ? patch.avatarGallery : chat.avatarGallery,
      coverGallery: patch.coverGallery !== undefined ? patch.coverGallery : chat.coverGallery,
      accessLevel: patch.accessLevel ?? chat.accessLevel,
      bubbleTheme: patch.bubbleTheme ?? chat.bubbleTheme,
      communityTemplate: patch.communityTemplate ?? chat.communityTemplate,
      slowModeSec: patch.slowModeSec !== undefined ? patch.slowModeSec : chat.slowModeSec,
      lockMediaForMembers:
        patch.lockMediaForMembers !== undefined
          ? patch.lockMediaForMembers
          : chat.lockMediaForMembers,
      requireJoinApproval:
        patch.requireJoinApproval !== undefined
          ? patch.requireJoinApproval
          : chat.requireJoinApproval,
      autoDeleteTimer:
        patch.autoDeleteTimer !== undefined ? patch.autoDeleteTimer : chat.autoDeleteTimer,
      customAutoDeleteHours:
        patch.customAutoDeleteHours !== undefined
          ? patch.customAutoDeleteHours
          : chat.customAutoDeleteHours,
      allReactionsEnabled:
        patch.allReactionsEnabled !== undefined
          ? patch.allReactionsEnabled
          : chat.allReactionsEnabled,
      enabledReactions:
        patch.enabledReactions !== undefined ? patch.enabledReactions : chat.enabledReactions,
      signMessages:
        patch.signMessages !== undefined ? patch.signMessages : chat.signMessages,
    };
  });
}

export function manageChatMember(
  chats: Chat[],
  chatId: string,
  action: 'add' | 'remove' | 'restore' | 'promote' | 'demote',
  member: GroupMember
): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    const members = chat.members ?? [];
    const removed = chat.removedMembers ?? [];

    if (action === 'add') {
      if (members.some((m) => m.id === member.id)) return chat;
      return {
        ...chat,
        members: [...members, member],
        removedMembers: removed.filter((m) => m.id !== member.id),
        membersCount: (chat.membersCount ?? members.length) + 1,
      };
    }

    if (action === 'remove') {
      const target = members.find((m) => m.id === member.id);
      if (!target || target.role === 'owner') return chat;
      return {
        ...chat,
        members: members.filter((m) => m.id !== member.id),
        removedMembers: [{ ...target, role: 'member' }, ...removed.filter((m) => m.id !== member.id)],
        membersCount: Math.max(0, (chat.membersCount ?? members.length) - 1),
      };
    }

    if (action === 'restore') {
      const target = removed.find((m) => m.id === member.id);
      if (!target) return chat;
      return {
        ...chat,
        removedMembers: removed.filter((m) => m.id !== member.id),
        members: [...members, { ...target, role: 'member' }],
        membersCount: (chat.membersCount ?? members.length) + 1,
      };
    }

    if (action === 'promote' || action === 'demote') {
      const nextRole: GroupRole = action === 'promote' ? 'admin' : 'member';
      return {
        ...chat,
        members: members.map((m) =>
          m.id === member.id && m.role !== 'owner' ? { ...m, role: nextRole } : m
        ),
      };
    }

    return chat;
  });
}

export function updateChatMemberPermissions(
  chats: Chat[],
  chatId: string,
  memberId: string,
  permissions: NonNullable<GroupMember['adminPermissions']>
): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      members: (chat.members ?? []).map((m) =>
        m.id === memberId ? { ...m, adminPermissions: permissions } : m
      ),
    };
  });
}

export function getUnreadFolderCounts(chats: Chat[]) {
  const active = chats.filter((c) => !c.isArchived);
  return {
    all: active.reduce((acc, c) => acc + (c.unreadCount > 0 ? 1 : 0), 0),
    personal: active.filter((c) => (c.kind === 'direct' || c.kind === 'saved') && c.unreadCount > 0).length,
    groups: active.filter((c) => c.kind === 'group' && c.unreadCount > 0).length,
    channels: active.filter((c) => c.kind === 'channel' && c.unreadCount > 0).length,
    unread: active.filter((c) => c.unreadCount > 0).length,
    archived: chats.filter((c) => Boolean(c.isArchived)).length,
  };
}

export function getCurrentPersianTimeLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return toPersianDigits(`${hh}:${mm}`);
}

export function generateSmartReply(chat: Chat, userText: string): string | null {
  if (chat.kind === 'saved' || chat.kind === 'channel') return null;

  const t = userText.trim();
  if (t.includes('استیکر')) {
    return 'استیکر خیلی بامزه‌ای بود! 😄';
  }
  if (t.includes('سلام') || t.includes('درود')) {
    return chat.kind === 'group'
      ? 'سلام! خوش اومدی، بچه‌ها الان آنلاین میشن.'
      : 'سلام عزیز! خوبی؟ چه خبر؟';
  }
  if (t.includes('جلسه') || t.includes('ساعت') || t.includes('کی')) {
    return 'فکر کنم ساعت ۱۷ امروز باشه، الان لینک رو برات می‌فرستم.';
  }
  if (t.includes('ممنون') || t.includes('مرسی')) {
    return 'خواهش می‌کنم، در خدمتم!';
  }
  if (t.includes('عکس') || t.includes('فایل') || t.includes('گیف')) {
    return 'عالیه، دریافت شد! خیلی باحال بود.';
  }
  if (chat.kind === 'group') {
    return 'پیامت رو دیدم، بقیه اعضا هم تا چند دقیقه دیگه نظر میدن.';
  }
  return 'پیامت رسید! حتماً بررسی می‌کنم و خبر میدم.';
}
