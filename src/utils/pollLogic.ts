import type { Chat, PollData } from '../types/rubika';

export interface CreatePollInput {
  question: string;
  options: string[];
  allowMultiple?: boolean;
  isAnonymous?: boolean;
  createdBy: string;
}

export interface CreatePollResult {
  ok: boolean;
  error?: string;
  poll?: PollData;
}

export function createPollData(input: CreatePollInput): CreatePollResult {
  const question = input.question.trim();
  if (question.length < 3) {
    return {
      ok: false,
      error: 'لطفاً پرسش نظرسنجی را حداقل با ۳ کاراکتر وارد کنید.',
    };
  }

  const cleanOptions = input.options
    .map((o) => o.trim())
    .filter((o) => o.length > 0)
    .slice(0, 6);

  if (cleanOptions.length < 2) {
    return {
      ok: false,
      error: 'نظرسنجی باید حداقل ۲ گزینه معتبر داشته باشد.',
    };
  }

  const uniqueSet = new Set(cleanOptions.map((o) => o.toLowerCase()));
  if (uniqueSet.size !== cleanOptions.length) {
    return {
      ok: false,
      error: 'گزینه‌های نظرسنجی نباید تکراری باشند.',
    };
  }

  const now = Date.now();
  return {
    ok: true,
    poll: {
      id: `poll-${now}-${Math.floor(Math.random() * 1000)}`,
      question,
      options: cleanOptions.map((text, idx) => ({
        id: `opt-${now}-${idx + 1}`,
        text,
        voterIds: [],
      })),
      allowMultiple: Boolean(input.allowMultiple),
      isAnonymous: input.isAnonymous ?? true,
      isClosed: false,
      createdBy: input.createdBy,
    },
  };
}

export function voteOnPoll(
  chats: Chat[],
  chatId: string,
  messageId: string,
  optionId: string,
  voterId: string
): Chat[] {
  const cleanVoter = voterId.trim();
  if (!cleanVoter) return chats;

  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    let updatedAny = false;
    const nextMessages = chat.messages.map((msg) => {
      if (msg.id !== messageId || msg.kind !== 'poll' || !msg.poll || msg.poll.isClosed) {
        return msg;
      }

      const poll = msg.poll;
      const targetExists = poll.options.some((opt) => opt.id === optionId);
      if (!targetExists) return msg;

      updatedAny = true;
      const nextOptions = poll.options.map((opt) => {
        const hasVotedThis = opt.voterIds.includes(cleanVoter);
        if (poll.allowMultiple) {
          if (opt.id !== optionId) return opt;
          return {
            ...opt,
            voterIds: hasVotedThis
              ? opt.voterIds.filter((v) => v !== cleanVoter)
              : [...opt.voterIds, cleanVoter],
          };
        }

        // Single-choice poll: clicking selected option removes vote; clicking another switches vote
        if (opt.id === optionId) {
          return {
            ...opt,
            voterIds: hasVotedThis
              ? opt.voterIds.filter((v) => v !== cleanVoter)
              : [...opt.voterIds, cleanVoter],
          };
        }
        return {
          ...opt,
          voterIds: opt.voterIds.filter((v) => v !== cleanVoter),
        };
      });

      return {
        ...msg,
        poll: {
          ...poll,
          options: nextOptions,
        },
      };
    });

    return updatedAny ? { ...chat, messages: nextMessages } : chat;
  });
}

export function closePollInChat(chats: Chat[], chatId: string, messageId: string): Chat[] {
  return chats.map((chat) => {
    if (chat.id !== chatId) return chat;
    return {
      ...chat,
      messages: chat.messages.map((msg) =>
        msg.id === messageId && msg.kind === 'poll' && msg.poll
          ? { ...msg, poll: { ...msg.poll, isClosed: !msg.poll.isClosed } }
          : msg
      ),
    };
  });
}

export interface PollOptionStat {
  id: string;
  text: string;
  votes: number;
  percentage: number;
  selectedByMe: boolean;
}

export interface PollStatsSummary {
  totalVotes: number;
  uniqueVoters: number;
  hasVotedByMe: boolean;
  options: PollOptionStat[];
}

export function calculatePollOptionStats(poll: PollData, currentVoterId: string): PollStatsSummary {
  const uniqueSet = new Set<string>();
  let totalVotes = 0;

  for (const opt of poll.options) {
    totalVotes += opt.voterIds.length;
    for (const v of opt.voterIds) {
      uniqueSet.add(v);
    }
  }

  const options: PollOptionStat[] = poll.options.map((opt) => {
    const votes = opt.voterIds.length;
    const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
    return {
      id: opt.id,
      text: opt.text,
      votes,
      percentage,
      selectedByMe: opt.voterIds.includes(currentVoterId),
    };
  });

  return {
    totalVotes,
    uniqueVoters: uniqueSet.size,
    hasVotedByMe: uniqueSet.has(currentVoterId),
    options,
  };
}
