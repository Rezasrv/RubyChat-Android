import {
  computeTargetDimensions,
  estimateDataUrlBytes,
  formatCompressionSavings,
  MAX_8K_EDGE_PX,
  shouldConvertToWebP,
  WEBP_QUALITY_8K,
} from './mediaOptimizationLogic';

export interface CompressedWebPResult {
  dataUrl: string;
  width: number;
  height: number;
  mimeType: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  optimizationLabel: string;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('خواندن فایل ناموفق بود.'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFileToWebP(
  file: File,
  options?: { maxEdge?: number; quality?: number }
): Promise<CompressedWebPResult> {
  const maxEdge = options?.maxEdge ?? MAX_8K_EDGE_PX;
  const quality = options?.quality ?? WEBP_QUALITY_8K;
  const rawDataUrl = await readFileAsDataUrl(file);
  const originalBytes = file.size || estimateDataUrlBytes(rawDataUrl);

  if (
    !shouldConvertToWebP(file.type) ||
    typeof document === 'undefined' ||
    typeof Image === 'undefined'
  ) {
    return {
      dataUrl: rawDataUrl,
      width: 0,
      height: 0,
      mimeType: file.type || 'image/webp',
      originalBytes,
      compressedBytes: originalBytes,
      savingsPercent: 0,
      optimizationLabel: 'کیفیت اصلی 8K',
    };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode error'));
      el.src = rawDataUrl;
    });

    const naturalW = img.naturalWidth || img.width || 1;
    const naturalH = img.naturalHeight || img.height || 1;
    const target = computeTargetDimensions(naturalW, naturalH, maxEdge);

    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('no 2d context');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, target.width, target.height);

    const webpDataUrl = canvas.toDataURL('image/webp', quality);
    const isWebpSupported = webpDataUrl.startsWith('data:image/webp');
    const chosenDataUrl = isWebpSupported ? webpDataUrl : rawDataUrl;
    const compressedBytes = estimateDataUrlBytes(chosenDataUrl);

    const finalDataUrl =
      compressedBytes <= originalBytes || target.resized ? chosenDataUrl : rawDataUrl;
    const finalBytes = Math.min(compressedBytes, originalBytes);
    const stats = formatCompressionSavings(originalBytes, finalBytes);

    return {
      dataUrl: finalDataUrl,
      width: target.width,
      height: target.height,
      mimeType: finalDataUrl.startsWith('data:image/webp') ? 'image/webp' : file.type,
      originalBytes,
      compressedBytes: estimateDataUrlBytes(finalDataUrl),
      savingsPercent: stats.percentSaved,
      optimizationLabel: stats.labelFa,
    };
  } catch {
    return {
      dataUrl: rawDataUrl,
      width: 0,
      height: 0,
      mimeType: file.type || 'image/jpeg',
      originalBytes,
      compressedBytes: originalBytes,
      savingsPercent: 0,
      optimizationLabel: 'کیفیت اصلی',
    };
  }
}

export async function uploadMediaFileToServer(
  file: Blob,
  mimeHint?: string
): Promise<string | null> {
  try {
    const contentType =
      (file.type && file.type.trim()) ||
      mimeHint ||
      'application/octet-stream';
    const res = await fetch('/api/media/raw', {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body: file,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; url?: string };
    if (data.ok && typeof data.url === 'string' && data.url.startsWith('/api/media/')) {
      return data.url;
    }
    return null;
  } catch {
    return null;
  }
}

export async function uploadMediaDataUrlToServer(
  dataUrl: string
): Promise<string> {
  if (dataUrl.startsWith('blob:')) {
    try {
      const blobRes = await fetch(dataUrl);
      if (blobRes.ok) {
        const blob = await blobRes.blob();
        const uploaded = await uploadMediaFileToServer(blob, blob.type);
        if (uploaded) return uploaded;
      }
    } catch {
      return dataUrl;
    }
    return dataUrl;
  }
  if (!dataUrl.startsWith('data:')) {
    return dataUrl;
  }
  try {
    const res = await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    });
    if (!res.ok) return dataUrl;
    const data = (await res.json()) as { ok?: boolean; url?: string };
    if (data.ok && typeof data.url === 'string' && data.url.startsWith('/api/media/')) {
      return data.url;
    }
    return dataUrl;
  } catch {
    return dataUrl;
  }
}

export async function extractVideoMetadataAndPoster(
  fileOrUrl: File | string
): Promise<{ posterUrl?: string; durationSec?: number }> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return {};
  }

  let objectUrlToRevoke: string | null = null;
  const videoSrc =
    typeof fileOrUrl === 'string'
      ? fileOrUrl
      : (() => {
          objectUrlToRevoke = URL.createObjectURL(fileOrUrl);
          return objectUrlToRevoke;
        })();

  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    let settled = false;
    const finish = (res: { posterUrl?: string; durationSec?: number }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      video.removeAttribute('src');
      video.load();
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
      resolve(res);
    };

    const timerId = window.setTimeout(() => finish({}), 2500);

    const captureFrame = () => {
      const durationSec =
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.max(1, Math.round(video.duration))
          : undefined;
      try {
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 360;
        const scale = Math.min(1, 640 / Math.max(vw, vh));
        const cw = Math.max(1, Math.round(vw * scale));
        const ch = Math.max(1, Math.round(vh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, cw, ch);
          const poster = canvas.toDataURL('image/webp', 0.8);
          finish({
            posterUrl: poster.startsWith('data:image/') ? poster : undefined,
            durationSec,
          });
          return;
        }
      } catch {
        // Ignore cross-origin / codec canvas errors
      }
      finish({ durationSec });
    };

    video.onloadedmetadata = () => {
      const targetTime =
        Number.isFinite(video.duration) && video.duration > 0.4
          ? Math.min(0.4, video.duration / 2)
          : 0;
      if (targetTime > 0) {
        video.onseeked = captureFrame;
        try {
          video.currentTime = targetTime;
        } catch {
          captureFrame();
        }
      } else {
        video.onloadeddata = captureFrame;
      }
    };

    video.onerror = () => finish({});
    video.src = videoSrc;
  });
}
