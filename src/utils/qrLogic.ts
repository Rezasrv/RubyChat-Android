import type { Chat, GroupMember } from '../types/rubika';

export interface PublicCommunityPreset {
  id: string;
  slug: string;
  title: string;
  kind: 'group' | 'channel';
  handle: string;
  inviteLink: string;
  description: string;
  avatarInitials: string;
  avatarBg: string;
  membersCount: number;
  isVerified?: boolean;
  welcomeMessage: string;
}

export const PUBLIC_QR_COMMUNITIES: PublicCommunityPreset[] = [
  {
    id: 'chat-public-ai',
    slug: 'iran_ai_hub',
    title: 'انجمن هوش مصنوعی ایران',
    kind: 'group',
    handle: '@iran_ai_hub',
    inviteLink: 'rubichat.ir/join/iran_ai_hub',
    description: 'گفتگو و تبادل تجربه درباره هوش مصنوعی، مدل‌های زبانی و پروژه‌های فارسی',
    avatarInitials: 'ها',
    avatarBg: 'bg-indigo-600',
    membersCount: 3840,
    isVerified: true,
    welcomeMessage: 'به انجمن هوش مصنوعی ایران خوش آمدید! سوال یا پروژه خود را به اشتراک بگذارید.',
  },
  {
    id: 'chat-public-cinema',
    slug: 'cinema_rubino',
    title: 'کانال سینما و نقد فیلم',
    kind: 'channel',
    handle: '@cinema_rubino',
    inviteLink: 'rubichat.ir/c/cinema_rubino',
    description: 'معرفی فیلم‌های روز دنیا و سینمای ایران، نقد و بررسی و پشت صحنه‌ها',
    avatarInitials: 'سن',
    avatarBg: 'bg-rose-600',
    membersCount: 64200,
    isVerified: true,
    welcomeMessage: 'پیشنهاد ویژه امشب تماشاخانه: مستند سینمای معاصر ایران و تحلیل کارگردانی.',
  },
  {
    id: 'chat-public-design',
    slug: 'uiux_persia',
    title: 'انجمن طراحی محصول و UI/UX',
    kind: 'group',
    handle: '@uiux_persia',
    inviteLink: 'rubichat.ir/join/uiux_persia',
    description: 'نقد رابط کاربری، دیزاین سیستم‌ها و ابزارهای طراحی وب و موبایل',
    avatarInitials: 'طپ',
    avatarBg: 'bg-teal-600',
    membersCount: 2190,
    welcomeMessage: 'سلام طراحان! این هفته چالش بازطراحی صفحه پروفایل اپلیکیشن‌های ایرانی را داریم.',
  },
];

export function normalizeQrSlug(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^rubichat\.ir\/(?:(join|c)\/)?/i, '')
    .replace(/^rubichat:\/\/(join|user)\//i, '')
    .replace(/^@/, '')
    .toLowerCase();
}

export function buildUserQrPayload(username: string): string {
  const clean = username.trim().replace(/^@+/, '');
  return `rubichat://user/@${clean || 'user'}`;
}

export function extractChatJoinSlug(
  target: Pick<Chat, 'id' | 'kind' | 'handle' | 'inviteLink'>
): string {
  if (target.handle) {
    return target.handle.replace(/^@+/, '').trim();
  }
  if (target.inviteLink) {
    const parts = target.inviteLink.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.trim();
  }
  return target.id;
}

export function buildChatJoinQrPayload(
  target: Pick<Chat, 'id' | 'kind' | 'handle' | 'inviteLink'>
): string {
  const slug = extractChatJoinSlug(target);
  return `rubichat://join/${slug}`;
}

export type ParsedQrPayload =
  | { type: 'user'; username: string }
  | { type: 'join'; slug: string }
  | { type: 'invalid'; error: string };

export function parseRubiChatQrPayload(rawInput: string): ParsedQrPayload {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { type: 'invalid', error: 'کد QR یا لینک دعوت خالی است.' };
  }

  const lower = trimmed.toLowerCase();

  if (lower.startsWith('rubichat://user/')) {
    const handle = trimmed.slice('rubichat://user/'.length).trim().replace(/^@+/, '');
    if (!handle || /\s/.test(handle)) {
      return { type: 'invalid', error: 'شناسه کاربری داخل کد QR معتبر نیست.' };
    }
    return { type: 'user', username: `@${handle}` };
  }

  if (lower.startsWith('rubichat://join/')) {
    const slug = trimmed.slice('rubichat://join/'.length).trim().replace(/^@+/, '');
    if (!slug || /\s/.test(slug)) {
      return { type: 'invalid', error: 'شناسه گروه یا کانال داخل کد QR معتبر نیست.' };
    }
    return { type: 'join', slug };
  }

  const webMatch = trimmed.match(/^(?:https?:\/\/)?rubichat\.ir\/(?:(?:join|c)\/)?([a-zA-Z0-9_.-]+)/i);
  if (webMatch?.[1]) {
    return { type: 'join', slug: webMatch[1] };
  }

  if (trimmed.startsWith('@') && !/\s/.test(trimmed) && trimmed.length >= 3) {
    return { type: 'user', username: trimmed };
  }

  return {
    type: 'invalid',
    error: 'فرمت کد QR پشتیبانی نمی‌شود. نمونه معتبر: rubichat://user/@arash یا rubichat://join/devs_iran',
  };
}

