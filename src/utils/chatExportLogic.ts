import type { Chat, ChatKind, Message } from '../types/rubika';

function getChatKindLabelFa(kind: ChatKind): string {
  switch (kind) {
    case 'direct':
      return 'گفتگوی شخصی';
    case 'group':
      return 'گروه';
    case 'channel':
      return 'کانال';
    case 'saved':
      return 'پیام‌های ذخیره‌شده';
  }
}

function getMessageMediaTag(msg: Message): string {
  switch (msg.kind) {
    case 'image':
      return '[تصویر]';
    case 'video':
      return `[ویدیو${msg.videoDurationSec ? ` ${msg.videoDurationSec} ثانیه` : ''}]`;
    case 'voice':
      return `[پیام صوتی${msg.voiceDurationSec ? ` ${msg.voiceDurationSec} ثانیه` : ''}]`;
    case 'gif':
      return `[گیف: ${msg.gifTitle ?? msg.text}]`;
    case 'sticker':
      return `[استیکر: ${msg.stickerTitle ?? msg.text}]`;
    case 'post_share':
      return `[پست روبینو از ${msg.sharedPostAuthor ?? 'کاربر'}]`;
    default:
      return '';
  }
}

export function buildExportFilename(chat: Chat, ext: 'json' | 'txt'): string {
  const rawSlug = (chat.handle || chat.peerUsername || chat.id || 'chat')
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  const safeSlug = rawSlug || 'rubichat';
  return `rubichat-${safeSlug}-history.${ext}`;
}

export function formatChatHistoryAsJson(
  chat: Chat,
  exportedAtIso: string = new Date().toISOString()
): string {
  const payload = {
    app: 'روبی‌چت (RubiChat)',
    exportedAt: exportedAtIso,
    chat: {
      id: chat.id,
      title: chat.title,
      kind: chat.kind,
      kindLabel: getChatKindLabelFa(chat.kind),
      handle: chat.handle ?? chat.peerUsername ?? null,
      description: chat.description ?? null,
      accessLevel: chat.accessLevel ?? null,
      membersCount: chat.membersCount ?? chat.members?.length ?? null,
    },
    messageCount: chat.messages.length,
    messages: chat.messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.senderName,
      isMe: m.isMe,
      kind: m.kind,
      text: m.text,
      timestamp: m.timestamp,
      status: m.status,
      isEdited: Boolean(m.isEdited),
      editedAtLabel: m.editedAtLabel ?? null,
      isForwarded: Boolean(m.isForwarded),
      replyTo: m.replyTo ?? null,
      media:
        m.kind === 'image'
          ? { type: 'image', url: m.imageUrl ?? null }
          : m.kind === 'video'
            ? {
                type: 'video',
                url: m.videoUrl ?? null,
                posterUrl: m.videoPosterUrl ?? null,
                durationSec: m.videoDurationSec ?? null,
              }
            : m.kind === 'voice'
              ? { type: 'voice', durationSec: m.voiceDurationSec ?? null }
              : null,
      reactions: m.reactions ?? [],
    })),
  };

  return JSON.stringify(payload, null, 2);
}

export function formatChatHistoryAsText(
  chat: Chat,
  exportedAtLabel: string = new Date().toLocaleString('fa-IR')
): string {
  const lines: string[] = [
    `========================================`,
    `تاریخچه گفتگوی روبی‌چت: ${chat.title}`,
    `نوع گفتگو: ${getChatKindLabelFa(chat.kind)}`,
    ...(chat.handle || chat.peerUsername
      ? [`شناسه: ${chat.handle ?? chat.peerUsername}`]
      : []),
    `تعداد کل پیام‌ها: ${chat.messages.length}`,
    `زمان تهیه خروجی: ${exportedAtLabel}`,
    `========================================`,
    ``,
  ];

  if (chat.messages.length === 0) {
    lines.push('هیچ پیامی در این گفتگو ثبت نشده است.');
    return lines.join('\n');
  }

  for (const msg of chat.messages) {
    const flags: string[] = [];
    if (msg.isForwarded) flags.push('هدایت‌شده');
    if (msg.isEdited) flags.push('ویرایش‌شده');
    if (msg.status === 'scheduled') flags.push('زمان‌بندی‌شده');
    const flagStr = flags.length > 0 ? ` (${flags.join('، ')})` : '';

    if (msg.replyTo) {
      lines.push(`  ↪ پاسخ به ${msg.replyTo.senderName}: "${msg.replyTo.snippet}"`);
    }

    const mediaTag = getMessageMediaTag(msg);
    const bodyParts = [mediaTag, msg.text].filter(Boolean).join(' ');
    lines.push(`[${msg.timestamp}] ${msg.senderName}${flagStr}: ${bodyParts}`);

    if (msg.reactions && msg.reactions.length > 0) {
      const reactSummary = msg.reactions.map((r) => `${r.emoji}×${r.count}`).join(' ');
      lines.push(`  واکنش‌ها: ${reactSummary}`);
    }
  }

  return lines.join('\n');
}
