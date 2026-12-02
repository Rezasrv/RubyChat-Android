import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BadgeCheck,
  Ban,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Eraser,
  Lock,
  Pencil,
  Pin,
  PinOff,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { Chat, ChatFolder, DirectoryUser } from '../types/rubika';
import {
  getLastMessagePreview,
  getLastMessageTime,
  getUnreadFolderCounts,
  toPersianDigits,
} from '../utils/chatLogic';
import { searchRubinoUsersById } from '../utils/searchLogic';
import { Avatar } from './Avatar';
import { DayNightSwitch } from './DayNightSwitch';
import { RubinoUserCardsGrid } from './RubinoUserCards';

interface ChatListPaneProps {
  chats: Chat[];
  allChats: Chat[];
  directoryUsers: DirectoryUser[];
  activeChatId: string | null;
  folder: ChatFolder;
  enabledFolders?: ChatFolder[];
  searchQuery: string;
  drafts?: Record<string, string>;
  blockedUsernames?: string[];
  archiveLockEnabled?: boolean;
  isDark?: boolean;
  onToggleDark?: () => void;
  onFolderChange: (folder: ChatFolder) => void;
  onSearchChange: (q: string) => void;
  onSelectChat: (chatId: string) => void;
  onOpenNewChat: () => void;
  onToggleFollowUser: (userId: string) => void;
  onMessageDirectoryUser: (user: DirectoryUser) => { ok: boolean; error?: string };
  onToggleArchiveChat: (chatId: string) => void;
  onDeleteChat?: (chatId: string) => void;
  onClearChatHistory?: (chatId: string) => void;
  onToggleBlockChatPeer?: (chat: Chat) => void;
  onTogglePinChat?: (chatId: string) => void;
  onToggleMuteChat?: (chatId: string) => void;
}

const FOLDERS: { id: ChatFolder; label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'personal', label: 'شخصی' },
  { id: 'groups', label: 'گروه‌ها' },
  { id: 'channels', label: 'کانال‌ها' },
  { id: 'unread', label: 'نخوانده' },
];

