import React, { useMemo, useState } from 'react';
import {
  AtSign,
  Lock,
  MessageCircle,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { DirectoryUser } from '../types/rubika';
import {
  canDisplayBirthDate,
  formatBirthDateDisplay,
  hasSavedContactPhone,
} from '../utils/birthDateLogic';
import { toPersianDigits } from '../utils/chatLogic';
import { searchRubinoUsersById, type RubinoSearchFilter } from '../utils/searchLogic';
import { Avatar } from './Avatar';

interface RubinoUserCardsGridProps {
  users: DirectoryUser[];
  onToggleFollow: (userId: string) => void;
  onMessageUser: (user: DirectoryUser) => { ok: boolean; error?: string };
  onOpenUserProfile?: (username: string) => void;
  onError?: (message: string) => void;
  compact?: boolean;
}

export const RubinoUserCardsGrid: React.FC<RubinoUserCardsGridProps> = ({
  users,
  onToggleFollow,
  onMessageUser,
  onOpenUserProfile,
  onError,
  compact = false,
}) => {
  const [localError, setLocalError] = useState<string | null>(null);

  if (users.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center space-y-1">
        <Users className="w-6 h-6 text-slate-400 mx-auto" />
        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
          کاربری با این آیدی روبینو پیدا نشد
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          عبارت جستجو را با آیدی انگلیسی مثل @sara_design یا نام کاربر امتحان کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {localError && !onError && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {localError}
        </div>
      )}

      <div
        className={`grid gap-3 ${
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {users.map((user) => (
          <article
            key={user.id}
            data-testid={`rubino-user-card-${user.id}`}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-3 shadow-xs hover:border-teal-400/70 transition-colors"
          >
            <button
              type="button"
              onClick={() => !user.isDeletedByUser && onOpenUserProfile?.(user.username)}
              data-testid={`rubino-user-open-profile-${user.id}`}
              className={`flex items-start gap-3 min-w-0 text-right w-full ${
                onOpenUserProfile && !user.isDeletedByUser
                  ? 'hover:opacity-85 transition-opacity cursor-pointer'
                  : 'cursor-default'
              }`}
            >
              <Avatar
                initials={user.isDeletedByUser ? '×' : user.avatarInitials}
                bgClass={user.isDeletedByUser ? 'bg-slate-400' : user.avatarBg}
                imageUrl={user.isDeletedByUser ? undefined : user.avatarUrl}
                size="md"
                isOnline={user.isDeletedByUser ? false : user.isOnline}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {user.isDeletedByUser ? 'این کاربر حذف شده' : user.name}
                  </h4>
                  {user.isPrivateRubino && !user.isDeletedByUser && (
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-label="صفحه خصوصی" />
                  )}
                </div>
                <p dir="ltr" className="text-xs font-semibold text-teal-600 dark:text-teal-400 truncate text-right">
                  {user.username}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {user.isDeletedByUser ? 'این حساب کاربری توسط مالک آن حذف شده است.' : user.bio}
                </p>
              </div>
            </button>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="tabular-nums font-medium">
                {toPersianDigits(user.followersCount.toLocaleString('en-US'))} دنبال‌کننده
              </span>
              {!user.isDeletedByUser &&
                canDisplayBirthDate(
                  user.birthDateLabel,
                  user.showBirthDate,
                  user.birthDateVisibility,
                  { isContact: hasSavedContactPhone(user.phone) }
                ) &&
                (() => {
                  const info = formatBirthDateDisplay(user.birthDateLabel);
                  if (!info) return null;
                  return (
                    <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                      {info.age !== null ? `${toPersianDigits(info.age)} ساله` : info.label}
                    </span>
                  );
                })()}
              <span dir="ltr" className="tabular-nums">
                {user.isDeletedByUser ? '—' : user.phone}
              </span>
            </div>

            {user.isDeletedByUser ? (
              <div className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold flex items-center justify-center">
                این کاربر حذف شده
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFollow(user.id)}
                  aria-label={
                    user.isFollowing ? `لغو فالو ${user.username}` : `فالو ${user.username}`
                  }
                  className={`min-h-[40px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    user.isFollowing
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-950 dark:text-white hover:bg-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {user.isFollowing ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>دنبال‌شده</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>فالو کردن</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const res = onMessageUser(user);
                    if (!res.ok) {
                      const errMsg = res.error ?? 'امکان ارسال پیام به این کاربر وجود ندارد.';
                      if (onError) onError(errMsg);
                      else setLocalError(errMsg);
                    } else {
                      setLocalError(null);
                    }
                  }}
                  aria-label={`پیام به ${user.username}`}
                  className="min-h-[40px] px-2.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>ارسال پیام</span>
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};

interface RubinoGlobalSearchModalProps {
  open: boolean;
  directoryUsers: DirectoryUser[];
  onClose: () => void;
  onToggleFollow: (userId: string) => void;
  onMessageUser: (user: DirectoryUser) => { ok: boolean; error?: string };
  onOpenUserProfile?: (username: string) => void;
}

const FILTERS: { id: RubinoSearchFilter; label: string }[] = [
  { id: 'all', label: 'همه کاربران' },
  { id: 'online', label: 'افراد آنلاین' },
  { id: 'open_dm', label: 'پیام باز' },
  { id: 'following', label: 'دنبال‌شده‌ها' },
];

export const RubinoGlobalSearchModal: React.FC<RubinoGlobalSearchModalProps> = ({
  open,
  directoryUsers,
  onClose,
  onToggleFollow,
  onMessageUser,
  onOpenUserProfile,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RubinoSearchFilter>('all');
  const [dmError, setDmError] = useState<string | null>(null);

  const results = useMemo(
    () => searchRubinoUsersById(directoryUsers, query, filter),
    [directoryUsers, query, filter]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-rubino-search-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <AtSign className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="global-rubino-search-title" className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                جستجوی پیشرفته بر اساس آیدی روبینو
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                یافتن کاربران در تمام بخش‌ها با کارت کاربری، فالو و پیام مستقیم
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جستجوی آیدی روبینو"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
            <input
              type="search"
              dir="auto"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (dmError) setDmError(null);
              }}
              placeholder="آیدی روبینو را وارد کنید (مثلاً @sara_design یا elham)..."
              aria-label="ورودی جستجوی پیشرفته آیدی روبینو"
              className="w-full min-h-[44px] pr-10 pl-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm text-right text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="پاک کردن عبارت جستجو"
                className="absolute left-2 min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="tablist" aria-label="فیلتر نتایج آیدی" className="flex flex-wrap items-center gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                    filter === f.id
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(results.length)} کاربر یافت شد
            </span>
          </div>

          {dmError && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              {dmError}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <RubinoUserCardsGrid
            users={results}
            onToggleFollow={onToggleFollow}
            onMessageUser={(u) => {
              const res = onMessageUser(u);
              if (res.ok) onClose();
              return res;
            }}
            onOpenUserProfile={
              onOpenUserProfile
                ? (handle) => {
                    onClose();
                    onOpenUserProfile(handle);
                  }
                : undefined
            }
            onError={setDmError}
            compact
          />
        </div>
      </div>
    </div>
  );
};
