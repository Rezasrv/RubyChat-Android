import React, { useState } from 'react';
import { BarChart3, Check, CheckCircle2, Lock, Plus, Trash2, Users, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { PollData } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import { calculatePollOptionStats, createPollData } from '../utils/pollLogic';

interface PollCreatorModalProps {
  open: boolean;
  chatTitle: string;
  creatorName: string;
  onClose: () => void;
  onCreatePoll: (poll: PollData) => void;
}

export const PollCreatorModal: React.FC<PollCreatorModalProps> = ({
  open,
  chatTitle,
  creatorName,
  onClose,
  onCreatePoll,
}) => {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleAddOption = () => {
    if (options.length >= 6) return;
    setOptions((prev) => [...prev, '']);
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createPollData({
      question,
      options,
      allowMultiple,
      isAnonymous,
      createdBy: creatorName,
    });
    if (!res.ok || !res.poll) {
      setError(res.error ?? 'اطلاعات نظرسنجی کامل نیست.');
      return;
    }
    onCreatePoll(res.poll);
    setQuestion('');
    setOptions(['', '']);
    setAllowMultiple(false);
    setIsAnonymous(true);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="poll-creator-title"
      data-testid="poll-creator-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="poll-creator-title" className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                ایجاد نظرسنجی جدید
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                ارسال در «{chatTitle}»
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن ساخت نظرسنجی"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label htmlFor="poll-question-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              پرسش نظرسنجی
            </label>
            <input
              id="poll-question-input"
              data-testid="poll-question-input"
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثلاً: بهترین زمان برگزاری جلسه کی باشد؟"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                گزینه‌های پاسخ ({toPersianDigits(options.length)} از ۶)
              </span>
              {options.length < 6 && (
                <button
                  type="button"
                  data-testid="poll-add-option-btn"
                  onClick={handleAddOption}
                  className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن گزینه</span>
                </button>
              )}
            </div>

            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  data-testid={`poll-option-input-${idx}`}
                  value={opt}
                  onChange={(e) => {
                    const val = e.target.value;
                    setOptions((prev) => prev.map((item, i) => (i === idx ? val : item)));
                    if (error) setError('');
                  }}
                  placeholder={`گزینه ${toPersianDigits(idx + 1)}...`}
                  className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(idx)}
                    aria-label={`حذف گزینه ${toPersianDigits(idx + 1)}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                امکان انتخاب چند گزینه (چندانتخابی)
              </span>
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(e) => setAllowMultiple(e.target.checked)}
                className="w-4 h-4 accent-teal-600"
              />
            </label>
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                نظرسنجی ناشناس (مخفی ماندن نام رأی‌دهندگان)
              </span>
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-4 h-4 accent-teal-600"
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            data-testid="poll-submit-btn"
            className="w-full min-h-[46px] rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-sm font-extrabold cursor-pointer transition-colors"
          >
            ارسال نظرسنجی
          </button>
        </form>
      </div>
    </div>
  );
};

interface PollMessageCardProps {
  poll: PollData;
  isMe: boolean;
  currentVoterId: string;
  canManage?: boolean;
  onVote: (optionId: string) => void;
  onToggleClose?: () => void;
}

export const PollMessageCard: React.FC<PollMessageCardProps> = ({
  poll,
  isMe,
  currentVoterId,
  canManage = false,
  onVote,
  onToggleClose,
}) => {
  const stats = calculatePollOptionStats(poll, currentVoterId);

  return (
    <div data-testid={`poll-card-${poll.id}`} className="min-w-[240px] sm:min-w-[280px] space-y-2.5 py-0.5">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold opacity-80 flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>
              {poll.allowMultiple ? 'نظرسنجی چندانتخابی' : 'نظرسنجی'}
              {poll.isAnonymous ? ' · ناشناس' : ''}
              {poll.isClosed ? ' · پایان‌یافته' : ''}
            </span>
          </p>
          <p className="text-sm font-extrabold leading-snug">{poll.question}</p>
        </div>
        {poll.isClosed && <Lock className="w-4 h-4 opacity-75 shrink-0 mt-0.5" />}
      </div>

      <div className="space-y-1.5">
        {stats.options.map((opt) => {
          const showBar = stats.totalVotes > 0 || poll.isClosed;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={poll.isClosed}
              data-testid={`poll-option-btn-${opt.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onVote(opt.id);
              }}
              className={`relative w-full text-right rounded-xl px-3 py-2.5 overflow-hidden border transition-colors cursor-pointer disabled:cursor-default ${
                isMe
                  ? opt.selectedByMe
                    ? 'border-white/70 bg-white/15 text-white'
                    : 'border-white/25 bg-black/15 text-white hover:bg-white/10'
                  : opt.selectedByMe
                    ? 'border-slate-950 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 hover:border-slate-400'
              }`}
            >
              {showBar && (
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ width: `${opt.percentage}%` }}
                  transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                  className={`absolute inset-y-0 right-0 pointer-events-none ${
                    isMe
                      ? opt.selectedByMe
                        ? 'bg-white/25'
                        : 'bg-white/10'
                      : opt.selectedByMe
                        ? 'bg-slate-950/12 dark:bg-white/20'
                        : 'bg-slate-200/70 dark:bg-slate-700/50'
                  }`}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-2 text-xs font-bold">
                <span className="flex items-center gap-1.5 min-w-0">
                  {opt.selectedByMe ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <span
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
                        isMe ? 'border-white/60' : 'border-slate-400 dark:border-slate-500'
                      }`}
                    />
                  )}
                  <span className="truncate">{opt.text}</span>
                </span>
                <span className="tabular-nums shrink-0 text-[11px] font-extrabold">
                  {toPersianDigits(opt.percentage)}٪
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] opacity-85 pt-0.5">
        <span className="flex items-center gap-1 tabular-nums">
          <Users className="w-3.5 h-3.5" />
          <span>{toPersianDigits(stats.uniqueVoters)} شرکت‌کننده · {toPersianDigits(stats.totalVotes)} رأی</span>
        </span>
        {canManage && onToggleClose && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleClose();
            }}
            className={`px-2 py-0.5 rounded-lg font-bold cursor-pointer flex items-center gap-1 transition-colors ${
              isMe
                ? 'bg-white/15 hover:bg-white/25 text-white'
                : 'bg-slate-200/80 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-100'
            }`}
          >
            <Check className="w-3 h-3" />
            <span>{poll.isClosed ? 'بازگشایی مجدد' : 'بستن نظرسنجی'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
