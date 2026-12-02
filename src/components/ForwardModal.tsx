import React from 'react';
import { Forward, X } from 'lucide-react';
import type { Chat } from '../types/rubika';
import { Avatar } from './Avatar';

interface ForwardModalProps {
  open: boolean;
  chats: Chat[];
  previewLabel: string;
  selectedCount?: number;
  onClose: () => void;
  onSelectTargetChat: (chatId: string) => void;
}

export const ForwardModal: React.FC<ForwardModalProps> = ({
  open,
  chats,
  previewLabel,
  selectedCount = 1,
  onClose,
  onSelectTargetChat,
}) => {
  if (!open) return null;

  const eligibleChats = chats.filter((c) => c.kind !== 'channel');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forward-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Forward className="w-5 h-5 text-teal-600" />
            <h3 id="forward-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
              {selectedCount > 1
                ? `هدایت دسته‌جمعی (${selectedCount.toLocaleString('fa-IR')} پیام)`
                : 'ارسال / هدایت به گفتگو'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-2">
          {previewLabel}
        </p>

        <div className="mt-4 max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {eligibleChats.map((chat) => (
            <button
              key={chat.id}
              type="button"
              onClick={() => {
                onSelectTargetChat(chat.id);
                onClose();
              }}
              className="w-full py-2.5 px-2 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors text-right cursor-pointer"
            >
              <Avatar
                initials={chat.avatarInitials}
                bgClass={chat.avatarBg}
                size="sm"
                kind={chat.kind}
              />
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                {chat.title}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
