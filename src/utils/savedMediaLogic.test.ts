import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_SAVED_MEDIA,
  isGifSaved,
  isStickerSaved,
  toggleSavedGif,
  toggleSavedSticker,
} from './savedMediaLogic';

test('toggleSavedGif saves and removes GIFs cleanly without duplicates', () => {
  const gif = {
    id: 'gif-salam',
    title: 'سلام و درود!',
    subtitle: 'انرژی مثبت صبحگاهی',
    emoji: '👋✨',
    gradient: 'from-teal-500 to-cyan-600',
  };
  const saved = toggleSavedGif(EMPTY_SAVED_MEDIA, gif);
  assert.equal(isGifSaved(saved, gif), true);
  assert.equal(saved.customGifs.length, 1);

  const removed = toggleSavedGif(saved, gif);
  assert.equal(isGifSaved(removed, gif), false);
  assert.equal(removed.gifIds.length, 0);

  const convertedGif = {
    id: 'gif-vid-123',
    title: 'ویدیوی تبدیل‌شده',
    subtitle: 'گیف متحرک',
    emoji: '🎬',
    gradient: 'from-cyan-500 to-indigo-600',
    gifImageUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  };
  const savedConverted = toggleSavedGif(EMPTY_SAVED_MEDIA, convertedGif);
  assert.equal(savedConverted.customGifs[0]?.gifImageUrl, convertedGif.gifImageUrl);
});

test('toggleSavedSticker bookmarks and unbookmarks stickers by ID', () => {
  const once = toggleSavedSticker(EMPTY_SAVED_MEDIA, 'stk-rubicat-fire');
  assert.equal(isStickerSaved(once, 'stk-rubicat-fire'), true);

  const twice = toggleSavedSticker(once, 'stk-rubicat-fire');
  assert.equal(isStickerSaved(twice, 'stk-rubicat-fire'), false);
});
