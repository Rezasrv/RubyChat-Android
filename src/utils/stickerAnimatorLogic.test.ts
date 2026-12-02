import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnimatedStickerMessagePayload,
  getStickerEffectContainerClass,
  getStickerEffectOption,
  STICKER_EFFECT_OPTIONS,
  STICKER_MOTION_OPTIONS,
} from './stickerAnimatorLogic';
import type { StickerItem } from '../types/rubika';

const sampleSticker: StickerItem = {
  id: 'stk-salam',
  pack: 'روبی‌کت',
  category: 'rubicat',
  title: 'سلام رفیق!',
  animation: 'wiggle',
  bgGradient: 'from-teal-50 to-emerald-100',
};

test('stickerAnimatorLogic provides fire, diamond, aurora, sparkle, neon effects and motions', () => {
  const ids = STICKER_EFFECT_OPTIONS.map((o) => o.id);
  assert.ok(ids.includes('fire'));
  assert.ok(ids.includes('diamond'));
  assert.ok(ids.includes('aurora'));
  assert.ok(ids.includes('sparkle'));
  assert.ok(ids.includes('neon'));
  assert.equal(STICKER_MOTION_OPTIONS.length, 5);
});

test('getStickerEffectContainerClass returns CSS keyframe animation class for fire and diamond', () => {
  assert.equal(getStickerEffectContainerClass('none'), '');
  const fireCls = getStickerEffectContainerClass('fire');
  assert.ok(fireCls.includes('animate-sticker-fx-fire'));
  const diamondCls = getStickerEffectContainerClass('diamond');
  assert.ok(diamondCls.includes('animate-sticker-fx-diamond'));
  assert.equal(getStickerEffectOption('diamond').label, 'درخشش الماس');
});

test('buildAnimatedStickerMessagePayload preserves selected motion and keyframe effect', () => {
  const payload = buildAnimatedStickerMessagePayload(sampleSticker, 'bounce', 'fire');
  assert.equal(payload.kind, 'sticker');
  assert.equal(payload.stickerId, 'stk-salam');
  assert.equal(payload.stickerAnimation, 'bounce');
  assert.equal(payload.stickerEffect, 'fire');
});
