import type { GifItem, SavedMediaStore } from '../types/rubika';

const STORAGE_PREFIX = 'rubichat_saved_media_v1_';

export const EMPTY_SAVED_MEDIA: SavedMediaStore = {
  gifIds: [],
  customGifs: [],
  stickerIds: [],
};

export function loadSavedMediaForAccount(accountId: string): SavedMediaStore {
  if (typeof window === 'undefined') return EMPTY_SAVED_MEDIA;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${accountId || 'default'}`);
    if (!raw) return EMPTY_SAVED_MEDIA;
    const parsed = JSON.parse(raw) as Partial<SavedMediaStore>;
    return {
      gifIds: Array.isArray(parsed.gifIds) ? parsed.gifIds.map(String) : [],
      customGifs: Array.isArray(parsed.customGifs) ? parsed.customGifs : [],
      stickerIds: Array.isArray(parsed.stickerIds) ? parsed.stickerIds.map(String) : [],
    };
  } catch {
    return EMPTY_SAVED_MEDIA;
  }
}

export function saveSavedMediaForAccount(accountId: string, store: SavedMediaStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${accountId || 'default'}`,
      JSON.stringify(store)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function makeGifKey(gif: Pick<GifItem, 'title' | 'emoji'> & { id?: string }): string {
  if (gif.id) return gif.id;
  return `gif-custom-${gif.title.trim()}-${gif.emoji.trim()}`;
}

export function toggleSavedGif(
  store: SavedMediaStore,
  gif: Pick<GifItem, 'title' | 'subtitle' | 'emoji' | 'gradient' | 'gifImageUrl'> & { id?: string }
): SavedMediaStore {
  const id = makeGifKey(gif);
  const exists = store.gifIds.includes(id);
  if (exists) {
    return {
      ...store,
      gifIds: store.gifIds.filter((x) => x !== id),
      customGifs: store.customGifs.filter((g) => g.id !== id),
    };
  }
  const normalizedGif: GifItem = {
    id,
    title: gif.title,
    subtitle: gif.subtitle || 'گیف ذخیره‌شده',
    emoji: gif.emoji || '🎉',
    gradient: gif.gradient || 'from-teal-500 to-sky-600',
    ...(gif.gifImageUrl ? { gifImageUrl: gif.gifImageUrl } : {}),
  };
  return {
    ...store,
    gifIds: [id, ...store.gifIds],
    customGifs: store.customGifs.some((g) => g.id === id)
      ? store.customGifs
      : [normalizedGif, ...store.customGifs],
  };
}

export function isGifSaved(
  store: SavedMediaStore,
  gif: Pick<GifItem, 'title' | 'emoji'> & { id?: string }
): boolean {
  const id = makeGifKey(gif);
  return store.gifIds.includes(id);
}

export function toggleSavedSticker(store: SavedMediaStore, stickerId: string): SavedMediaStore {
  const cleanId = stickerId.trim();
  if (!cleanId) return store;
  const exists = store.stickerIds.includes(cleanId);
  return {
    ...store,
    stickerIds: exists
      ? store.stickerIds.filter((id) => id !== cleanId)
      : [cleanId, ...store.stickerIds],
  };
}

export function isStickerSaved(store: SavedMediaStore, stickerId?: string): boolean {
  if (!stickerId) return false;
  return store.stickerIds.includes(stickerId);
}
