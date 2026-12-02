import React, { useState } from 'react';
import {
  AtSign,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Video,
  WifiOff,
} from 'lucide-react';
import type { CallRecord, Chat } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import { Avatar } from './Avatar';

interface CallsViewProps {
  calls: CallRecord[];
  directChats: Chat[];
  onStartCall: (chat: Chat, callType: 'voice' | 'video') => void;
  onOpenRubinoSearch: () => void;
}

export const CallsView: React.FC<CallsViewProps> = ({
  calls,
  directChats,
  onStartCall,
  onOpenRubinoSearch,
}) => {
  const [filter, setFilter] = useState<'all' | 'missed'>('all');
  const [offlineError, setOfflineError] = useState<string | null>(null);

  const safeStartCall = (chat: Chat, callType: 'voice' | 'video') => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setOfflineError('اتصال اینترنت برقرار نیست. برای برقراری تماس آنلاین ابتدا به اینترنت متصل شوید.');
      return;
    }
    setOfflineError(null);
    onStartCall(chat, callType);
  };

  const visibleCalls =
    filter === 'missed' ? calls.filter((c) => c.direction === 'missed') : calls;
  const missedCount = calls.filter((c) => c.direction === 'missed').length;

  return (
    <div
      data-testid="calls-view-root"
      className="flex-1 h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 pb-24 lg:pb-8"
      dir="rtl"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {offlineError && (
          <div
            role="alert"
            data-testid="calls-offline-warning"
            className="rounded-2xl bg-rose-500/15 border border-rose-500/35 px-4 py-3 text-xs font-extrabold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{offlineError}</span>
            </span>
            <button
              type="button"
              onClick={() => setOfflineError(null)}
              className="text-[11px] underline cursor-pointer"
            >
              بستن
            </button>
          </div>
        )}
        {/* Release-Ready Header */}
        <header className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
                تماس‌های صوتی و تصویری
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                کیفیت HD پایدار · {toPersianDigits(calls.length)} تماس ثبت‌شده
                {missedCount > 0 ? ` · ${toPersianDigits(missedCount)} بی‌پاسخ` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenRubinoSearch}
              className="min-h-[42px] px-3.5 rounded-xl bg-slate-950 dark:bg-white text-xs font-extrabold text-white dark:text-slate-950 flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <AtSign className="w-4 h-4" />
              <span>یافتن کاربر با آیدی</span>
            </button>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`min-h-[36px] px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === 'all'
                    ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                همه تماس‌ها
              </button>
              <button
                type="button"
                onClick={() => setFilter('missed')}
                className={`min-h-[36px] px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === 'missed'
                    ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                از دست رفته
              </button>
            </div>
          </div>
        </header>

        {/* Quick Call Launchers */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-200">
              شروع تماس سریع با مخاطبین
            </h3>
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
              {toPersianDigits(directChats.length)} مخاطب
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {directChats.map((chat) => (
              <div
                key={chat.id}
                className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-teal-400/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    initials={chat.avatarInitials}
                    bgClass={chat.avatarBg}
                    size="sm"
                    isOnline={chat.isOnline}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {chat.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {chat.isOnline ? 'آنلاین · آماده تماس' : chat.lastSeenText ?? 'در دسترس'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => safeStartCall(chat, 'voice')}
                    aria-label={`تماس صوتی با ${chat.title}`}
                    className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => safeStartCall(chat, 'video')}
                    aria-label={`تماس تصویری با ${chat.title}`}
                    className="min-h-[42px] min-w-[42px] rounded-xl bg-sky-600 text-white hover:bg-sky-700 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Video className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Call History */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-200">
              تاریخچه تماس‌ها
            </h3>
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
              {toPersianDigits(visibleCalls.length)} مورد
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleCalls.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                تماسی در این دسته‌بندی ثبت نشده است.
              </div>
            ) : (
              visibleCalls.map((call) => {
                const targetChat = directChats.find((c) => c.id === call.chatId);
                return (
                  <div
                    key={call.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        initials={call.avatarInitials}
                        bgClass={call.avatarBg}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-extrabold truncate ${
                            call.direction === 'missed'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {call.contactName}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {call.direction === 'incoming' ? (
                            <PhoneIncoming className="w-3.5 h-3.5 text-emerald-500" />
                          ) : call.direction === 'outgoing' ? (
                            <PhoneOutgoing className="w-3.5 h-3.5 text-sky-500" />
                          ) : (
                            <PhoneMissed className="w-3.5 h-3.5 text-rose-500" />
                          )}
                          <span>{call.timeText}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{call.durationText}</span>
                        </div>
                      </div>
                    </div>

                    {targetChat && (
                      <button
                        type="button"
                        onClick={() => safeStartCall(targetChat, call.callType)}
                        aria-label={`تماس مجدد با ${call.contactName}`}
                        className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        {call.callType === 'video' ? (
                          <Video className="w-5 h-5" />
                        ) : (
                          <Phone className="w-5 h-5" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
