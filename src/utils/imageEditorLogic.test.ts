import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCanvasFilterString,
  computeCenteredCropRect,
  normalizeRotationDeg,
} from './imageEditorLogic';

test('normalizeRotationDeg wraps negative and overflow angles into 0..359', () => {
  assert.equal(normalizeRotationDeg(-90), 270);
  assert.equal(normalizeRotationDeg(450), 90);
  assert.equal(normalizeRotationDeg(360), 0);
});

test('buildCanvasFilterString composes preset and brightness/contrast cleanly', () => {
  assert.equal(buildCanvasFilterString('none', 100, 100), 'none');
  const vivid = buildCanvasFilterString('vivid', 115, 110);
  assert.ok(vivid.includes('saturate(1.38)'));
  assert.ok(vivid.includes('brightness(1.15)'));
  assert.ok(vivid.includes('contrast(1.10)'));
});

test('computeCenteredCropRect calculates aspect-accurate and zoomed crop boxes', () => {
  const square = computeCenteredCropRect(1600, 900, '1:1', 100);
  assert.equal(square.sw, 900);
  assert.equal(square.sh, 900);
  assert.equal(square.sx, 350);
  assert.equal(square.sy, 0);

  const zoomed = computeCenteredCropRect(1000, 1000, 'free', 200);
  assert.equal(zoomed.sw, 500);
  assert.equal(zoomed.sh, 500);
  assert.equal(zoomed.sx, 250);
  assert.equal(zoomed.sy, 250);
});
