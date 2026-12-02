import type { Message, ReplyPreview } from '../types/rubika';

export const SWIPE_REPLY_THRESHOLD_PX = 48;
export const MAX_SWIPE_OFFSET_PX = 84;

export function computeSwipeOffset(dx: number, dy: number): number {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  // Let vertical scrolling win if vertical motion dominates before horizontal lock
  if (absY > absX * 1.15 && absX < 18) {
    return 0;
  }

  // Slight damping so bubble swipe feels tactile
  const damped = dx * 0.78;
  if (damped > MAX_SWIPE_OFFSET_PX) return MAX_SWIPE_OFFSET_PX;
  if (damped < -MAX_SWIPE_OFFSET_PX) return -MAX_SWIPE_OFFSET_PX;
  return Math.round(damped);
}

export function shouldTriggerSwipeReply(
  dx: number,
  dy: number,
  threshold = SWIPE_REPLY_THRESHOLD_PX
): boolean {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  return absX >= threshold && absX > absY;
}

export function buildReplyPreviewFromMessage(msg: Message): ReplyPreview {
  let snippet = msg.text?.trim() ?? '';
  if (!snippet) {
    if (msg.kind === 'sticker') {
      snippet = msg.stickerTitle ? `استیکر: ${msg.stickerTitle}` : 'استیکر متحرک';
    } else if (msg.kind === 'gif') {
      snippet = msg.gifTitle ? `گیف: ${msg.gifTitle}` : 'گیف';
    } else if (msg.kind === 'voice') {
      snippet = 'پیام صوتی';
    } else if (msg.kind === 'image') {
      snippet = 'تصویر';
    } else if (msg.kind === 'post_share') {
      snippet = msg.sharedPostCaption || 'پست روبینو';
    } else {
      snippet = 'رسانه';
    }
  }

  return {
    messageId: msg.id,
    senderName: msg.senderName,
    snippet,
  };
}