/**
 * Generates a deterministic 25x25 QR-like binary matrix (true = dark module)
 * complete with three 7x7 finder patterns, timing tracks, alignment square,
 * and deterministic hash-encoded payload bits so every payload produces a unique crisp SVG.
 */
export function generateQrMatrix(payload: string, size = 25): boolean[][] {
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const placeFinder = (row0: number, col0: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = row0 + r;
        const cc = col0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          matrix[rr][cc] = false; // quiet separator
        } else if (r === 0 || r === 6 || c === 0 || c === 6) {
          matrix[rr][cc] = true; // outer frame
        } else if (r >= 2 && r <= 4 && c >= 2 && c <= 4) {
          matrix[rr][cc] = true; // center 3x3
        } else {
          matrix[rr][cc] = false;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment pattern near bottom-right (for 25x25 at center 18,18)
  const alignCenter = size - 7;
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const rr = alignCenter + r;
      const cc = alignCenter + c;
      if (rr >= 0 && rr < size && cc >= 0 && cc < size) {
        reserved[rr][cc] = true;
        matrix[rr][cc] =
          Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
      }
    }
  }

  // Timing patterns on row 6 and col 6
  for (let i = 8; i < size - 8; i += 1) {
    reserved[6][i] = true;
    matrix[6][i] = i % 2 === 0;
    reserved[i][6] = true;
    matrix[i][6] = i % 2 === 0;
  }

  // Encode payload bytes into a repeatable PRNG-mixed bit stream
  const normalized = payload || 'rubichat';
  let seed = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    seed ^= normalized.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  const bits: boolean[] = [];
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    for (let b = 7; b >= 0; b -= 1) {
      bits.push(((code >> b) & 1) === 1);
    }
  }

  let bitIdx = 0;
  let state = seed || 0x9e3779b9;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (reserved[r][c]) continue;
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      const payloadBit = bits.length > 0 ? bits[bitIdx % bits.length] : false;
      const maskBit = ((r + c) % 2 === 0) !== ((state & 1) === 1);
      matrix[r][c] = payloadBit !== maskBit;
      bitIdx += 1;
    }
  }

  return matrix;
}

export function joinPublicChatBySlug(
  chats: Chat[],
  rawSlug: string,
  currentUser: GroupMember
): {
  ok: boolean;
  chats: Chat[];
  targetChat?: Chat;
  joinedNew: boolean;
  error?: string;
} {
  const slug = normalizeQrSlug(rawSlug);
  if (!slug) {
    return { ok: false, chats, joinedNew: false, error: 'شناسه گروه یا کانال نامعتبر است.' };
  }

  const existing = chats.find((c) => {
    if (c.kind !== 'group' && c.kind !== 'channel') return false;
    const candidates = [
      c.id,
      c.handle ? normalizeQrSlug(c.handle) : '',
      c.inviteLink ? normalizeQrSlug(c.inviteLink) : '',
    ];
    return candidates.includes(slug);
  });

  if (existing) {
    if (existing.kind === 'group' && existing.accessLevel === 'private') {
      return {
        ok: false,
        chats,
        joinedNew: false,
        error: `گروه «${existing.title}» خصوصی است و فقط با دعوت مستقیم مدیر امکان عضویت دارد.`,
      };
    }

    const alreadyMember = existing.members?.some((m) => m.id === currentUser.id) ?? false;
    const updatedChat: Chat = {
      ...existing,
      isArchived: false,
      unreadCount: 0,
      membersCount: alreadyMember ? existing.membersCount : (existing.membersCount ?? 0) + 1,
      members: alreadyMember ? existing.members : [...(existing.members ?? []), currentUser],
    };

    return {
      ok: true,
      chats: [updatedChat, ...chats.filter((c) => c.id !== existing.id)],
      targetChat: updatedChat,
      joinedNew: !alreadyMember,
    };
  }

  const preset = PUBLIC_QR_COMMUNITIES.find(
    (p) =>
      normalizeQrSlug(p.slug) === slug ||
      normalizeQrSlug(p.handle) === slug ||
      normalizeQrSlug(p.inviteLink) === slug
  );

  if (!preset) {
    return {
      ok: false,
      chats,
      joinedNew: false,
      error: `گروه یا کانال عمومی با شناسه «${rawSlug}» پیدا نشد.`,
    };
  }

  const createdChat: Chat = {
    id: preset.id,
    title: preset.title,
    kind: preset.kind,
    accessLevel: preset.kind === 'group' ? 'public' : undefined,
    bubbleTheme: 'teal',
    handle: preset.handle,
    inviteLink: preset.inviteLink,
    description: preset.description,
    avatarInitials: preset.avatarInitials,
    avatarBg: preset.avatarBg,
    isVerified: preset.isVerified,
    membersCount: preset.membersCount + 1,
    members: [currentUser],
    removedMembers: [],
    dailyViews: [],
    isPinned: false,
    isMuted: false,
    isArchived: false,
    unreadCount: 0,
    messages: [
      {
        id: `m-qr-${preset.id}`,
        senderId: preset.id,
        senderName: preset.title,
        isMe: false,
        kind: 'text',
        text: preset.welcomeMessage,
        timestamp: 'هم‌اکنون',
        status: 'read',
      },
    ],
  };

  return {
    ok: true,
    chats: [createdChat, ...chats],
    targetChat: createdChat,
    joinedNew: true,
  };
}
