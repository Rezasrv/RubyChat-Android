import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  Headphones,
  History,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AiChatSession,
  DirectoryUser,
  RubinoPost,
  SupportMessage,
  SupportTicket,
  UserProfile,
} from '../types/rubika';
import {
  filterOwnerVisibleTickets,
  filterSpecialistTicketHistory,
  getOrCreateUserSupportTicket,
  validateSpecialistVerification,
} from '../utils/supportLogic';
import {
  buildInstantSupportAiReply,
  type SupportAssistantMode,
} from '../utils/supportAiFallback';
import {
  canDisplayBirthDate,
  formatBirthDateDisplay,
  hasSavedContactPhone,
} from '../utils/birthDateLogic';
import { getCurrentPersianTimeLabel, toPersianDigits } from '../utils/chatLogic';
import { Avatar } from './Avatar';

interface LiveSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: UserProfile;
  currentAccountId: string;
  tickets: SupportTicket[];
  directoryUsers?: DirectoryUser[];
  rubinoPosts?: RubinoPost[];
  onSendUserMessage: (
    ticket: SupportTicket,
    text: string,
    mode?: SupportAssistantMode | 'specialist'
  ) => Promise<void>;
  onEscalateToSpecialist: (ticketId: string) => void;
  onCloseTicketByUser?: (ticketId: string) => void;
  onOwnerReply: (ticketId: string, text: string, markResolved?: boolean) => void;
  onOwnerUpdateTicketStatus?: (
    ticketId: string,
    nextStatus: 'resolved' | 'agent_replied'
  ) => void;
  onOpenDirectWithUser?: (user: DirectoryUser) => void;
  onMarkTicketRead: (ticketId: string, role: 'owner' | 'user') => void;
}

type UserAssistantTemplate = 'general' | 'specialist';

interface PrivateAiStoreV3 {
  activeSessionId: string;
  sessions: AiChatSession[];
}

const CodeBlockCard: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    try {
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(code).catch(() => {});
      }
    } catch {
      // Ignore clipboard fallback failures
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      dir="ltr"
      className="my-2.5 rounded-xl overflow-hidden bg-slate-950 text-slate-100 border border-slate-800 shadow-sm text-left [unicode-bidi:isolate]"
    >
      <div
        dir="ltr"
        className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 text-left"
      >
        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
          {lang || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-sans font-semibold flex items-center gap-1 cursor-pointer transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span>کپی شد</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>کپی کد</span>
            </>
          )}
        </button>
      </div>
      <pre dir="ltr" className="p-3 overflow-x-auto text-[11px] leading-5 font-mono text-left [unicode-bidi:isolate]">
        <code dir="ltr">{code}</code>
      </pre>
    </div>
  );
};

function renderMarkdownSegment(segment: string): React.ReactNode {
  const lines = segment.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={i} className="h-1.5" />;
    }
    if (trimmed === '---' || trimmed === '***') {
      return <hr key={i} className="my-2 border-slate-200 dark:border-slate-700" />;
    }
    const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      const level = hMatch[1].length;
      return (
        <div
          key={i}
          className={`font-black text-slate-950 dark:text-white mt-2 mb-1 ${
            level === 1 ? 'text-[15px]' : level === 2 ? 'text-[14px]' : 'text-[13px]'
          }`}
        >
          {renderInlineRichText(hMatch[2])}
        </div>
      );
    }
    if (trimmed.startsWith('> ')) {
      return (
        <div
          key={i}
          className="my-1 pr-3 border-r-2 border-amber-500/80 text-slate-700 dark:text-slate-300 italic"
        >
          {renderInlineRichText(trimmed.slice(2))}
        </div>
      );
    }
    const bulletMatch = /^[•*-]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      return (
        <div key={i} className="flex items-start gap-2 my-0.5 pr-1">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-current opacity-65 shrink-0" />
          <div className="flex-1 min-w-0">{renderInlineRichText(bulletMatch[1])}</div>
        </div>
      );
    }
    const numMatch = /^([0-9۰-۹]+)[.)]\s+(.+)$/.exec(trimmed);
    if (numMatch) {
      return (
        <div key={i} className="flex items-start gap-2 my-0.5 pr-1">
          <span className="font-extrabold text-[11px] opacity-80 shrink-0 tabular-nums">
            {numMatch[1]}.
          </span>
          <div className="flex-1 min-w-0">{renderInlineRichText(numMatch[2])}</div>
        </div>
      );
    }
    return (
      <div key={i} className="my-0.5">
        {renderInlineRichText(line)}
      </div>
    );
  });
}

