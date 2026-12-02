// Web Audio API sound effects synthesizer with gentle, pleasant harmonic chimes

let sharedAudioCtx: AudioContext | null = null;
let ringtoneIntervalId: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playToneSequence(
  notes: Array<{ freq: number; duration: number; delay: number; gain?: number; type?: OscillatorType }>
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const base = ctx.currentTime;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = note.type ?? 'sine';
      osc.frequency.setValueAtTime(note.freq, base + note.delay);
      const peak = note.gain ?? 0.05;
      const startAt = base + note.delay;
      const attack = Math.min(0.022, note.duration * 0.28);
      gainNode.gain.setValueAtTime(0.0001, startAt);
      gainNode.gain.linearRampToValueAtTime(peak, startAt + attack);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + note.duration);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + note.duration + 0.03);
    }
  } catch {
    // Ignore audio context blocks when autoplay policy restricts sound
  }
}

export function playMessageSentSound(): void {
  // Soft warm C5 -> G5 crystalline pop
  playToneSequence([
    { freq: 523.25, duration: 0.08, delay: 0, gain: 0.045, type: 'sine' },
    { freq: 783.99, duration: 0.11, delay: 0.045, gain: 0.04, type: 'sine' },
  ]);
}

export function playMessageReceivedSound(): void {
  // Gentle harmonic triad chime (E5 -> B5)
  playToneSequence([
    { freq: 659.25, duration: 0.11, delay: 0, gain: 0.045, type: 'sine' },
    { freq: 987.77, duration: 0.16, delay: 0.075, gain: 0.04, type: 'sine' },
  ]);
}

export function playVoiceRecordTone(phase: 'start' | 'stop'): void {
  if (phase === 'start') {
    playToneSequence([
      { freq: 587.33, duration: 0.08, delay: 0, gain: 0.045, type: 'sine' },
      { freq: 880, duration: 0.11, delay: 0.055, gain: 0.04, type: 'sine' },
    ]);
  } else {
    playToneSequence([
      { freq: 783.99, duration: 0.08, delay: 0, gain: 0.04, type: 'sine' },
      { freq: 523.25, duration: 0.12, delay: 0.055, gain: 0.035, type: 'sine' },
    ]);
  }
}

export function playVoiceSentSound(): void {
  // Smooth ascending warm chime (C5 -> E5 -> G5)
  playToneSequence([
    { freq: 523.25, duration: 0.08, delay: 0, gain: 0.04, type: 'sine' },
    { freq: 659.25, duration: 0.09, delay: 0.05, gain: 0.04, type: 'sine' },
    { freq: 783.99, duration: 0.13, delay: 0.1, gain: 0.038, type: 'sine' },
  ]);
}

export function startRingtoneLoop(): void {
  stopRingtoneLoop();
  const playRingBurst = () => {
    playToneSequence([
      { freq: 440, duration: 0.25, delay: 0, gain: 0.055, type: 'sine' },
      { freq: 554.37, duration: 0.25, delay: 0.02, gain: 0.04, type: 'sine' },
      { freq: 440, duration: 0.25, delay: 0.35, gain: 0.055, type: 'sine' },
      { freq: 554.37, duration: 0.25, delay: 0.37, gain: 0.04, type: 'sine' },
    ]);
  };
  playRingBurst();
  if (typeof window !== 'undefined') {
    ringtoneIntervalId = window.setInterval(playRingBurst, 2200);
  }
}

export function stopRingtoneLoop(): void {
  if (typeof window !== 'undefined' && ringtoneIntervalId !== null) {
    window.clearInterval(ringtoneIntervalId);
    ringtoneIntervalId = null;
  }
}
