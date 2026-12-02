import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSyntheticVoiceWavDataUrl,
  encodePcmSamplesToWavDataUrl,
  selectBestAudioRecorderOptions,
  STUDIO_VOICE_CONSTRAINTS,
} from './voiceAudioHelper';

test('STUDIO_VOICE_CONSTRAINTS uses 48kHz transparent capture without aggressive DSP distortion', () => {
  assert.equal(STUDIO_VOICE_CONSTRAINTS.sampleRate, 48000);
  assert.equal(STUDIO_VOICE_CONSTRAINTS.channelCount, 1);
  assert.equal(STUDIO_VOICE_CONSTRAINTS.echoCancellation, true);
  assert.equal(STUDIO_VOICE_CONSTRAINTS.noiseSuppression, false);
  assert.equal(STUDIO_VOICE_CONSTRAINTS.autoGainControl, false);
});

test('selectBestAudioRecorderOptions prefers Opus at 192kbps when supported', () => {
  const opts = selectBestAudioRecorderOptions((mime) => mime === 'audio/webm;codecs=opus');
  assert.equal(opts.mimeType, 'audio/webm;codecs=opus');
  assert.equal(opts.audioBitsPerSecond, 192000);

  const fallback = selectBestAudioRecorderOptions(() => false);
  assert.equal(fallback.mimeType, undefined);
  assert.equal(fallback.audioBitsPerSecond, 192000);
});

test('encodePcmSamplesToWavDataUrl and createSyntheticVoiceWavDataUrl generate valid WAV headers', () => {
  const pcm = new Float32Array([0, 0.5, -0.5, 0.25, -0.25]);
  const wavUrl = encodePcmSamplesToWavDataUrl(pcm, 48000);
  assert.ok(wavUrl.startsWith('data:audio/wav;base64,'));
  const pcmBuf = Buffer.from(wavUrl.replace('data:audio/wav;base64,', ''), 'base64');
  assert.equal(pcmBuf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(pcmBuf.readUInt32LE(24), 48000);
  assert.equal(pcmBuf.readUInt32LE(40), pcm.length * 2);

  const url = createSyntheticVoiceWavDataUrl(2);
  assert.ok(url.startsWith('data:audio/wav;base64,'));
  const raw = Buffer.from(url.replace('data:audio/wav;base64,', ''), 'base64');
  assert.equal(raw.toString('ascii', 0, 4), 'RIFF');
  assert.equal(raw.readUInt32LE(24), 24000);
});
