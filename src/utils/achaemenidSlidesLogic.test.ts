import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHAEMENID_SLIDES,
  clampAchaemenidSlideIndex,
  computeAchaemenidProgressPercent,
  getNextAchaemenidSlideIndex,
  getPrevAchaemenidSlideIndex,
} from './achaemenidSlidesLogic';

test('ACHAEMENID_SLIDES contains 8 Persian slides ending with RubiChat welcome', () => {
  assert.equal(ACHAEMENID_SLIDES.length, 8);
  const last = ACHAEMENID_SLIDES[ACHAEMENID_SLIDES.length - 1];
  assert.equal(last.welcomeBanner, 'به روبی‌چت خوش آمدید');
  for (const slide of ACHAEMENID_SLIDES) {
    assert.ok(slide.title.length > 5);
    assert.ok(slide.body.length > 20);
    assert.ok(slide.imageKey.length > 0);
    assert.ok(!/[a-zA-Z]{4,}/.test(slide.title), `English phrase leaked in title: ${slide.title}`);
    assert.ok(!/[a-zA-Z]{4,}/.test(slide.body), `English phrase leaked in body: ${slide.body}`);
  }
});

test('slide navigation helpers clamp and advance cleanly', () => {
  assert.equal(clampAchaemenidSlideIndex(-3), 0);
  assert.equal(clampAchaemenidSlideIndex(99), 7);
  assert.deepEqual(getNextAchaemenidSlideIndex(0), { nextIndex: 1, completed: false });
  assert.deepEqual(getNextAchaemenidSlideIndex(7), { nextIndex: 7, completed: true });
  assert.equal(getPrevAchaemenidSlideIndex(0), 0);
  assert.equal(getPrevAchaemenidSlideIndex(3), 2);
  assert.equal(computeAchaemenidProgressPercent(0, 8), 13);
  assert.equal(computeAchaemenidProgressPercent(7, 8), 100);
});
