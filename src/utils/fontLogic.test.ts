import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_UI_FONT,
  getUiFontCss,
  getUiFontOption,
  UI_FONT_OPTIONS,
} from './fontLogic';

test('UI_FONT_OPTIONS exposes exactly Vazirmatn, Lalezar, and Gulzar Persian UI fonts', () => {
  assert.equal(UI_FONT_OPTIONS.length, 3);
  assert.deepEqual(
    UI_FONT_OPTIONS.map((f) => f.id),
    ['vazirmatn', 'lalezar', 'gulzar']
  );
  assert.equal(UI_FONT_OPTIONS[0].label, 'وزیرمتن');
  assert.equal(UI_FONT_OPTIONS[1].label, 'لاله‌زار');
  assert.equal(UI_FONT_OPTIONS[2].label, 'گلزار');
});

test('getUiFontOption and getUiFontCss return expected font families and fallbacks', () => {
  assert.equal(DEFAULT_UI_FONT, 'vazirmatn');
  assert.equal(getUiFontOption(undefined).id, 'vazirmatn');
  assert.equal(getUiFontOption('lalezar').id, 'lalezar');
  assert.equal(getUiFontOption('gulzar').id, 'gulzar');

  assert.match(getUiFontCss('vazirmatn'), /Vazirmatn/);
  assert.match(getUiFontCss('lalezar'), /Lalezar/);
  assert.match(getUiFontCss('gulzar'), /Gulzar/);
});
