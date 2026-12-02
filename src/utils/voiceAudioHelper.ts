// Studio HD voice constraints and high-fidelity lossless WAV encoding utilities

export const STUDIO_VOICE_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: false,
  autoGainControl: false,
  sampleRate: 48000,
  channelCount: 1,
};

export interface PreferredRecorderOptions {
  mimeType?: string;
  audioBitsPerSecond: number;
}

const PREFERRED_AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/ogg;codecs=opus',
  'audio/webm',
  'audio/mp4',
];

export function selectBestAudioRecorderOptions(
  isTypeSupported?: (mime: string) => boolean
): PreferredRecorderOptions {
  const checker =
    isTypeSupported ??
    (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
      ? (m: string) => MediaRecorder.isTypeSupported(m)
      : undefined);

  if (checker) {
    for (const mime of PREFERRED_AUDIO_MIME_TYPES) {
      try {
        if (checker(mime)) {
          return { mimeType: mime, audioBitsPerSecond: 192000 };
        }
      } catch {
        // Ignore browser check errors
      }
    }
  }
  return { audioBitsPerSecond: 192000 };
}

export function encodePcmSamplesToWavDataUrl(
  samples: ArrayLike<number>,
  sampleRate = 48000
): string {
  const safeRate = Math.max(8000, Math.min(96000, Math.round(sampleRate)));
  const numSamples = samples.length;
  const bufferSize = 44 + numSamples * 2;
  const bytes = new Uint8Array(bufferSize);
  const view = new DataView(bytes.buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      bytes[offset + i] = str.charCodeAt(i);
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, safeRate, true);
  view.setUint32(28, safeRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let peak = 0;
  for (let i = 0; i < numSamples; i += 1) {
    const abs = Math.abs(samples[i] ?? 0);
    if (abs > peak) peak = abs;
  }
  const scale = peak > 0.98 ? 0.96 / peak : 1;

  for (let i = 0; i < numSamples; i += 1) {
    const raw = (samples[i] ?? 0) * scale;
    const clamped = Math.max(-1, Math.min(1, raw));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }

  if (typeof btoa === 'function') {
    return `data:audio/wav;base64,${btoa(binary)}`;
  }
  return `data:audio/wav;base64,${Buffer.from(bytes).toString('base64')}`;
}

export function createSyntheticVoiceWavDataUrl(durationSec = 2): string {
  const clampedSec = Math.max(1, Math.min(8, Math.round(durationSec)));
  const sampleRate = 24000;
  const numSamples = sampleRate * clampedSec;
  const pcm = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 14) * Math.min(1, (clampedSec - t) * 10);
    const tone =
      Math.sin(2 * Math.PI * 220 * t) * 0.28 +
      Math.sin(2 * Math.PI * 440 * t) * 0.14 * Math.sin(2 * Math.PI * 2.5 * t);
    pcm[i] = tone * env;
  }

  return encodePcmSamplesToWavDataUrl(pcm, sampleRate);
}
