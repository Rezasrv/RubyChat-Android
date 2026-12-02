import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  Camera,
  Check,
  Globe,
  Link2,
  Lock,
  Megaphone,
  MessageCircle,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { AppAccount, Chat, ChatAccessLevel, ChatKind, DirectoryUser } from '../types/rubika';
import {
  type CreateDirectoryContactInput,
  type CreateDirectoryContactResult,
  filterDirectoryUsers,
  formatContactLastSeen,
  sortDirectoryContacts,
  toPersianDigits,
  validateAndBuildChannelIdentity,
} from '../utils/chatLogic';
import { RESERVED_CREATOR_HANDLES } from '../utils/moderationLogic';
import { compressImageFileToWebP } from '../utils/mediaUpload';

type ContactSortBy = 'last_seen' | 'name';
import { Avatar } from './Avatar';

interface NewChatModalProps {
  open: boolean;
  initialMode?: ModalMode;
  directoryUsers: DirectoryUser[];
  existingChats?: Chat[];
  accounts?: AppAccount[];
  onClose: () => void;
  onStartDirectWithUser: (user: DirectoryUser) => { ok: boolean; error?: string };
  onToggleFollowUser: (userId: string) => void;
  onAddContact?: (input: CreateDirectoryContactInput) => CreateDirectoryContactResult;
  onCreateChat: (payload: {
    title: string;
    kind: Exclude<ChatKind, 'saved'>;
    accessLevel?: ChatAccessLevel;
    memberIds?: string[];
    handle?: string;
    inviteLink?: string;
    avatarUrl?: string;
    avatarGallery?: string[];
    description?: string;
    firstMessage?: string;
  }) => void;
}

type ModalMode = 'directory' | 'group' | 'channel' | 'add_contact';

