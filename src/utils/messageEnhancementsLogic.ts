import type { Chat, Message, ScheduleRecurrence } from '../types/rubika';
import { toPersianDigits } from './chatLogic';

export function findMatchingMessageIds(messages: Message[], query: string): string[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return messages
    .filter((msg) => {
      const haystack = [msg.text, msg.gifTitle ?? '', msg.sharedPostCaption ?? '']
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    })
    .map((msg) => msg.id);
}

export function splitHighlightParts(
  text: string,
  query: string
): { text: string; isMatch: boolean }[] {
  const clean = query.trim();
  if (!clean || !text) {
    return [{ text, isMatch: false }];
  }

  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const rawParts = text.split(regex);

  const lowerClean = clean.toLowerCase();
  return rawParts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      isMatch: part.toLowerCase() === lowerClean,
    }));
}

export function formatScheduledDateTimeLabel(timestampMs: number): string {
  try {
    const formatted = new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestampMs));
    return formatted;
  } catch {
    const d = new Date(timestampMs);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return toPersianDigits(`${d.getMonth() + 1}/${d.getDate()} · ${hh}:${mm}`);
  }
}

export function getDefaultScheduleInputs(
  offsetMinutes = 30,
  baseDate: Date = new Date()
): { date: string; time: string } {
  const target = new Date(baseDate.getTime() + offsetMinutes * 60_000);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  const hours = String(target.getHours()).padStart(2, '0');
  const minutes = String(target.getMinutes()).padStart(2, '0');
  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`,
  };
}

export function parseLocalDateTimeInputs(
  dateStr: string,
  timeStr: string,
  nowMs: number = Date.now()
): { ok: boolean; scheduledAt?: number; error?: string } {
  if (!dateStr.trim() || !timeStr.trim()) {
    return { ok: false, error: 'لطفاً تاریخ و ساعت ارسال را مشخص کنید.' };
  }

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!dateMatch || !timeMatch) {
    return { ok: false, error: 'فرمت تاریخ یا ساعت نامعتبر است.' };
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  const targetDate = new Date(year, month, day, hour, minute, 0, 0);
  const ts = targetDate.getTime();
  if (
    Number.isNaN(ts) ||
    targetDate.getFullYear() !== year ||
    targetDate.getMonth() !== month ||
    targetDate.getDate() !== day
  ) {
    return { ok: false, error: 'تاریخ انتخاب‌شده معتبر نیست.' };
  }

  if (ts <= nowMs + 5_000) {
    return { ok: false, error: 'زمان ارسال باید در آینده باشد.' };
  }

  return { ok: true, scheduledAt: ts };
}

export function formatTimeLabelFromMs(timestampMs: number): string {
  const d = new Date(timestampMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return toPersianDigits(`${hh}:${mm}`);
}

export function formatRecurrenceLabel(recurrence?: ScheduleRecurrence): string {
  switch (recurrence) {
    case 'daily':
      return 'تکرار روزانه';
    case 'weekly':
      return 'تکرار هفتگی';
    case 'monthly':
      return 'تکرار ماهانه';
    default:
      return 'یک‌بار';
  }
}

export function computeNextRecurringTimestamp(
  baseMs: number,
  recurrence: ScheduleRecurrence,
  nowMs: number = Date.now()
): number {
  if (recurrence === 'none') return baseMs;
  const stepMs =
    recurrence === 'daily'
      ? 24 * 60 * 60 * 1000
      : recurrence === 'weekly'
      ? 7 * 24 * 60 * 60 * 1000
      : 30 * 24 * 60 * 60 * 1000;

  let next = baseMs + stepMs;
  while (next <= nowMs) {
    next += stepMs;
  }
  return next;
}

export function deliverDueScheduledMessages(
  chats: Chat[],
  nowMs: number
): { chats: Chat[]; deliveredItems: { chatId: string; text: string }[] } {
  const deliveredItems: { chatId: string; text: string }[] = [];
  let anyChanged = false;

  const nextChats = chats.map((chat) => {
    let chatChanged = false;
    const nextMessages: Message[] = [];

    for (const msg of chat.messages) {
      if (
        msg.status === 'scheduled' &&
        typeof msg.scheduledAt === 'number' &&
        msg.scheduledAt <= nowMs
      ) {
        chatChanged = true;
        anyChanged = true;
        deliveredItems.push({ chatId: chat.id, text: msg.text });

        const recurrence = msg.scheduleRecurrence ?? 'none';
        if (recurrence !== 'none') {
          nextMessages.push({
            ...msg,
            id: `${msg.id}-run-${nowMs}`,
            status: 'delivered',
            timestamp: formatTimeLabelFromMs(nowMs),
            scheduledAt: undefined,
            scheduledLabel: undefined,
            scheduleRecurrence: undefined,
          });
          const nextRunAt = computeNextRecurringTimestamp(msg.scheduledAt, recurrence, nowMs);
          nextMessages.push({
            ...msg,
            scheduledAt: nextRunAt,
            scheduledLabel: formatScheduledDateTimeLabel(nextRunAt),
            scheduleRecurrence: recurrence,
          });
        } else {
          nextMessages.push({
            ...msg,
            status: 'delivered',
            timestamp: formatTimeLabelFromMs(nowMs),
            scheduledAt: undefined,
            scheduledLabel: undefined,
          });
        }
      } else {
        nextMessages.push(msg);
      }
    }

    return chatChanged ? { ...chat, messages: nextMessages } : chat;
  });

  return {
    chats: anyChanged ? nextChats : chats,
    deliveredItems,
  };
}

export function deliverScheduledMessageNow(
  chats: Chat[],
  chatId: string,
  messageId: string,
  timeLabel: string
): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      messages: chat.messages.map((msg) =>
        msg.id === messageId && msg.status === 'scheduled'
          ? {
              ...msg,
              status: 'delivered' as const,
              timestamp: timeLabel,
              scheduledAt: undefined,
              scheduledLabel: undefined,
            }
          : msg
      ),
    };
  });
}

export function setChatDraft(
  drafts: Record<string, string>,
  chatId: string,
  text: string
): Record<string, string> {
  if (!text) {
    if (!(chatId in drafts)) return drafts;
    const next = { ...drafts };
    delete next[chatId];
    return next;
  }
  return {
    ...drafts,
    [chatId]: text,
  };
}
