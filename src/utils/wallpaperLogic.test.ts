import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isHexColorDark,
  makeImageWallpaper,
  makeSolidColorWallpaper,
  parseChatWallpaper,
} from './wallpaperLogic';

test('makeSolidColorWallpaper and parseChatWallpaper handle preset and custom colors', () => {
  const wp = makeSolidColorWallpaper('#1E293B');
  assert.equal(wp, 'color:#1e293b');
  const parsed = parseChatWallpaper(wp);
  assert.equal(parsed.kind, 'color');
  assert.equal(parsed.colorHex, '#1e293b');
  assert.equal(parsed.isDarkSurface, true);

  const lightParsed = parseChatWallpaper('color:#ecfdf5');
  assert.equal(lightParsed.kind, 'color');
  assert.equal(lightParsed.isDarkSurface, false);
});

test('makeImageWallpaper and parseChatWallpaper handle preset and uploaded data URLs', () => {
  const wp = makeImageWallpaper('data:image/png;base64,AAAA');
  assert.equal(wp, 'image:data:image/png;base64,AAAA');
  const parsed = parseChatWallpaper(wp);
  assert.equal(parsed.kind, 'image');
  assert.equal(parsed.imageUrl, 'data:image/png;base64,AAAA');
  assert.equal(parsed.isDarkSurface, true);
});

test('parseChatWallpaper handles legacy presets and invalid fallbacks', () => {
  assert.equal(parseChatWallpaper('clean').presetId, 'clean');
  assert.equal(parseChatWallpaper('dots').presetId, 'dots');
  assert.equal(parseChatWallpaper('waves').presetId, 'waves');
  assert.equal(parseChatWallpaper(undefined).presetId, 'clean');
  assert.equal(parseChatWallpaper('image:   ').presetId, 'clean');
});

test('isHexColorDark detects dark vs light hex values', () => {
  assert.equal(isHexColorDark('#0f172a'), true);
  assert.equal(isHexColorDark('#ffffff'), false);
  assert.equal(isHexColorDark('#fef3c7'), false);
});