export const ChatListPane: React.FC<ChatListPaneProps> = ({
  chats,
  allChats,
  directoryUsers,
  activeChatId,
  folder,
  enabledFolders,
  searchQuery,
  drafts,
  blockedUsernames = [],
  archiveLockEnabled = false,
  isDark = false,
  onToggleDark,
  onFolderChange,
  onSearchChange,
  onSelectChat,
  onOpenNewChat,
  onToggleFollowUser,
  onMessageDirectoryUser,
  onToggleArchiveChat,
  onDeleteChat,
  onClearChatHistory,
  onToggleBlockChatPeer,
  onTogglePinChat,
  onToggleMuteChat,
}) => {
  const folderCounts = getUnreadFolderCounts(allChats);
  const visibleFolders = enabledFolders
    ? FOLDERS.filter((f) => f.id === 'all' || enabledFolders.includes(f.id))
    : FOLDERS;

  const [showSearchAndFolders, setShowSearchAndFolders] = useState(false);
  const [contextChatId, setContextChatId] = useState<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  useEffect(() => {
    if (searchQuery.trim() && !showSearchAndFolders) {
      setShowSearchAndFolders(true);
    }
  }, [searchQuery, showSearchAndFolders]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const startLongPress = (chatId: string) => {
    longPressTriggeredRef.current = false;
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setContextChatId(chatId);
    }, 480);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const matchedRubinoUsers = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchRubinoUsersById(directoryUsers, searchQuery);
  }, [directoryUsers, searchQuery]);

  const totalUnread = folderCounts.unread;
  const activeFilterLabel =
    folder !== 'all' ? visibleFolders.find((f) => f.id === folder)?.label : null;
  const contextChat = contextChatId ? allChats.find((c) => c.id === contextChatId) ?? null : null;
  const isContextPeerBlocked = contextChat?.peerUsername
    ? blockedUsernames.some((b) => b.toLowerCase() === contextChat.peerUsername!.toLowerCase())
    : false;

  return (
    <aside
      aria-label="فهرست پیام‌ها"
      className="relative flex flex-col h-full min-h-0 overflow-hidden bg-slate-50/75 dark:bg-slate-950 border-l border-slate-200/80 dark:border-slate-800/80 w-full lg:w-[380px] shrink-0"
    >
      {/* Modern Glass Chats Top Bar with Animated Day/Night Toggle */}
      <div className="px-4 py-3 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/80 space-y-3 shrink-0 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.12)]">
        <div className="flex items-center justify-between gap-2 min-h-[40px]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-teal-500 to-cyan-400 shadow-[0_0_10px_rgba(20,184,166,0.75)] shrink-0"
              aria-hidden="true"
            />
            <span className="text-sm font-black tracking-tight text-slate-900 dark:text-slate-100 truncate">
              روبی‌چت
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
              · {toPersianDigits(allChats.filter((c) => !c.isArchived).length)}
            </span>
            {totalUnread > 0 && (
              <span className="px-1.5 py-0.5 rounded-lg bg-teal-500/12 text-[11px] font-extrabold text-teal-700 dark:text-teal-300 tabular-nums shrink-0">
                {toPersianDigits(totalUnread)} جدید
              </span>
            )}
            {activeFilterLabel && (
              <button
                type="button"
                onClick={() => onFolderChange('all')}
                className="text-[11px] font-bold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer shrink-0"
              >
                · {activeFilterLabel} ×
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleDark && (
              <DayNightSwitch
                size="sm"
                isDark={Boolean(isDark)}
                onToggle={onToggleDark}
                testId="chatlist-day-night-toggle"
              />
            )}
            <button
              type="button"
              data-testid="toggle-chat-search-folders-btn"
              onClick={() => {
                setShowSearchAndFolders((prev) => {
                  if (prev && searchQuery) {
                    onSearchChange('');
                  }
                  return !prev;
                });
              }}
              aria-expanded={showSearchAndFolders}
              aria-label="جستجو و پوشه‌بندی پیام‌ها"
              title="جستجو و پوشه‌ها"
              className={`min-h-[38px] min-w-[38px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                showSearchAndFolders
                  ? 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-[0_4px_14px_rgba(20,184,166,0.35)]'
                  : 'bg-slate-100/90 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-800'
              }`}
            >
              <Search className="w-4 h-4" />
              <SlidersHorizontal className="w-3.5 h-3.5 opacity-80" />
            </button>
          </div>
        </div>

        {/* Opt-In Search Input & Folder Tabs (Hidden by Default) */}
        {showSearchAndFolders && (
          <div data-testid="chat-search-folders-panel" className="space-y-2.5 pt-0.5">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="جستجوی نام، پیام یا @آیدی..."
                aria-label="جستجو در پیام‌ها"
                className="w-full min-h-[42px] pr-10 pl-9 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 focus:border-teal-600 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="پاک کردن جستجو"
                  className="absolute left-2 min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="پوشه‌های پیام"
              className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-x-auto no-scrollbar"
            >
              {visibleFolders.map((f) => {
                const active = folder === f.id;
                const count = folderCounts[f.id];
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onFolderChange(f.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {f.id === 'archived' &&
                      (archiveLockEnabled ? (
                        <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                      ) : (
                        <Archive className="w-3.5 h-3.5 shrink-0" />
                      ))}
                    <span>{f.label}</span>
                    {count > 0 && (
                      <span
                        className={`tabular-nums text-[10px] ${
                          active ? 'text-teal-600 dark:text-teal-400' : 'text-slate-500 dark:text-slate-500'
                        }`}
                      >
                        {toPersianDigits(count)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Chat List & Inline Rubino ID Cards */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5 divide-y divide-slate-100 dark:divide-slate-900 pb-28 lg:pb-24">
        {matchedRubinoUsers.length > 0 && (
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2.5 mb-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-teal-700 dark:text-teal-400">
                کاربران روبینو (نتایج آیدی)
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {toPersianDigits(matchedRubinoUsers.length)} نتیجه
              </span>
            </div>
            <RubinoUserCardsGrid
              users={matchedRubinoUsers}
              onToggleFollow={onToggleFollowUser}
              onMessageUser={onMessageDirectoryUser}
              compact
            />
          </div>
        )}

        {chats.length === 0 && matchedRubinoUsers.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            {folder === 'archived' ? (
              <>
                <Archive className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  هنوز گفتگویی بایگانی نشده است
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  برای بایگانی کردن، روی هر گفتگو نگه دارید (یا کلیک راست کنید) و گزینه «بایگانی» را بزنید.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  گفتگویی در این بخش پیدا نشد
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  عبارت جستجو یا پوشه انتخابی را تغییر دهید یا با دکمه مداد گفتگوی جدید بسازید.
                </p>
              </>
            )}
          </div>
        ) : (
          chats.map((chat) => {
            const isSelected = chat.id === activeChatId;
            const lastMsg = chat.messages[chat.messages.length - 1];
            const preview = getLastMessagePreview(chat);
            const time = getLastMessageTime(chat);
            const draftText = drafts?.[chat.id]?.trim();

            return (
              <div
                key={chat.id}
                data-testid={`chat-row-${chat.id}`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  cancelLongPress();
                  setContextChatId(chat.id);
                }}
                onPointerDown={() => startLongPress(chat.id)}
                onPointerUp={cancelLongPress}
                onPointerCancel={cancelLongPress}
                onPointerLeave={cancelLongPress}
                className={`group flex items-center rounded-2xl transition-all duration-150 select-none ${
                  isSelected
                    ? 'bg-gradient-to-l from-teal-50 via-cyan-50/50 to-transparent dark:from-teal-950/55 dark:via-slate-900/70 dark:to-transparent border-r-[3px] border-r-teal-500 shadow-xs'
                    : 'bg-transparent hover:bg-white dark:hover:bg-slate-900/80 border-r-[3px] border-r-transparent'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (longPressTriggeredRef.current) {
                      longPressTriggeredRef.current = false;
                      return;
                    }
                    onSelectChat(chat.id);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className="flex-1 min-w-0 px-3 py-3 flex items-center gap-3 text-right cursor-pointer"
                >
                  <Avatar
                    initials={chat.avatarInitials}
                    bgClass={chat.avatarBg}
                    imageUrl={chat.avatarUrl ?? chat.avatarGallery?.[0]}
                    isOnline={chat.isOnline}
                    kind={chat.kind}
                  />

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex items-center gap-1.5 min-w-0 ${
                          chat.isPermanentlyBanned
                            ? 'border-b-2 border-rose-600 pb-0.5'
                            : ''
                        }`}
                      >
                        <span
                          className={`text-sm font-bold truncate ${
                            chat.isPermanentlyBanned
                              ? 'text-rose-700 dark:text-rose-400'
                              : chat.isDeletedByUser
                                ? 'text-slate-500 dark:text-slate-400'
                                : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {chat.isDeletedByUser ? 'این کاربر حذف شده' : chat.title}
                        </span>
                        {chat.kind === 'direct' && !chat.isPermanentlyBanned && !chat.isDeletedByUser && (
                          <span
                            data-testid={`live-presence-${chat.id}`}
                            className={`text-[10px] font-medium shrink-0 ${
                              chat.isOnline
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            · {chat.isOnline ? 'آنلاین' : 'آفلاین'}
                          </span>
                        )}
                        {chat.kind === 'group' && chat.accessLevel && (
                          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 shrink-0">
                            {chat.accessLevel === 'private' ? 'خصوصی' : 'عمومی'}
                          </span>
                        )}
                        {chat.isVerified && !chat.isPermanentlyBanned && !chat.isDeletedByUser && (
                          <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" aria-label="تایید شده" />
                        )}
                        {chat.isMuted && (
                          <BellOff className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-label="بی‌صدا" />
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0 text-[11px] text-slate-400 tabular-nums">
                        {lastMsg?.isMe && (
                          lastMsg.status === 'read' ? (
                            <CheckCheck className="w-3.5 h-3.5 text-teal-500" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-slate-400" />
                          )
                        )}
                        <span>{time}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {chat.isPermanentlyBanned ? (
                          <span className="font-bold text-rose-600 dark:text-rose-400">
                            این اکانت به دلیل تخلف برای همیشه پاک و مسدود شد
                          </span>
                        ) : chat.isDeletedByUser ? (
                          <span className="font-semibold text-slate-500 dark:text-slate-400">
                            این کاربر حذف شده
                          </span>
                        ) : draftText ? (
                          <>
                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                              پیش‌نویس:{' '}
                            </span>
                            <span>{draftText}</span>
                          </>
                        ) : (
                          preview
                        )}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {chat.isPinned && (
                          <Pin className="w-3.5 h-3.5 text-slate-400" aria-label="سنجاق شده" />
                        )}
                        {chat.unreadCount > 0 && (
                          <span className="min-w-[21px] h-5 px-1.5 rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-white text-[11px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
                            {toPersianDigits(chat.unreadCount)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Elevated Floating Pencil Button -> New Chat / Group / Channel */}
      <button
        type="button"
        data-testid="chat-list-new-fab"
        onClick={onOpenNewChat}
        aria-label="ایجاد گفتگوی جدید"
        title="گفتگوی جدید"
        className="absolute bottom-24 lg:bottom-7 left-4 z-20 w-13 h-13 rounded-2xl bg-gradient-to-br from-teal-500 via-teal-600 to-cyan-600 text-white shadow-[0_12px_28px_rgba(20,184,166,0.4)] hover:scale-105 active:scale-95 transition-transform flex items-center justify-center cursor-pointer border border-white/25"
      >
        <Pencil className="w-5 h-5" />
      </button>

      {/* Long-Press / Context Action Sheet for Chat Row */}
      {contextChat && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="chat-row-context-menu"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4"
          onClick={() => setContextChatId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar
                  initials={contextChat.avatarInitials}
                  bgClass={contextChat.avatarBg}
                  size="sm"
                  kind={contextChat.kind}
                />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {contextChat.title}
                  </p>
                  <p className="text-[11px] text-slate-500">گزینه‌های مدیریت گفتگو</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setContextChatId(null)}
                aria-label="بستن"
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  onToggleArchiveChat(contextChat.id);
                  setContextChatId(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl text-right text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 cursor-pointer"
              >
                {contextChat.isArchived ? (
                  <ArchiveRestore className="w-4 h-4 text-teal-600" />
                ) : (
                  <Archive className="w-4 h-4 text-teal-600" />
                )}
                <span>
                  {contextChat.isArchived
                    ? 'خروج از بایگانی'
                    : archiveLockEnabled
                    ? 'بایگانی (محافظت‌شده با قفل)'
                    : 'بایگانی گفتگو'}
                </span>
              </button>

              {onTogglePinChat && (
                <button
                  type="button"
                  onClick={() => {
                    onTogglePinChat(contextChat.id);
                    setContextChatId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl text-right text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 cursor-pointer"
                >
                  {contextChat.isPinned ? (
                    <PinOff className="w-4 h-4 text-sky-600" />
                  ) : (
                    <Pin className="w-4 h-4 text-sky-600" />
                  )}
                  <span>{contextChat.isPinned ? 'برداشتن سنجاق' : 'سنجاق در بالا'}</span>
                </button>
              )}

              {onToggleMuteChat && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleMuteChat(contextChat.id);
                    setContextChatId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl text-right text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 cursor-pointer"
                >
                  {contextChat.isMuted ? (
                    <Bell className="w-4 h-4 text-amber-600" />
                  ) : (
                    <BellOff className="w-4 h-4 text-amber-600" />
                  )}
                  <span>{contextChat.isMuted ? 'فعال کردن اعلان گفتگو' : 'بی‌صدا کردن'}</span>
                </button>
              )}

              {onClearChatHistory && (
                <button
                  type="button"
                  onClick={() => {
                    onClearChatHistory(contextChat.id);
                    setContextChatId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl text-right text-xs font-bold text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex items-center gap-3 cursor-pointer"
                >
                  <Eraser className="w-4 h-4" />
                  <span>حذف تاریخچه پیام‌ها</span>
                </button>
              )}

              {contextChat.kind === 'direct' && onToggleBlockChatPeer && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleBlockChatPeer(contextChat);
                    setContextChatId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl text-right text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-3 cursor-pointer"
                >
                  <Ban className="w-4 h-4" />
                  <span>{isContextPeerBlocked ? 'رفع مسدودی کاربر' : 'مسدود کردن کاربر'}</span>
                </button>
              )}

              {contextChat.kind !== 'saved' && onDeleteChat && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteChat(contextChat.id);
                    setContextChatId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl text-right text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-3 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>حذف کامل گفتگو</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
