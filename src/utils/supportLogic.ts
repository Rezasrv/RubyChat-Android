import type { SupportMessage, SupportTicket } from '../types/rubika';
import { getCurrentPersianTimeLabel } from './chatLogic';

export function getOrCreateUserSupportTicket(
  tickets: SupportTicket[],
  user: { id: string; name: string; username: string; phone: string }
): SupportTicket {
  const existing = tickets.find(
    (t) =>
      t.username.toLowerCase() === user.username.toLowerCase() ||
      t.userId === user.id
  );
  if (existing) return existing;

  const now = getCurrentPersianTimeLabel();
  return {
    id: `sup-${user.id || Date.now()}`,
    userId: user.id,
    userName: user.name,
    username: user.username,
    phone: user.phone,
    status: 'ai_active',
    category: 'پشتیبانی عمومی',
    updatedAt: now,
    unreadByOwner: 0,
    unreadByUser: 0,
    messages: [
      {
        id: `sm-welcome-${Date.now()}`,
        sender: 'ai',
        senderName: 'دستیار هوشمند روبی‌چت',
        text: `سلام ${user.name} عزیز! من دستیار هوشمند روبی‌چت هستم. هر سؤالی درباره کیف پول، اشتراک پرمیوم، تنظیمات یا امنیت دارید بپرسید؛ اگر هم نیاز به بررسی کارشناس بود، مستقیم به کارشناس زنده متصل می‌شوید.`,
        timestamp: now,
        suggestedActions: [
          'راهنمای کیف پول و تراکنش',
          'سؤال درباره اشتراک پرمیوم',
          'اتصال مستقیم به کارشناس',
        ],
      },
    ],
  };
}

export function appendSupportMessage(
  tickets: SupportTicket[],
  ticketDraft: SupportTicket,
  message: Omit<SupportMessage, 'id' | 'timestamp'> & { id?: string; timestamp?: string },
  options: {
    status?: SupportTicket['status'];
    category?: string;
    incrementOwnerUnread?: boolean;
    incrementUserUnread?: boolean;
  } = {}
): SupportTicket[] {
  const timestamp = message.timestamp ?? getCurrentPersianTimeLabel();
  const nextMessage: SupportMessage = {
    id: message.id ?? `sm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    sender: message.sender,
    senderName: message.senderName,
    text: message.text,
    timestamp,
    escalated: message.escalated,
    suggestedActions: message.suggestedActions,
  };

  const exists = tickets.some((t) => t.id === ticketDraft.id);
  const baseList = exists ? tickets : [ticketDraft, ...tickets];

  return baseList.map((ticket) => {
    if (ticket.id !== ticketDraft.id) return ticket;
    return {
      ...ticket,
      status: options.status ?? ticket.status,
      category: options.category ?? ticket.category,
      updatedAt: timestamp,
      unreadByOwner: options.incrementOwnerUnread
        ? ticket.unreadByOwner + 1
        : ticket.unreadByOwner,
      unreadByUser: options.incrementUserUnread
        ? ticket.unreadByUser + 1
        : ticket.unreadByUser,
      messages: [...ticket.messages, nextMessage],
    };
  });
}

export function escalateTicketToSpecialist(
  tickets: SupportTicket[],
  ticketId: string,
  userName: string
): SupportTicket[] {
  const now = getCurrentPersianTimeLabel();
  return tickets.map((ticket) => {
    if (ticket.id !== ticketId) return ticket;
    return {
      ...ticket,
      status: 'waiting_agent',
      updatedAt: now,
      unreadByOwner: ticket.unreadByOwner + 1,
      messages: [
        ...ticket.messages,
        {
          id: `sm-esc-${Date.now()}`,
          sender: 'ai',
          senderName: 'سیستم پشتیبانی روبی‌چت',
          text: `${userName} عزیز، گفتگوی شما با اولویت بالا به کارشناس پشتیبانی و پنل مدیریت ارجاع شد. کارشناس به‌زودی در همین گفتگو پاسخ می‌دهد.`,
          timestamp: now,
          escalated: true,
        },
      ],
    };
  });
}

export function markTicketReadByRole(
  tickets: SupportTicket[],
  ticketId: string,
  role: 'owner' | 'user'
): SupportTicket[] {
  return tickets.map((ticket) => {
    if (ticket.id !== ticketId) return ticket;
    return role === 'owner'
      ? { ...ticket, unreadByOwner: 0 }
      : { ...ticket, unreadByUser: 0 };
  });
}

export function setSupportTicketStatusBySpecialist(
  tickets: SupportTicket[],
  ticketId: string,
  nextStatus: 'resolved' | 'agent_replied',
  specialistName = 'کارشناس پشتیبانی'
): SupportTicket[] {
  const now = getCurrentPersianTimeLabel();
  return tickets.map((ticket) => {
    if (ticket.id !== ticketId) return ticket;
    const noticeText =
      nextStatus === 'resolved'
        ? 'این تیکت توسط کارشناس پشتیبانی بسته شد. در صورت نیاز مجدد می‌توانید در همین گفتگو پیام بفرستید یا تیکت جدید ثبت کنید.'
        : 'این تیکت توسط کارشناس پشتیبانی برای پیگیری مجدد بازگشایی شد.';
    return {
      ...ticket,
      status: nextStatus,
      updatedAt: now,
      unreadByOwner: 0,
      unreadByUser: ticket.unreadByUser + 1,
      messages: [
        ...ticket.messages,
        {
          id: `sm-status-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          sender: 'agent',
          senderName: specialistName,
          text: noticeText,
          timestamp: now,
        },
      ],
    };
  });
}

