export type CallQualityLevel = 'connecting' | 'excellent' | 'good' | 'fair';
export type VideoResolutionTier = '8k' | '4k' | '1080p' | '720p';

export interface CallQualityInfo {
  level: CallQualityLevel;
  label: string;
  bars: 0 | 1 | 2 | 3;
  latencyMs: number;
  bitrateKbps: number;
  detail: string;
  dotClass: string;
  textClass: string;
  badgeBgClass: string;
}

export const VIDEO_TIER_PRESETS: Array<{
  id: VideoResolutionTier;
  label: string;
  width: number;
  height: number;
  frameRate: number;
}> = [
  { id: '8k', label: '8K UHD', width: 7680, height: 4320, frameRate: 60 },
  { id: '4k', label: '4K UHD', width: 3840, height: 2160, frameRate: 60 },
  { id: '1080p', label: '1080p HD', width: 1920, height: 1080, frameRate: 60 },
  { id: '720p', label: '720p HD', width: 1280, height: 720, frameRate: 30 },
];

export function buildHighQualityMediaConstraints(
  cameraOn: boolean,
  preferredTier: VideoResolutionTier = '8k'
): {
  audio: {
    echoCancellation: boolean;
    noiseSuppression: boolean;
    autoGainControl: boolean;
    sampleRate: number;
    channelCount: number;
  };
  video:
    | false
    | {
        width: { ideal: number };
        height: { ideal: number };
        frameRate: { ideal: number };
        facingMode: string;
      };
} {
  const tier =
    VIDEO_TIER_PRESETS.find((p) => p.id === preferredTier) ?? VIDEO_TIER_PRESETS[0];

  return {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: 48000,
      channelCount: 2,
    },
    video: cameraOn
      ? {
          width: { ideal: tier.width },
          height: { ideal: tier.height },
          frameRate: { ideal: tier.frameRate },
          facingMode: 'user',
        }
      : false,
  };
}

export function mapRtcStatsToQualityInfo(
  stats: {
    rttMs?: number;
    packetLossPct?: number;
    bitrateKbps?: number;
    resolutionLabel?: string;
  },
  callType: 'voice' | 'video'
): CallQualityInfo {
  const rtt = Math.max(1, Math.round(stats.rttMs ?? 24));
  const loss = Math.max(0, stats.packetLossPct ?? 0);
  const bitrate = Math.max(
    callType === 'video' ? 128 : 24,
    Math.round(stats.bitrateKbps ?? (callType === 'video' ? 4200 : 128))
  );
  const resTag = stats.resolutionLabel ? ` (${stats.resolutionLabel})` : '';

  if (rtt <= 80 && loss <= 1.5) {
    return {
      level: 'excellent',
      label: 'کیفیت عالی',
      bars: 3,
      latencyMs: rtt,
      bitrateKbps: bitrate,
      detail:
        callType === 'video'
          ? `تصویر شفاف${resTag} · صدای استودیویی ۴۸kHz`
          : 'صدای استودیویی ۴۸ کیلوهرتز بدون تأخیر',
      dotClass: 'bg-emerald-400',
      textClass: 'text-emerald-300',
      badgeBgClass: 'bg-emerald-500/15 border-emerald-400/30',
    };
  }

  if (rtt <= 180 && loss <= 4.5) {
    return {
      level: 'good',
      label: 'کیفیت پایدار',
      bars: 2,
      latencyMs: rtt,
      bitrateKbps: bitrate,
      detail:
        callType === 'video'
          ? `اتصال پایدار ویدیو${resTag} · ۴۸kHz`
          : 'اتصال پایدار صوتی با کیفیت بالا',
      dotClass: 'bg-sky-400',
      textClass: 'text-sky-300',
      badgeBgClass: 'bg-sky-500/15 border-sky-400/30',
    };
  }

  return {
    level: 'fair',
    label: 'شبکه ضعیف',
    bars: 1,
    latencyMs: rtt,
    bitrateKbps: bitrate,
    detail: 'نوسان اینترنت — تطبیق خودکار کیفیت فعال است',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-300',
    badgeBgClass: 'bg-amber-500/15 border-amber-400/30',
  };
}

export function getCallQualityInfo(
  connected: boolean,
  elapsedSeconds: number,
  callType: 'voice' | 'video',
  overrideLevel?: Exclude<CallQualityLevel, 'connecting'>
): CallQualityInfo {
  if (!connected) {
    return {
      level: 'connecting',
      label: 'در حال برقراری...',
      bars: 1,
      latencyMs: 0,
      bitrateKbps: 0,
      detail: 'در انتظار برقراری رمزنگاری سرتاسری WebRTC',
      dotClass: 'bg-amber-400',
      textClass: 'text-amber-300',
      badgeBgClass: 'bg-amber-500/15 border-amber-400/30',
    };
  }

  let level: Exclude<CallQualityLevel, 'connecting'>;
  if (overrideLevel) {
    level = overrideLevel;
  } else {
    const cycle = elapsedSeconds % 18;
    if (cycle < 10) {
      level = 'excellent';
    } else if (cycle < 15) {
      level = 'good';
    } else {
      level = 'fair';
    }
  }

  if (level === 'excellent') {
    return {
      level: 'excellent',
      label: 'کیفیت عالی',
      bars: 3,
      latencyMs: 24 + (elapsedSeconds % 9),
      bitrateKbps: callType === 'video' ? 4200 : 128,
      detail:
        callType === 'video'
          ? 'تصویر فوق‌شفاف تا 8K و صدای استودیویی ۴۸kHz'
          : 'صدای استودیویی ۴۸ کیلوهرتز بدون تاخیر',
      dotClass: 'bg-emerald-400',
      textClass: 'text-emerald-300',
      badgeBgClass: 'bg-emerald-500/15 border-emerald-400/30',
    };
  }

  if (level === 'good') {
    return {
      level: 'good',
      label: 'کیفیت پایدار',
      bars: 2,
      latencyMs: 64 + (elapsedSeconds % 15),
      bitrateKbps: callType === 'video' ? 1850 : 64,
      detail: 'اتصال پایدار شبکه WebRTC',
      dotClass: 'bg-sky-400',
      textClass: 'text-sky-300',
      badgeBgClass: 'bg-sky-500/15 border-sky-400/30',
    };
  }

  return {
    level: 'fair',
    label: 'شبکه ضعیف',
    bars: 1,
    latencyMs: 145 + (elapsedSeconds % 25),
    bitrateKbps: callType === 'video' ? 520 : 32,
    detail: 'نوسان اینترنت تشخیص داده شد',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-300',
    badgeBgClass: 'bg-amber-500/15 border-amber-400/30',
  };
}
