import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHighQualityMediaConstraints,
  getCallQualityInfo,
  mapRtcStatsToQualityInfo,
  VIDEO_TIER_PRESETS,
} from './callQualityLogic';

test('getCallQualityInfo returns connecting state before call connects', () => {
  const info = getCallQualityInfo(false, 0, 'voice');
  assert.equal(info.level, 'connecting');
  assert.equal(info.bars, 1);
  assert.equal(info.latencyMs, 0);
});

test('getCallQualityInfo returns excellent, good, and fair states deterministically', () => {
  const excellent = getCallQualityInfo(true, 2, 'video');
  assert.equal(excellent.level, 'excellent');
  assert.equal(excellent.bars, 3);
  assert.ok(excellent.bitrateKbps >= 1000);

  const good = getCallQualityInfo(true, 11, 'voice');
  assert.equal(good.level, 'good');
  assert.equal(good.bars, 2);

  const fair = getCallQualityInfo(true, 16, 'voice');
  assert.equal(fair.level, 'fair');
  assert.equal(fair.bars, 1);
});

test('getCallQualityInfo respects manual quality override for network simulation', () => {
  const forcedFair = getCallQualityInfo(true, 1, 'video', 'fair');
  assert.equal(forcedFair.level, 'fair');
  assert.equal(forcedFair.bars, 1);
});

test('buildHighQualityMediaConstraints configures 48kHz stereo audio and up to 8K video tiers', () => {
  assert.equal(VIDEO_TIER_PRESETS[0].id, '8k');
  assert.equal(VIDEO_TIER_PRESETS[0].width, 7680);

  const voiceConstraints = buildHighQualityMediaConstraints(false);
  assert.equal(voiceConstraints.audio.sampleRate, 48000);
  assert.equal(voiceConstraints.audio.channelCount, 2);
  assert.equal(voiceConstraints.video, false);

  const video8kConstraints = buildHighQualityMediaConstraints(true, '8k');
  assert.notEqual(video8kConstraints.video, false);
  if (video8kConstraints.video) {
    assert.equal(video8kConstraints.video.width.ideal, 7680);
    assert.equal(video8kConstraints.video.height.ideal, 4320);
  }
});

test('mapRtcStatsToQualityInfo maps live WebRTC RTT, packet loss, and bitrate accurately', () => {
  const great = mapRtcStatsToQualityInfo(
    { rttMs: 28, packetLossPct: 0.2, bitrateKbps: 6500, resolutionLabel: '4K UHD' },
    'video'
  );
  assert.equal(great.level, 'excellent');
  assert.equal(great.bars, 3);
  assert.ok(great.detail.includes('4K UHD'));

  const weak = mapRtcStatsToQualityInfo(
    { rttMs: 240, packetLossPct: 6.5, bitrateKbps: 280 },
    'voice'
  );
  assert.equal(weak.level, 'fair');
  assert.equal(weak.bars, 1);
});
