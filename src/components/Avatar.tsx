import React, { useEffect, useState } from 'react';
import { Bookmark, Megaphone, Users } from 'lucide-react';
import type { ChatKind } from '../types/rubika';

interface AvatarProps {
  initials: string;
  bgClass: string;
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  kind?: ChatKind;
  hasStoryRing?: boolean;
  storyViewed?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({
  initials,
  bgClass,
  imageUrl,
  size = 'md',
  isOnline = false,
  kind,
  hasStoryRing = false,
  storyViewed = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const sizeClasses =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-base'
        : size === 'xl'
          ? 'w-20 h-20 text-xl'
          : 'w-12 h-12 text-sm';

  const ringClasses = hasStoryRing
    ? storyViewed
      ? 'ring-2 ring-slate-300 dark:ring-slate-700 ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
      : 'ring-2 ring-teal-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
    : '';

  const showImage = Boolean(imageUrl) && !imgFailed;

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeClasses} ${bgClass} ${ringClasses} rounded-full overflow-hidden flex items-center justify-center font-bold text-white select-none`}
      >
        {kind === 'saved' ? (
          <Bookmark className="w-5 h-5" />
        ) : showImage ? (
          <img
            src={imageUrl}
            alt={initials}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : kind === 'channel' ? (
          <Megaphone className="w-5 h-5" />
        ) : kind === 'group' ? (
          <Users className="w-5 h-5" />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {isOnline && (
        <span
          aria-label="آنلاین"
          className="absolute bottom-0 right-0 flex h-3 w-3"
        >
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
        </span>
      )}
    </div>
  );
};