export function filterOwnerVisibleTickets(tickets: SupportTicket[]): SupportTicket[] {
  return tickets.filter(
    (t) =>
      t.status === 'waiting_agent' ||
      t.status === 'agent_replied' ||
      t.status === 'resolved' ||
      t.messages.some((m) => Boolean(m.escalated) || m.sender === 'agent')
  );
}

export interface SpecialistVerificationResult {
  ok: boolean;
  normalizedIdentifier?: string;
  lastName?: string;
  error?: string;
}

function normalizeVerificationPhoneOrId(raw: string): string {
  const persianToEnglish = raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const noSpaces = persianToEnglish.replace(/[\s-]+/g, '');
  if (/^(?:\+98|0098)9\d{9}$/.test(noSpaces)) {
    return `0${noSpaces.replace(/^(?:\+98|0098)/, '')}`;
  }
  if (/^9\d{9}$/.test(noSpaces)) {
    return `0${noSpaces}`;
  }
  return noSpaces;
}

export function validateSpecialistVerification(
  identifierRaw: string,
  lastNameRaw: string
): SpecialistVerificationResult {
  const identifier = normalizeVerificationPhoneOrId(identifierRaw);
  const lastName = lastNameRaw.trim().replace(/\s+/g, ' ');

  if (!identifier) {
    return { ok: false, error: 'لطفاً آیدی (@username) یا شماره موبایل خود را وارد کنید.' };
  }

  const isMobile = /^09\d{9}$/.test(identifier);
  const isHandle = /^@?[a-zA-Z0-9_]{3,32}$/.test(identifier);

  if (!isMobile && !isHandle) {
    return {
      ok: false,
      error: 'فرمت آیدی یا شماره موبایل معتبر نیست (مثال: 09123456789 یا @ali_dev).',
    };
  }

  if (lastName.length < 2) {
    return { ok: false, error: 'لطفاً نام خانوادگی معتبر (حداقل ۲ حرف) را وارد کنید.' };
  }

  const normalizedIdentifier = isMobile
    ? identifier
    : identifier.startsWith('@')
      ? identifier.toLowerCase()
      : `@${identifier.toLowerCase()}`;

  return {
    ok: true,
    normalizedIdentifier,
    lastName,
  };
}

export function filterSpecialistTicketHistory(
  tickets: SupportTicket[],
  userHandle?: string
): SupportTicket[] {
  const cleanHandle = (userHandle ?? '').trim().toLowerCase().replace(/^@/, '');
  return tickets.filter((t) => {
    const matchesUser = cleanHandle
      ? t.username.trim().toLowerCase().replace(/^@/, '') === cleanHandle
      : true;
    const hasSpecialistActivity =
      t.status !== 'ai_active' ||
      Boolean(t.verifiedLastName) ||
      t.messages.some((m) => Boolean(m.escalated) || m.sender === 'agent');
    return matchesUser && hasSpecialistActivity;
  });
}