function renderInlineCodeOnly(rawText: string): React.ReactNode {
  const parts = rawText.split(/(`[^`\n]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-900/10 dark:bg-white/15 font-mono text-[11px] font-semibold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderInlineRichText(rawText: string): React.ReactNode {
  const tokens = rawText.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold">
          {renderInlineCodeOnly(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-900/10 dark:bg-white/15 font-mono text-[11px] font-semibold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderRichMessageText(rawText: string): React.ReactNode {
  const blocks = rawText.split(/(```[\s\S]*?```)/g);
  return blocks.map((block, idx) => {
    if (block.startsWith('```') && block.endsWith('```') && block.length >= 6) {
      const inner = block.slice(3, -3);
      const newlineIdx = inner.indexOf('\n');
      const lang = newlineIdx > -1 ? inner.slice(0, newlineIdx).trim() : '';
      const codeBody = newlineIdx > -1 ? inner.slice(newlineIdx + 1) : inner;
      return <CodeBlockCard key={idx} lang={lang} code={codeBody.trim()} />;
    }
    return <React.Fragment key={idx}>{renderMarkdownSegment(block)}</React.Fragment>;
  });
}

const USER_TEMPLATES: Array<{
  id: UserAssistantTemplate;
  shortTitle: string;
  title: string;
  subtitle: string;
  suggestions: string[];
}> = [
  {
    id: 'general',
    shortTitle: 'دستیار هوشمند',
    title: 'هوش روبی · همه‌کاره، سریع و تحلیلی',
    subtitle: 'پاسخ فوری کوتاه، متوسط و کامل برای پرسش‌های آسان تا تخصصی + حافظه گفتگو',
    suggestions: [
      'سلام خوبی چطوری؟',
      'درباره کوروش و هخامنشیان بگو',
      'یک انشا بزرگ درباره طبیعت بنویس',
    ],
  },
  {
    id: 'specialist',
    shortTitle: 'کارشناس زنده',
    title: 'پشتیبانی زنده (کارشناس و مدیر)',
    subtitle: 'تایید هویت سریع و ارسال تیکت مستقیم با تاریخچه گفتگو',
    suggestions: ['درخواست بررسی حساب', 'پیگیری تراکنش مالی'],
  },
];

function createWelcomeSession(userName: string): AiChatSession {
  const now = getCurrentPersianTimeLabel();
  const display = userName.trim() || 'دوست عزیز';
  return {
    id: `ai-sess-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: 'گفتگوی جدید با هوش روبی',
    updatedAt: now,
    messages: [
      {
        id: `priv-gen-welcome-${Date.now()}`,
        sender: 'ai',
        senderName: 'هوش روبی (دوست هوشمند شما)',
        text: `سلام ${display} عزیز! 🌟 خوشحالم کنارتان هستم.\nاز پاسخ‌های کوتاه و صمیمی تا تحلیل‌های علمی، تاریخی، کدنویسی و نگارش کامل آماده گفتگو هستم.`,
        timestamp: now,
        suggestedActions: [
          'سلام خوبی چطوری؟',
          'درباره هخامنشیان و کوروش بگو',
          'یک انشا بزرگ درباره طبیعت بنویس',
        ],
      },
    ],
  };
}

function createDefaultStore(userName: string): PrivateAiStoreV3 {
  const firstSess = createWelcomeSession(userName);
  return {
    activeSessionId: firstSess.id,
    sessions: [firstSess],
  };
}

function loadPrivateAiStore(accountId: string, userName: string): PrivateAiStoreV3 {
  const key = `rubichat_ai_sessions_v3_${accountId || 'default'}`;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PrivateAiStoreV3>;
        if (Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
          const activeId =
            parsed.activeSessionId &&
            parsed.sessions.some((s) => s.id === parsed.activeSessionId)
              ? parsed.activeSessionId
              : parsed.sessions[0].id;
          return {
            activeSessionId: activeId,
            sessions: parsed.sessions,
          };
        }
      }
    } catch {
      // Fall through to clean default
    }
  }
  return createDefaultStore(userName);
}

export const LiveSupportModal: React.FC<LiveSupportModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  currentAccountId,
  tickets,
  directoryUsers = [],
  rubinoPosts = [],
  onSendUserMessage,
  onEscalateToSpecialist,
  onCloseTicketByUser,
  onOwnerReply,
  onOwnerUpdateTicketStatus,
  onOpenDirectWithUser,
  onMarkTicketRead,
}) => {
  const isOwner = Boolean(currentProfile.isOwner);
  const [activeMode, setActiveMode] = useState<'user_chat' | 'owner_inbox'>(
    isOwner ? 'owner_inbox' : 'user_chat'
  );
  const [userTemplate, setUserTemplate] = useState<UserAssistantTemplate>('general');
  const [store, setStore] = useState<PrivateAiStoreV3>(() =>
    loadPrivateAiStore(currentAccountId, currentProfile.name)
  );
  const [showHistoryMenu, setShowHistoryMenu] = useState(false);
  const [showTicketHistoryDrawer, setShowTicketHistoryDrawer] = useState(false);
  const [specIdentifier, setSpecIdentifier] = useState(
    () => currentProfile.phone || currentProfile.username || ''
  );
  const [specLastName, setSpecLastName] = useState('');
  const [specVerifyError, setSpecVerifyError] = useState('');
  const [specVerifiedLocal, setSpecVerifiedLocal] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [mobileOwnerPane, setMobileOwnerPane] = useState<'list' | 'thread'>('list');
  const [inspectedUserTicket, setInspectedUserTicket] = useState<SupportTicket | null>(null);
  const [draft, setDraft] = useState('');
  const [ownerReplyDraft, setOwnerReplyDraft] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const handleCopyAiMessage = (msgId: string, text: string) => {
    let copied = false;
    if (typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // ignore fallback error
      }
    }
    if (!copied && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {
        // Clipboard permission ignored cleanly
      });
    }
    setCopiedMsgId(msgId);
    window.setTimeout(() => {
      setCopiedMsgId((prev) => (prev === msgId ? null : prev));
    }, 1800);
  };

  useEffect(() => {
    setStore(loadPrivateAiStore(currentAccountId, currentProfile.name));
    setShowHistoryMenu(false);
    setActiveMode(isOwner ? 'owner_inbox' : 'user_chat');
  }, [currentAccountId, currentProfile.name, isOwner]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = `rubichat_ai_sessions_v3_${currentAccountId || 'default'}`;
    try {
      window.localStorage.setItem(key, JSON.stringify(store));
    } catch {
      // Ignore quota errors
    }
  }, [store, currentAccountId]);

  const ownerVisibleTickets = useMemo(() => filterOwnerVisibleTickets(tickets), [tickets]);
  const specialistTicketHistory = useMemo(
    () => filterSpecialistTicketHistory(tickets, currentProfile.username),
    [tickets, currentProfile.username]
  );

  const userTicket = getOrCreateUserSupportTicket(tickets, {
    id: currentAccountId,
    name: currentProfile.name,
    username: currentProfile.username,
    phone: currentProfile.phone,
  });

  const isSpecialistVerified =
    specVerifiedLocal ||
    Boolean(userTicket.verifiedLastName) ||
    userTicket.status === 'waiting_agent' ||
    userTicket.status === 'agent_replied';

  useEffect(() => {
    if (!isOpen) return;
    if (!isOwner && userTicket.unreadByUser > 0) {
      setActiveMode('user_chat');
      setUserTemplate('specialist');
    }
  }, [isOpen, isOwner, userTicket.unreadByUser]);

  const ownerSelectedTicket =
    ownerVisibleTickets.find((t) => t.id === selectedTicketId) ??
    ownerVisibleTickets[0] ??
    null;

  const activeAiSession = useMemo(
    () =>
      store.sessions.find((s) => s.id === store.activeSessionId) ?? store.sessions[0],
    [store.sessions, store.activeSessionId]
  );

  const activeDisplayedMessages: SupportMessage[] =
    userTemplate === 'general'
      ? activeAiSession?.messages ?? []
      : userTicket.messages;

  useEffect(() => {
    if (!isOpen) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [
    isOpen,
    activeDisplayedMessages.length,
    ownerSelectedTicket?.messages.length,
    activeMode,
    userTemplate,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    if (
      activeMode === 'owner_inbox' &&
      ownerSelectedTicket &&
      ownerSelectedTicket.unreadByOwner > 0
    ) {
      onMarkTicketRead(ownerSelectedTicket.id, 'owner');
    } else if (
      activeMode === 'user_chat' &&
      userTemplate === 'specialist' &&
      userTicket.unreadByUser > 0
    ) {
      onMarkTicketRead(userTicket.id, 'user');
    }
  }, [
    isOpen,
    activeMode,
    userTemplate,
    ownerSelectedTicket?.id,
    userTicket.id,
    ownerSelectedTicket?.unreadByOwner,
    userTicket.unreadByUser,
  ]);

  const inspectedProfileData = useMemo(() => {
    if (!inspectedUserTicket) return null;
    const normHandle = inspectedUserTicket.username.trim().toLowerCase();
    const dirMatch =
      directoryUsers.find(
        (u) =>
          u.username.toLowerCase() === normHandle ||
          u.id === inspectedUserTicket.userId
      ) ?? null;
    const postsByUser = rubinoPosts.filter(
      (p) => p.authorHandle.toLowerCase() === normHandle
    );
    const displayBirth =
      dirMatch &&
      canDisplayBirthDate(
        dirMatch.birthDateLabel,
        dirMatch.showBirthDate,
        dirMatch.birthDateVisibility,
        { isContact: hasSavedContactPhone(dirMatch.phone) }
      )
        ? formatBirthDateDisplay(dirMatch.birthDateLabel)
        : null;
    return {
      ticket: inspectedUserTicket,
      dirUser: dirMatch,
      posts: postsByUser,
      birthInfo: displayBirth,
    };
  }, [inspectedUserTicket, directoryUsers, rubinoPosts]);

  if (!isOpen) return null;

  const totalOwnerUnread = ownerVisibleTickets.reduce(
    (acc, t) => acc + t.unreadByOwner,
    0
  );
  const activeTemplateObj =
    USER_TEMPLATES.find((t) => t.id === userTemplate) ?? USER_TEMPLATES[0];

  const handleStartNewAiSession = () => {
    const fresh = createWelcomeSession(currentProfile.name);
    setStore((prev) => ({
      ...prev,
      activeSessionId: fresh.id,
      sessions: [fresh, ...prev.sessions].slice(0, 20),
    }));
    setShowHistoryMenu(false);
  };

  const handleSelectAiSession = (sessionId: string) => {
    setStore((prev) => ({
      ...prev,
      activeSessionId: sessionId,
    }));
    setShowHistoryMenu(false);
  };

  const handleDeleteAiSession = (sessionId: string) => {
    setStore((prev) => {
      const remaining = prev.sessions.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createWelcomeSession(currentProfile.name);
        return {
          ...prev,
          activeSessionId: fresh.id,
          sessions: [fresh],
        };
      }
      const nextActive =
        prev.activeSessionId === sessionId ? remaining[0].id : prev.activeSessionId;
      return {
        ...prev,
        activeSessionId: nextActive,
        sessions: remaining,
      };
    });
  };

  const handleSendPrivateAi = async (text: string) => {
    const mode: SupportAssistantMode = 'general';
    const nowLabel = getCurrentPersianTimeLabel();
    const targetSessionId = activeAiSession?.id ?? store.activeSessionId;
    const userMsg: SupportMessage = {
      id: `priv-u-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sender: 'user',
      senderName: currentProfile.name,
      text,
      timestamp: nowLabel,
    };

    const existingList = activeAiSession?.messages ?? [];
    const existingHistory = existingList.slice(-24).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setStore((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => {
        if (s.id !== targetSessionId) return s;
        const hasUserMsg = s.messages.some((m) => m.sender === 'user');
        const nextTitle = hasUserMsg ? s.title : text.slice(0, 36);
        return {
          ...s,
          title: nextTitle,
          updatedAt: nowLabel,
          messages: [...s.messages, userMsg],
        };
      }),
    }));

    const instantFallback = buildInstantSupportAiReply(text, currentProfile.name, mode, existingHistory);
    const aiMsgId = `priv-ai-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const senderTitle = 'هوش روبی (دوست هوشمند شما)';

    let streamedReply = '';
    let finalReplyText = instantFallback.reply;
    let suggestedActions = instantFallback.suggestedActions;

    const upsertPrivateAiReply = (
      nextText: string,
      opts?: { actions?: string[] }
    ) => {
      const replyTime = getCurrentPersianTimeLabel();
      const applyUpdate = (list: SupportMessage[]): SupportMessage[] => {
        const exists = list.some((m) => m.id === aiMsgId);
        return exists
          ? list.map((m) =>
              m.id === aiMsgId
                ? {
                    ...m,
                    text: nextText,
                    escalated: false,
                    suggestedActions: opts?.actions ?? m.suggestedActions,
                  }
                : m
            )
          : [
              ...list,
              {
                id: aiMsgId,
                sender: 'ai' as const,
                senderName: senderTitle,
                text: nextText,
                timestamp: replyTime,
                escalated: false,
                suggestedActions: opts?.actions ?? instantFallback.suggestedActions,
              },
            ];
      };

      setStore((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === targetSessionId
            ? { ...s, updatedAt: replyTime, messages: applyUpdate(s.messages) }
            : s
        ),
      }));
    };

    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    const controller = new AbortController();
    const overallTimeoutId = window.setTimeout(() => {
      controller.abort();
      if (reader) {
        void reader.cancel().catch(() => {});
      }
    }, 25000);

    try {
      const res = await fetch('/api/support/ai/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          userName: currentProfile.name,
          username: currentProfile.username,
          mode,
          history: existingHistory,
        }),
      });

      const contentType = res.headers.get('content-type') ?? '';
      if (res.ok && contentType.includes('text/event-stream') && res.body) {
        reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          let chunkTimeoutId: number | undefined;
          const readResult = await Promise.race([
            reader.read(),
            new Promise<never>((_, reject) => {
              chunkTimeoutId = window.setTimeout(() => {
                reject(new Error('stream_chunk_timeout'));
              }, 14000);
            }),
          ]).finally(() => {
            if (chunkTimeoutId !== undefined) {
              window.clearTimeout(chunkTimeoutId);
            }
          });
          if (readResult.done) break;
          buffer += decoder.decode(readResult.value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';
          for (const frame of frames) {
            const line = frame.split('\n').find((l) => l.startsWith('data:'));
            if (!line) continue;
            try {
              const payload = JSON.parse(line.slice(5).trim()) as {
                type?: string;
                text?: string;
                reply?: string;
                escalateToHuman?: boolean;
                suggestedActions?: string[];
              };
              if (payload.type === 'chunk' && typeof payload.text === 'string') {
                streamedReply += payload.text;
                upsertPrivateAiReply(streamedReply, {
                  actions: suggestedActions,
                });
              } else if (payload.type === 'done') {
                if (typeof payload.reply === 'string' && payload.reply.trim()) {
                  finalReplyText = payload.reply.trim();
                } else if (streamedReply.trim()) {
                  finalReplyText = streamedReply.trim();
                }
                if (Array.isArray(payload.suggestedActions) && payload.suggestedActions.length > 0) {
                  suggestedActions = payload.suggestedActions;
                }
              }
            } catch {
              // Ignore malformed SSE frame
            }
          }
        }
      }
    } catch {
      // Fallback cleanly to instant local KB
    } finally {
      window.clearTimeout(overallTimeoutId);
      if (reader) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancel error
        }
      }
    }

    if (!streamedReply.trim()) {
      finalReplyText = instantFallback.reply;
    }

    upsertPrivateAiReply(finalReplyText, {
      actions: suggestedActions,
    });
  };

  const handleSendUser = async (overrideText?: string) => {
    const text = (overrideText ?? draft).trim();
    if (!text || isAiLoading) return;
    if (userTemplate === 'specialist' && !isSpecialistVerified) {
      setSpecVerifyError('ابتدا آیدی یا شماره موبایل و نام خانوادگی خود را تایید کنید.');
      return;
    }
    if (!overrideText) setDraft('');
    setAiError('');
    setIsAiLoading(true);
    let specialistTimer: number | undefined;
    try {
      if (userTemplate === 'general') {
        await handleSendPrivateAi(text);
      } else {
        await Promise.race([
          onSendUserMessage(userTicket, text, 'specialist'),
          new Promise<never>((_, reject) => {
            specialistTimer = window.setTimeout(() => {
              reject(new Error('زمان انتظار پاسخ کارشناس تمام شد. لطفاً دوباره تلاش کنید.'));
            }, 28000);
          }),
        ]);
      }
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'ارتباط برقرار نشد. لطفاً دوباره تلاش کنید.'
      );
    } finally {
      if (specialistTimer !== undefined) {
        window.clearTimeout(specialistTimer);
      }
      setIsAiLoading(false);
    }
  };

  const handleVerifySpecialist = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateSpecialistVerification(specIdentifier, specLastName);
    if (!res.ok) {
      setSpecVerifyError(res.error ?? 'اطلاعات تایید نامعتبر است.');
      return;
    }
    setSpecVerifyError('');
    setSpecVerifiedLocal(true);
  };

  const handleSendOwnerReply = (markResolved = false) => {
    if (!ownerSelectedTicket) return;
    const text = ownerReplyDraft.trim();
    if (!text) {
      if (markResolved) {
        onOwnerUpdateTicketStatus?.(ownerSelectedTicket.id, 'resolved');
      }
      return;
    }
    onOwnerReply(ownerSelectedTicket.id, text, markResolved);
    setOwnerReplyDraft('');
  };

  const handleSwitchToSpecialist = (escalateNow = false) => {
    setUserTemplate('specialist');
    if (
      escalateNow &&
      userTicket.status !== 'waiting_agent' &&
      userTicket.status !== 'agent_replied'
    ) {
      onEscalateToSpecialist(userTicket.id);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="live-support-modal"
      className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-slate-950"
      dir="rtl"
    >
      {/* Crisp Header */}
      <header
        data-solid-header="true"
        className="px-3 sm:px-6 py-3 bg-slate-950 text-white border-b border-white/10 flex items-center justify-between gap-2 shrink-0 shadow-sm"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="support-back-btn"
            onClick={onClose}
            aria-label="بازگشت به برنامه"
            className="min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت</span>
          </button>
          <div className="min-w-0 flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-extrabold truncate">
              هوش مصنوعی و کارشناس زنده
            </h3>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-slate-300 shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
              <span>نسخه ارتقایافته</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isOwner && (
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-xl bg-white/10">
              <button
                type="button"
                data-testid="support-owner-inbox-tab"
                onClick={() => setActiveMode('owner_inbox')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeMode === 'owner_inbox'
                    ? 'bg-white text-slate-900'
                    : 'text-white/85 hover:bg-white/10'
                }`}
              >
                صندوق کارشناس ({toPersianDigits(ownerVisibleTickets.length)})
                {totalOwnerUnread > 0 && ` · ${toPersianDigits(totalOwnerUnread)} جدید`}
              </button>
              <button
                type="button"
                data-testid="support-owner-ai-tab"
                onClick={() => setActiveMode('user_chat')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeMode === 'user_chat'
                    ? 'bg-white text-slate-900'
                    : 'text-white/85 hover:bg-white/10'
                }`}
              >
                دستیار هوشمند من
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پشتیبانی"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Owner/User Switcher */}
      {isOwner && (
        <div className="sm:hidden grid grid-cols-2 gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            data-testid="support-owner-inbox-tab-mobile"
            onClick={() => setActiveMode('owner_inbox')}
            className={`py-2 rounded-xl text-[11px] font-extrabold cursor-pointer ${
              activeMode === 'owner_inbox'
                ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800'
            }`}
          >
            صندوق کارشناس ({toPersianDigits(ownerVisibleTickets.length)})
          </button>
          <button
            type="button"
            data-testid="support-owner-ai-tab-mobile"
            onClick={() => setActiveMode('user_chat')}
            className={`py-2 rounded-xl text-[11px] font-extrabold cursor-pointer ${
              activeMode === 'user_chat'
                ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800'
            }`}
          >
            دستیار هوشمند من
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-h-0 flex flex-col max-w-5xl w-full mx-auto">
        {activeMode === 'owner_inbox' && isOwner ? (
          <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[300px_1fr] bg-white dark:bg-slate-900 border-x border-slate-200 dark:border-slate-800">
            {/* Specialist Ticket Queue */}
            <div
              data-testid="owner-support-ticket-list"
              className={`${
                mobileOwnerPane === 'thread' ? 'hidden md:block' : 'flex-1 md:flex-none'
              } md:border-l border-slate-200 dark:border-slate-800 overflow-y-auto p-3 space-y-2 bg-slate-50 dark:bg-slate-950/40`}
            >
              <div className="text-xs font-extrabold text-slate-600 dark:text-slate-300 px-1 flex items-center justify-between">
                <span>تیکت‌های کارشناس زنده ({toPersianDigits(ownerVisibleTickets.length)})</span>
              </div>
              {ownerVisibleTickets.map((ticket) => {
                const selected = ticket.id === ownerSelectedTicket?.id;
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    data-testid={`owner-support-ticket-${ticket.id}`}
                    onClick={() => {
                      setSelectedTicketId(ticket.id);
                      setMobileOwnerPane('thread');
                      onMarkTicketRead(ticket.id, 'owner');
                    }}
                    className={`w-full p-3 rounded-2xl text-right border transition-all cursor-pointer ${
                      selected
                        ? 'bg-slate-950/[0.06] dark:bg-white/10 border-slate-900 dark:border-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ticket.userName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${
                          ticket.status === 'waiting_agent'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : ticket.status === 'agent_replied'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {ticket.status === 'waiting_agent'
                          ? 'در انتظار کارشناس'
                          : ticket.status === 'agent_replied'
                          ? 'پاسخ‌داده‌شده'
                          : 'بسته‌شده'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span dir="ltr">{ticket.username}</span>
                      <span>{ticket.updatedAt}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1">
                      {ticket.messages[ticket.messages.length - 1]?.text}
                    </p>
                  </button>
                );
              })}
              {ownerVisibleTickets.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-400">
                  تیکت ارجاع‌شده‌ای به کارشناس وجود ندارد.
                </div>
              )}
            </div>

            {/* Specialist Ticket Thread */}
            <div
              data-testid="owner-support-ticket-thread"
              className={`${
                mobileOwnerPane === 'list' ? 'hidden md:flex' : 'flex'
              } flex-1 flex-col min-h-0`}
            >
              {ownerSelectedTicket ? (
                <>
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        data-testid="owner-support-mobile-back"
                        onClick={() => setMobileOwnerPane('list')}
                        aria-label="بازگشت به فهرست تیکت‌ها"
                        className="md:hidden min-h-[36px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>فهرست</span>
                      </button>

                      {/* Clickable User Info -> Opens Full User Profile Inspector */}
                      <button
                        type="button"
                        data-testid="owner-inspect-user-profile-btn"
                        onClick={() => setInspectedUserTicket(ownerSelectedTicket)}
                        className="flex items-center gap-2.5 min-w-0 text-right p-1.5 -mr-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Avatar
                          initials={ownerSelectedTicket.userName.slice(0, 2)}
                          bgClass="bg-slate-800"
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                            <span>{ownerSelectedTicket.userName}</span>
                            <span dir="ltr" className="text-slate-600 dark:text-slate-300 font-bold">
                              ({ownerSelectedTicket.username})
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            دسته: {ownerSelectedTicket.category} · مشاهده پروفایل کامل کاربر
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {ownerSelectedTicket.status === 'resolved' ? (
                        <button
                          type="button"
                          data-testid="owner-reopen-ticket-btn"
                          onClick={() =>
                            onOwnerUpdateTicketStatus?.(ownerSelectedTicket.id, 'agent_replied')
                          }
                          className="min-h-[36px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>بازگشایی تیکت</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid="owner-close-ticket-btn"
                          onClick={() =>
                            onOwnerUpdateTicketStatus?.(ownerSelectedTicket.id, 'resolved')
                          }
                          className="min-h-[36px] px-3 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>بستن تیکت</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/30">
                    {ownerSelectedTicket.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender === 'agent' ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-6 shadow-xs ${
                            msg.sender === 'agent'
                              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                              : msg.sender === 'ai'
                              ? 'bg-indigo-50 dark:bg-indigo-950/50 text-slate-800 dark:text-slate-100 border border-indigo-200 dark:border-indigo-800'
                              : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 mb-1 text-[10px] opacity-80 font-bold">
                            <span>{msg.senderName}</span>
                            <span>{msg.timestamp}</span>
                          </div>
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                      </div>
                    ))}
                    <div ref={bottomRef} />
                  </div>

                  <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={ownerReplyDraft}
                      onChange={(e) => setOwnerReplyDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendOwnerReply(false);
                      }}
                      placeholder="پاسخ کارشناس پشتیبانی را برای کاربر بنویسید..."
                      className="flex-1 min-w-[200px] min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-white/25"
                    />
                    <button
                      type="button"
                      disabled={!ownerReplyDraft.trim()}
                      onClick={() => handleSendOwnerReply(false)}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>ارسال پاسخ</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                  تیکتی در صف کارشناس انتخاب نشده است.
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Luminous Frosted Gemini-Grade AI Workspace */
          <div className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-slate-50 via-white to-sky-50/40 dark:from-[#0a101d] dark:via-[#0d1526] dark:to-[#090e1a] relative overflow-hidden">
            {/* Soft Radiant Aurora Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 inset-x-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.20),rgba(139,92,246,0.12),transparent_72%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.22),rgba(167,139,250,0.14),transparent_72%)]"
            />
            {/* Sleek Frosted Top Mode Bar */}
            <div className="relative z-10 border-b border-sky-200/60 dark:border-sky-400/15 bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl px-3 sm:px-6 pt-2.5 pb-2 shrink-0">
              <div className="max-w-3xl mx-auto space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="انتخاب بخش دستیار یا کارشناس"
                    className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-950/80 border border-slate-200/80 dark:border-white/10"
                  >
                    {USER_TEMPLATES.map((tpl) => {
                      const active = userTemplate === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          data-testid={`support-template-${tpl.id}`}
                          onClick={() => {
                            setUserTemplate(tpl.id);
                            setShowHistoryMenu(false);
                          }}
                          className={`min-h-[34px] px-2.5 sm:px-3.5 py-1 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                            active
                              ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-[0_6px_18px_rgba(56,189,248,0.3)]'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {tpl.id === 'general' ? (
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Headphones className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">{tpl.shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {userTemplate === 'general' && (
                      <>
                        <button
                          type="button"
                          data-testid="ai-history-menu-btn"
                          aria-expanded={showHistoryMenu}
                          onClick={() => setShowHistoryMenu((v) => !v)}
                          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                            showHistoryMenu
                              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>تاریخچه ({toPersianDigits(store.sessions.length)})</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              showHistoryMenu ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          data-testid="ai-new-chat-btn"
                          onClick={handleStartNewAiSession}
                          className="min-h-[34px] px-2.5 rounded-lg bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-slate-800 dark:hover:bg-slate-200"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">گفتگوی جدید</span>
                        </button>
                      </>
                    )}

                    {userTemplate === 'specialist' && (
                      <>
                        <button
                          type="button"
                          data-testid="specialist-ticket-history-btn"
                          aria-expanded={showTicketHistoryDrawer}
                          onClick={() => setShowTicketHistoryDrawer((v) => !v)}
                          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                            showTicketHistoryDrawer
                              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>تاریخچه تیکت‌ها ({toPersianDigits(specialistTicketHistory.length)})</span>
                        </button>

                        {isSpecialistVerified &&
                          (userTicket.status === 'waiting_agent' ||
                          userTicket.status === 'agent_replied' ? (
                            onCloseTicketByUser && (
                              <button
                                type="button"
                                data-testid="support-user-close-ticket-btn"
                                onClick={() => onCloseTicketByUser(userTicket.id)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCheck className="w-3.5 h-3.5" />
                                <span>بستن تیکت</span>
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              data-testid="support-escalate-btn"
                              onClick={() => handleSwitchToSpecialist(true)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>ثبت تیکت فوری</span>
                            </button>
                          ))}
                      </>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {userTemplate === 'specialist'
                    ? !isSpecialistVerified
                      ? 'برای ارسال تیکت ابتدا آیدی یا شماره موبایل و نام خانوادگی خود را تایید کنید'
                      : userTicket.status === 'resolved'
                        ? 'این تیکت بسته شده است · با ارسال پیام مجدد بازگشایی می‌شود'
                        : userTicket.status === 'waiting_agent'
                          ? 'متصل به صف کارشناس پشتیبانی · منتظر پاسخ کارشناس'
                          : userTicket.status === 'agent_replied'
                            ? 'کارشناس پشتیبانی پاسخ داد'
                            : 'گفتگوی مستقیم با کارشناس زنده پشتیبانی'
                    : activeTemplateObj.subtitle}
                </p>

                {/* Collapsible Conversation History Menu */}
                {userTemplate === 'general' && showHistoryMenu && (
                  <div
                    data-testid="ai-history-drawer"
                    className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2 max-h-60 overflow-y-auto"
                  >
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                        تاریخچه گفتگوهای هوشمند
                      </span>
                      <button
                        type="button"
                        onClick={handleStartNewAiSession}
                        className="text-[11px] font-bold text-slate-900 dark:text-white hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>گفتگوی تازه</span>
                      </button>
                    </div>
                    <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                      {store.sessions.map((sess) => {
                        const isCur = sess.id === activeAiSession?.id;
                        const lastMsg = sess.messages[sess.messages.length - 1];
                        return (
                          <div
                            key={sess.id}
                            className={`flex items-center justify-between gap-2 py-2 px-2 rounded-xl transition-colors ${
                              isCur ? 'bg-white dark:bg-slate-800/80' : 'hover:bg-white/60 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectAiSession(sess.id)}
                              className="flex-1 min-w-0 text-right cursor-pointer"
                            >
                              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                {sess.title}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {sess.updatedAt} · {toPersianDigits(sess.messages.length)} پیام ·{' '}
                                {lastMsg?.text.slice(0, 42)}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAiSession(sess.id)}
                              aria-label={`حذف گفتگوی ${sess.title}`}
                              className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Upgraded Specialist Ticket History Drawer */}
                {userTemplate === 'specialist' && showTicketHistoryDrawer && (
                  <div
                    data-testid="specialist-ticket-history-drawer"
                    className="rounded-2xl bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950 border border-sky-200/80 dark:border-sky-400/20 p-3.5 space-y-2.5 max-h-60 overflow-y-auto shadow-lg"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800 pb-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-sky-500" />
                        <span>تاریخچه تیکت‌های ارسالی</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowTicketHistoryDrawer(false)}
                        className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                      >
                        بستن
                      </button>
                    </div>
                    {specialistTicketHistory.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                        هنوز تیکتی در تاریخچه ثبت نشده است.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {specialistTicketHistory.map((hist) => (
                          <div
                            key={hist.id}
                            className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-1 shadow-2xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                {hist.category || 'تیکت پشتیبانی'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                                  hist.status === 'resolved'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : hist.status === 'agent_replied'
                                      ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {hist.status === 'resolved'
                                  ? 'بسته‌شده'
                                  : hist.status === 'agent_replied'
                                    ? 'پاسخ‌داده‌شده'
                                    : 'در انتظار کارشناس'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                              {hist.messages[hist.messages.length - 1]?.text}
                            </p>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                              <span>{hist.updatedAt}</span>
                              <span>{toPersianDigits(hist.messages.length)} پیام</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Spacious Centered Message Stream or Specialist Verification Form */}
            <div
              data-testid={`support-thread-area-${userTemplate}`}
              className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-5"
            >
              <div className="max-w-3xl mx-auto space-y-6">
                {userTemplate === 'specialist' && !isSpecialistVerified ? (
                  <form
                    onSubmit={handleVerifySpecialist}
                    data-testid="specialist-verification-form"
                    className="rounded-3xl bg-white/95 dark:bg-slate-900/90 border border-sky-200/80 dark:border-sky-400/20 p-5 sm:p-6 shadow-[0_16px_44px_rgba(14,165,233,0.12)] space-y-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                          تایید هویت قبل از ارسال تیکت به کارشناس
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          آیدی یا شماره موبایل و نام خانوادگی خود را وارد و تایید کنید تا صف کارشناس زنده باز شود.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                          آیدی (@username) یا شماره موبایل
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          data-testid="specialist-verify-identifier-input"
                          value={specIdentifier}
                          onChange={(e) => {
                            setSpecIdentifier(e.target.value);
                            setSpecVerifyError('');
                          }}
                          placeholder="09123456789 یا @ali"
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white text-left focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                          نام خانوادگی
                        </label>
                        <input
                          type="text"
                          data-testid="specialist-verify-lastname-input"
                          value={specLastName}
                          onChange={(e) => {
                            setSpecLastName(e.target.value);
                            setSpecVerifyError('');
                          }}
                          placeholder="نام خانوادگی خود را بنویسید..."
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>

                    {specVerifyError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300"
                      >
                        {specVerifyError}
                      </div>
                    )}

                    <button
                      type="submit"
                      data-testid="specialist-verify-submit-btn"
                      className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-105 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>تایید و ورود به ارسال تیکت</span>
                    </button>
                  </form>
                ) : null}

                {!(userTemplate === 'specialist' && !isSpecialistVerified) &&
                  activeDisplayedMessages.map((msg) => {
                  const isUser = msg.sender === 'user';
                  const isAgent = msg.sender === 'agent';
                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex justify-start">
                        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-4 py-3 text-xs sm:text-sm leading-7">
                          <div className="space-y-0.5 break-words">
                            {renderRichMessageText(msg.text)}
                          </div>
                          <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 text-left tabular-nums">
                            {msg.timestamp}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="flex items-start gap-3 rounded-2xl p-3.5 sm:p-4 bg-white/85 dark:bg-slate-900/75 border border-sky-200/70 dark:border-sky-400/20 shadow-[0_8px_28px_rgba(15,23,42,0.06),0_0_24px_rgba(56,189,248,0.08)] backdrop-blur-md"
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isAgent
                            ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm'
                            : 'bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-500 text-white shadow-[0_4px_14px_rgba(56,189,248,0.35)]'
                        }`}
                      >
                        {isAgent ? (
                          <Headphones className="w-4 h-4" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-extrabold text-slate-900 dark:text-slate-100 truncate">
                            {msg.senderName}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {msg.sender === 'ai' && (
                              <button
                                type="button"
                                data-testid="ai-copy-msg-btn"
                                onClick={() => void handleCopyAiMessage(msg.id, msg.text)}
                                aria-label="کپی پاسخ"
                                className="px-2 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                {copiedMsgId === msg.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>کپی شد</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>کپی</span>
                                  </>
                                )}
                              </button>
                            )}
                            <span className="tabular-nums">{msg.timestamp}</span>
                          </div>
                        </div>

                        <div className="text-xs sm:text-sm leading-7 text-slate-900 dark:text-slate-100 break-words space-y-1">
                          {renderRichMessageText(msg.text)}
                        </div>

                        {msg.escalated && userTemplate !== 'specialist' && (
                          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                              نیاز به بررسی کارشناس دارید؟
                            </span>
                            <button
                              type="button"
                              onClick={() => handleSwitchToSpecialist(true)}
                              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              اتصال به کارشناس زنده
                            </button>
                          </div>
                        )}

                        {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                          <div className="pt-1 flex flex-wrap gap-1.5">
                            {msg.suggestedActions.map((act, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => {
                                  if (act.includes('کارشناس')) {
                                    handleSwitchToSpecialist(true);
                                  } else {
                                    void handleSendUser(act);
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                              >
                                {act}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {isAiLoading && (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      در حال تحلیل و نگارش پاسخ هوشمند...
                    </span>
                  </div>
                )}

                {aiError && (
                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {aiError}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSwitchToSpecialist(true)}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      کارشناس زنده
                    </button>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            </div>

            {/* Bottom Prompt Starters + Luminous Glass Composer Dock */}
            {!(userTemplate === 'specialist' && !isSpecialistVerified) && (
              <div className="relative z-10 border-t border-sky-200/60 dark:border-sky-400/15 bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl px-3 sm:px-6 pt-2.5 pb-3 shrink-0">
                <div className="max-w-3xl mx-auto space-y-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {activeTemplateObj.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => void handleSendUser(suggestion)}
                        className="px-3 py-1.5 rounded-xl bg-sky-50/90 dark:bg-slate-800/90 border border-sky-200/70 dark:border-sky-400/20 hover:bg-sky-100 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-800 dark:text-sky-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-white/95 dark:bg-slate-950/90 border border-sky-300/60 dark:border-sky-400/25 shadow-[0_8px_28px_rgba(56,189,248,0.12)] p-1.5 flex items-center gap-2">
                    <input
                      type="text"
                      data-testid="support-ai-input"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSendUser();
                      }}
                      placeholder={
                        userTemplate === 'general'
                          ? 'هر پرسش آسان، متوسط یا پیچیده‌ای دارید بنویسید...'
                          : 'پیام تیکت خود را برای کارشناس زنده بنویسید...'
                      }
                      className="flex-1 min-h-[42px] px-3 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white outline-none placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      data-testid="support-ai-send-btn"
                      disabled={isAiLoading || !draft.trim()}
                      onClick={() => void handleSendUser()}
                      className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:brightness-105 disabled:opacity-45 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-[0_6px_18px_rgba(56,189,248,0.3)] transition-all cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span>ارسال</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Full Readable User Profile Modal for Live Specialist */}
      {inspectedProfileData && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="specialist-user-profile-modal"
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="w-full max-w-md max-h-[88dvh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <User className="w-4 h-4 text-slate-900 dark:text-white" />
                <span>پروفایل کامل کاربر</span>
              </h4>
              <button
                type="button"
                onClick={() => setInspectedUserTicket(null)}
                aria-label="بستن پروفایل کاربر"
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  initials={
                    inspectedProfileData.dirUser?.avatarInitials ??
                    inspectedProfileData.ticket.userName.slice(0, 2)
                  }
                  bgClass={inspectedProfileData.dirUser?.avatarBg ?? 'bg-slate-800'}
                  imageUrl={inspectedProfileData.dirUser?.avatarUrl}
                  size="lg"
                  isOnline={inspectedProfileData.dirUser?.isOnline ?? true}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h5 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                    {inspectedProfileData.dirUser?.name ??
                      inspectedProfileData.ticket.userName}
                  </h5>
                  <p dir="ltr" className="text-xs font-bold text-slate-700 dark:text-slate-300 text-right truncate">
                    {inspectedProfileData.ticket.username}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {inspectedProfileData.dirUser
                      ? inspectedProfileData.dirUser.isOnline
                        ? 'آنلاین در روبی‌چت'
                        : inspectedProfileData.dirUser.lastSeenLabel ?? 'آفلاین'
                      : 'کاربر فعال روبی‌چت'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/70 dark:divide-slate-700/70 text-xs">
                <div className="px-4 py-3 space-y-0.5">
                  <p className="text-[11px] font-bold text-slate-400">بیوگرافی</p>
                  <p className="text-slate-800 dark:text-slate-100 leading-relaxed">
                    {inspectedProfileData.dirUser?.bio || 'کاربر فعال سوپراپلیکیشن روبی‌چت'}
                  </p>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    <span>شماره تماس</span>
                  </span>
                  <span dir="ltr" className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {inspectedProfileData.dirUser?.phone || inspectedProfileData.ticket.phone}
                  </span>
                </div>
                {inspectedProfileData.birthInfo && (
                  <div className="px-4 py-3 flex items-center justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>تاریخ تولد و سن</span>
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {inspectedProfileData.birthInfo.label}
                    </span>
                  </div>
                )}
                {inspectedProfileData.dirUser && (
                  <div className="px-4 py-3 flex items-center justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>دنبال‌کنندگان روبینو</span>
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {toPersianDigits(
                        inspectedProfileData.dirUser.followersCount.toLocaleString('en-US')
                      )}{' '}
                      نفر
                    </span>
                  </div>
                )}
              </div>

              {inspectedProfileData.posts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    آخرین پست‌های روبینو ({toPersianDigits(inspectedProfileData.posts.length)})
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {inspectedProfileData.posts.slice(0, 6).map((post) => (
                      <div
                        key={post.id}
                        className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <img
                          src={post.imageUrl}
                          alt={post.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {inspectedProfileData.dirUser && onOpenDirectWithUser && (
              <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const u = inspectedProfileData.dirUser!;
                    setInspectedUserTicket(null);
                    onClose();
                    onOpenDirectWithUser(u);
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>ارسال پیام مستقیم به کاربر</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