export const NewChatModal: React.FC<NewChatModalProps> = ({
  open,
  initialMode = 'directory',
  directoryUsers,
  existingChats = [],
  accounts = [],
  onClose,
  onStartDirectWithUser,
  onToggleFollowUser,
  onAddContact,
  onCreateChat,
}) => {
  const [mode, setMode] = useState<ModalMode>(initialMode);
  const [showSearchBar, setShowSearchBar] = useState(false);

  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
    }
  }, [open, initialMode]);
  const [dirQuery, setDirQuery] = useState('');
  const [sortBy, setSortBy] = useState<ContactSortBy>('last_seen');

  // Create Group / Channel state
  const [title, setTitle] = useState('');
  const [handleOrLink, setHandleOrLink] = useState('');
  const [channelAvatarUrl, setChannelAvatarUrl] = useState<string | null>(null);
  const channelAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [firstMessage, setFirstMessage] = useState('');
  const [accessLevel, setAccessLevel] = useState<ChatAccessLevel>('public');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [memberPickerQuery, setMemberPickerQuery] = useState('');

  // Add Contact state
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactUsername, setContactUsername] = useState('');
  const [contactNotice, setContactNotice] = useState<string | null>(null);

  const [error, setError] = useState('');

  const filteredUsers = useMemo(() => {
    const matched = filterDirectoryUsers(directoryUsers, dirQuery);
    return sortDirectoryContacts(matched, sortBy);
  }, [directoryUsers, dirQuery, sortBy]);

  const filteredGroupCandidates = useMemo(
    () => filterDirectoryUsers(directoryUsers, memberPickerQuery),
    [directoryUsers, memberPickerQuery]
  );

  const liveChannelIdentity = useMemo(
    () =>
      mode === 'channel'
        ? validateAndBuildChannelIdentity(handleOrLink, {
            existingChats,
            accounts,
            directoryUsers,
            reservedHandles: RESERVED_CREATOR_HANDLES,
          })
        : null,
    [mode, handleOrLink, existingChats, accounts, directoryUsers]
  );

  if (!open) return null;

  const toggleMember = (userId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const resetFormsAndClose = () => {
    setMode('directory');
    setShowSearchBar(false);
    setDirQuery('');
    setTitle('');
    setHandleOrLink('');
    setChannelAvatarUrl(null);
    setFirstMessage('');
    setAccessLevel('public');
    setSelectedMemberIds([]);
    setMemberPickerQuery('');
    setContactName('');
    setContactPhone('');
    setContactUsername('');
    setContactNotice(null);
    setError('');
    onClose();
  };

  const handleChannelAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFileToWebP(file, { maxEdge: 720, quality: 0.9 });
      setChannelAvatarUrl(compressed.dataUrl);
    } catch {
      // Ignore invalid image read
    }
  };

  const handleSubmitGroupOrChannel = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('لطفاً نام گروه یا کانال را وارد کنید.');
      return;
    }
    const kind: Exclude<ChatKind, 'saved'> = mode === 'channel' ? 'channel' : 'group';
    if (kind === 'channel') {
      const channelCheck = validateAndBuildChannelIdentity(handleOrLink, {
        existingChats,
        accounts,
        directoryUsers,
        reservedHandles: RESERVED_CREATOR_HANDLES,
      });
      if (!channelCheck.ok) {
        setError(channelCheck.error ?? 'آیدی کانال معتبر نیست.');
        return;
      }
      onCreateChat({
        title: cleanTitle,
        kind: 'channel',
        handle: channelCheck.handle,
        inviteLink: channelCheck.inviteLink,
        avatarUrl: channelAvatarUrl ?? undefined,
        avatarGallery: channelAvatarUrl ? [channelAvatarUrl] : undefined,
        firstMessage: firstMessage.trim() || undefined,
      });
      resetFormsAndClose();
      return;
    }

    onCreateChat({
      title: cleanTitle,
      kind,
      accessLevel,
      memberIds: selectedMemberIds,
      inviteLink: handleOrLink.trim() || undefined,
      firstMessage: firstMessage.trim() || undefined,
    });
    resetFormsAndClose();
  };

  const handleSubmitAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddContact) {
      setError('امکان ذخیره مخاطب جدید در این لحظه فعال نیست.');
      return;
    }
    const res = onAddContact({
      name: contactName,
      phone: contactPhone,
      username: contactUsername || undefined,
    });
    if (!res.ok) {
      setError(res.error ?? 'اطلاعات مخاطب معتبر نیست.');
      return;
    }
    setError('');
    setContactName('');
    setContactPhone('');
    setContactUsername('');
    setMode('directory');
    setContactNotice(
      res.user
        ? `مخاطب «${res.user.name}» به فهرست روبی‌چت اضافه شد.`
        : 'مخاطب جدید ذخیره شد.'
    );
  };

  const headerTitle =
    mode === 'group'
      ? 'گروه جدید'
      : mode === 'channel'
        ? 'کانال جدید'
        : mode === 'add_contact'
          ? 'افزودن مخاطب جدید'
          : 'پیام جدید';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-chat-title"
      data-testid="new-chat-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="relative w-full max-w-lg h-full sm:h-auto sm:max-h-[90dvh] flex flex-col sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header Matching Rubika Screenshot 1 */}
        <header className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (mode !== 'directory') {
                  setMode('directory');
                  setError('');
                } else {
                  resetFormsAndClose();
                }
              }}
              aria-label={mode === 'directory' ? 'بستن پیام جدید' : 'بازگشت به پیام جدید'}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {mode === 'directory' ? <ArrowRight className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
            </button>
            <h3 id="new-chat-title" className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {headerTitle}
            </h3>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {mode === 'directory' && (
              <>
                <button
                  type="button"
                  data-testid="new-chat-search-toggle"
                  onClick={() => setShowSearchBar((v) => !v)}
                  aria-label="جستجوی مخاطب"
                  aria-pressed={showSearchBar}
                  className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    showSearchBar
                      ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Search className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  data-testid="new-chat-sort-toggle"
                  onClick={() => setSortBy((s) => (s === 'last_seen' ? 'name' : 'last_seen'))}
                  aria-label="تغییر ترتیب نمایش مخاطبین"
                  title={sortBy === 'last_seen' ? 'مرتب‌سازی بر اساس نام' : 'مرتب‌سازی بر اساس آخرین بازدید'}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowDownUp className="w-5 h-5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={resetFormsAndClose}
              aria-label="بستن"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {mode === 'directory' ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
            {/* Expandable Inline Search Bar */}
            {showSearchBar && (
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
                  <input
                    type="search"
                    autoFocus
                    value={dirQuery}
                    onChange={(e) => {
                      setDirQuery(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="جستجو با نام، @آیدی یا شماره موبایل..."
                    aria-label="جستجوی کاربران با آیدی یا شماره موبایل"
                    className="w-full min-h-[42px] pr-10 pl-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            )}

            {/* Action Rows: گروه جدید & کانال جدید */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900">
              <button
                type="button"
                data-testid="new-chat-action-group"
                onClick={() => {
                  setMode('group');
                  setError('');
                }}
                className="w-full px-4 py-3.5 flex items-center gap-3.5 text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <span className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  گروه جدید
                </span>
              </button>

              <button
                type="button"
                data-testid="new-chat-action-channel"
                onClick={() => {
                  setMode('channel');
                  setError('');
                }}
                className="w-full px-4 py-3.5 flex items-center gap-3.5 text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <span className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5" />
                </span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  کانال جدید
                </span>
              </button>
            </div>

            {/* Subheader: مرتب شده بر اساس آخرین زمان بازدید */}
            <div className="px-4 py-2 bg-slate-100/90 dark:bg-slate-800/70 text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 shrink-0">
              <span data-testid="new-chat-sort-label">
                {sortBy === 'last_seen'
                  ? 'مرتب شده بر اساس آخرین زمان بازدید'
                  : 'مرتب شده بر اساس حروف الفبای نام'}
              </span>
              <span className="tabular-nums text-slate-500 dark:text-slate-400">
                {toPersianDigits(filteredUsers.length)} مخاطب
              </span>
            </div>

            {contactNotice && (
              <div
                role="status"
                className="mx-4 mt-2.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2 shrink-0"
              >
                <span>{contactNotice}</span>
                <button
                  type="button"
                  onClick={() => setContactNotice(null)}
                  className="text-emerald-600 cursor-pointer"
                  aria-label="بستن اعلان"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {error && (
              <div className="mx-4 mt-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                {error}
              </div>
            )}

            {/* Contacts Feed */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pb-20">
              {filteredUsers.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  کاربری با این مشخصات پیدا نشد.
                </p>
              ) : (
                filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    data-testid={`new-chat-contact-${user.id}`}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const res = onStartDirectWithUser(user);
                        if (!res.ok) {
                          setError(res.error ?? 'امکان ارسال پیام به این کاربر وجود ندارد.');
                        } else {
                          resetFormsAndClose();
                        }
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-right cursor-pointer"
                    >
                      <Avatar
                        initials={user.avatarInitials}
                        bgClass={user.avatarBg}
                        imageUrl={user.avatarUrl}
                        size="md"
                        isOnline={user.isOnline}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {user.name}
                          </span>
                          <span
                            data-testid={`contact-presence-badge-${user.id}`}
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 ${
                              user.isOnline
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {user.isOnline ? 'آنلاین' : 'آفلاین'}
                          </span>
                          {user.disableIncomingMessages && (
                            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-label="پیام شخصی بسته" />
                          )}
                        </div>
                        <p
                          className={`text-xs truncate mt-0.5 ${
                            user.isOnline
                              ? 'text-sky-600 dark:text-sky-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatContactLastSeen(user)}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFollowUser(user.id)}
                        aria-label={user.isFollowing ? `لغو دنبال کردن ${user.name}` : `دنبال کردن ${user.name}`}
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                          user.isFollowing
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {user.isFollowing ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>دنبال‌شده</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>دنبال</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const res = onStartDirectWithUser(user);
                          if (!res.ok) {
                            setError(res.error ?? 'امکان ارسال پیام به این کاربر وجود ندارد.');
                          } else {
                            resetFormsAndClose();
                          }
                        }}
                        aria-label={`ارسال پیام به ${user.name}`}
                        className="min-h-[34px] px-3 rounded-lg bg-sky-600 text-white text-[11px] font-semibold flex items-center gap-1 hover:bg-sky-700 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>پیام</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Floating Circular Blue Add-Contact FAB (Matching Screenshot 1) */}
            <button
              type="button"
              data-testid="new-chat-add-contact-fab"
              onClick={() => {
                setMode('add_contact');
                setError('');
              }}
              aria-label="افزودن مخاطب جدید"
              title="افزودن مخاطب جدید"
              className="absolute bottom-5 left-5 z-20 w-13 h-13 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow-xl shadow-sky-500/35 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            >
              <UserPlus className="w-5 h-5" />
            </button>
          </div>
        ) : mode === 'add_contact' ? (
          <form
            data-testid="add-contact-form"
            onSubmit={handleSubmitAddContact}
            className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4"
          >
            <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 text-xs text-sky-800 dark:text-sky-200 leading-relaxed">
              نام و شماره موبایل مخاطب جدید را وارد کنید تا بلافاصله به فهرست مخاطبین روبی‌چت شما اضافه شود و بتوانید پیام ارسال کنید.
            </div>

            <div>
              <label htmlFor="add-contact-name" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                نام و نام خانوادگی
              </label>
              <input
                id="add-contact-name"
                type="text"
                data-testid="add-contact-name-input"
                value={contactName}
                onChange={(e) => {
                  setContactName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="مثلاً: کیانوش مرادی"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="add-contact-phone" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                شماره موبایل
              </label>
              <input
                id="add-contact-phone"
                type="tel"
                dir="ltr"
                data-testid="add-contact-phone-input"
                value={contactPhone}
                onChange={(e) => {
                  setContactPhone(e.target.value);
                  if (error) setError('');
                }}
                placeholder="09123456789"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-left text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="add-contact-username" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                نام کاربری @آیدی (اختیاری)
              </label>
              <input
                id="add-contact-username"
                type="text"
                dir="ltr"
                data-testid="add-contact-username-input"
                value={contactUsername}
                onChange={(e) => setContactUsername(e.target.value)}
                placeholder="@kianoosh_m"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-left text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('directory');
                  setError('');
                }}
                className="min-h-[44px] px-4 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                data-testid="add-contact-submit-btn"
                className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>ذخیره مخاطب</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmitGroupOrChannel} className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3.5">
            {mode === 'channel' && (
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="relative shrink-0">
                  <Avatar
                    initials={title.trim().slice(0, 2) || 'کن'}
                    bgClass="bg-slate-900 dark:bg-slate-700"
                    imageUrl={channelAvatarUrl ?? undefined}
                    size="lg"
                    kind="channel"
                  />
                  <input
                    ref={channelAvatarInputRef}
                    type="file"
                    accept="image/*"
                    data-testid="channel-avatar-file-input"
                    onChange={(ev) => {
                      void handleChannelAvatarChange(ev);
                    }}
                    className="hidden"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    تصویر پروفایل کانال
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      data-testid="channel-avatar-upload-btn"
                      onClick={() => channelAvatarInputRef.current?.click()}
                      className="min-h-[34px] px-3 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[11px] font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{channelAvatarUrl ? 'تغییر عکس کانال' : 'انتخاب عکس کانال'}</span>
                    </button>
                    {channelAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setChannelAvatarUrl(null)}
                        className="min-h-[34px] px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-[11px] font-bold cursor-pointer"
                      >
                        حذف عکس
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="new-chat-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {mode === 'group' ? 'نام گروه' : 'عنوان کانال'}
              </label>
              <input
                id="new-chat-name"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder={
                  mode === 'group' ? 'مثلاً: هماهنگی سفر شمال' : 'مثلاً: اخبار طراحی و هنر'
                }
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {mode === 'group' && (
              <>
                {/* Group Access Level (Public / Private) */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    سطح دسترسی گروه
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAccessLevel('public')}
                      aria-pressed={accessLevel === 'public'}
                      className={`p-2.5 rounded-xl border text-right flex items-start gap-2 transition-colors cursor-pointer ${
                        accessLevel === 'public'
                          ? 'border-slate-950 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Globe className="w-4 h-4 mt-0.5 shrink-0 text-slate-900 dark:text-white" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold">گروه عمومی</p>
                        <p className="text-[10px] opacity-80">جستجوپذیر و قابل عضویت با لینک</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccessLevel('private')}
                      aria-pressed={accessLevel === 'private'}
                      className={`p-2.5 rounded-xl border text-right flex items-start gap-2 transition-colors cursor-pointer ${
                        accessLevel === 'private'
                          ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Lock className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold">گروه خصوصی</p>
                        <p className="text-[10px] opacity-80">عضویت فقط با دعوت مدیران</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Member Picker from Contacts */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      انتخاب اعضا از لیست مخاطبین
                    </span>
                    <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                      {toPersianDigits(selectedMemberIds.length)} عضو انتخاب‌شده
                    </span>
                  </div>

                  <input
                    type="search"
                    value={memberPickerQuery}
                    onChange={(e) => setMemberPickerQuery(e.target.value)}
                    placeholder="فیلتر مخاطبین بر اساس نام یا آیدی..."
                    aria-label="فیلتر مخاطبین برای افزودن به گروه"
                    className="w-full min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />

                  <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredGroupCandidates.map((contact) => {
                      const checked = selectedMemberIds.includes(contact.id);
                      return (
                        <button
                          key={contact.id}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleMember(contact.id)}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer ${
                            checked
                              ? 'bg-teal-50/80 dark:bg-teal-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              initials={contact.avatarInitials}
                              bgClass={contact.avatarBg}
                              size="sm"
                              isOnline={contact.isOnline}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                {contact.name}
                              </p>
                              <p dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400 truncate text-right">
                                {contact.username}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-slate-950 dark:bg-white border-slate-950 dark:border-white text-white dark:text-slate-950'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="new-chat-link" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {mode === 'channel' ? (
                  <span className="inline-flex items-center gap-1">
                    <span>آیدی کانال</span>
                    <span className="text-rose-500 font-extrabold">*</span>
                    <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                      (الزامی · ۴ تا ۲۰ کاراکتر انگلیسی)
                    </span>
                  </span>
                ) : accessLevel === 'public' ? (
                  'آیدی یا لینک عمومی گروه (اختیاری)'
                ) : (
                  'لینک دعوت اختصاصی (اختیاری)'
                )}
              </label>
              <input
                id="new-chat-link"
                type="text"
                dir="ltr"
                required={mode === 'channel'}
                value={handleOrLink}
                onChange={(e) => {
                  setHandleOrLink(e.target.value);
                  if (error) setError('');
                }}
                placeholder={
                  mode === 'channel' ? 'my_channel_ir' : 'rubichat.ir/join/my_group'
                }
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-left text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              {mode === 'channel' && liveChannelIdentity && liveChannelIdentity.slug && (
                <div className="mt-2 space-y-1">
                  {liveChannelIdentity.ok ? (
                    <div
                      data-testid="channel-live-link-preview"
                      className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                        <span>لینک اختصاصی کانال:</span>
                      </span>
                      <span dir="ltr" className="font-extrabold text-emerald-700 dark:text-emerald-300 truncate">
                        {liveChannelIdentity.fullUrl}
                      </span>
                    </div>
                  ) : (
                    <p
                      role="alert"
                      data-testid="channel-handle-inline-error"
                      className="text-[11px] font-bold text-rose-600 dark:text-rose-400"
                    >
                      {liveChannelIdentity.error}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="new-chat-msg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                پیام آغازین (اختیاری)
              </label>
              <input
                id="new-chat-msg"
                type="text"
                value={firstMessage}
                onChange={(e) => setFirstMessage(e.target.value)}
                placeholder="سلام! این گفتگو در روبی‌چت ایجاد شد."
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            {error && (
              <p role="alert" data-testid="new-chat-form-error" className="text-xs font-bold text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              data-testid="new-chat-submit-btn"
              className="w-full min-h-[44px] rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
            >
              {mode === 'group' ? 'ساخت گروه جدید' : 'ایجاد کانال جدید'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
