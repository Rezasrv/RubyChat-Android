export interface SpeechRecognitionLikeEvent {
  resultIndex: number;
  results: ArrayLike<
    ArrayLike<{ transcript: string }> & {
      isFinal?: boolean;
    }
  >;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionLikeEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export const SAMPLE_PERSIAN_VOICE_PHRASES: string[] = [
  'سلام! الان رسیدم و تا چند دقیقه دیگه فایل نهایی رو می‌فرستم.',
  'لطفاً ساعت جلسه فردا رو با تیم هماهنگ کن، ممنون.',
  'خیلی عالی شد! کیفیت نسخه جدید فوق‌العاده است.',
  'می‌تونی گزارش آمار امروز کانال رو برام بفرستی؟',
];

export function mergeDictatedTranscript(currentText: string, dictatedChunk: string): string {
  const cleanChunk = dictatedChunk.replace(/\s+/g, ' ').trim();
  if (!cleanChunk) return currentText;
  const trimmedCurrent = currentText.trimEnd();
  if (!trimmedCurrent) return cleanChunk;
  return `${trimmedCurrent} ${cleanChunk}`;
}

export function extractFinalAndInterim(event: SpeechRecognitionLikeEvent): {
  finalText: string;
  interimText: string;
} {
  let finalText = '';
  let interimText = '';
  for (let i = event.resultIndex; i < event.results.length; i++) {
    const result = event.results[i];
    const transcript = result?.[0]?.transcript ?? '';
    if (!transcript) continue;
    if (result.isFinal) {
      finalText += (finalText ? ' ' : '') + transcript.trim();
    } else {
      interimText += (interimText ? ' ' : '') + transcript.trim();
    }
  }
  return { finalText: finalText.trim(), interimText: interimText.trim() };
}

export function getSpeechRecognitionConstructor(
  win: unknown
): SpeechRecognitionCtor | null {
  if (!win || typeof win !== 'object') return null;
  const record = win as Record<string, unknown>;
  const ctor = record.SpeechRecognition ?? record.webkitSpeechRecognition;
  return typeof ctor === 'function' ? (ctor as SpeechRecognitionCtor) : null;
}
