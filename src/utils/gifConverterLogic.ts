/**
 * Pure TypeScript Animated GIF89a Encoder & Video-to-GIF Converter
 * Produces real looping animated GIFs (`image/gif`) from RGBA pixel buffers or browser video files.
 */

export interface GifConversionResult {
  dataUrl: string;
  width: number;
  height: number;
  frameCount: number;
  durationSec: number;
  sizeBytes: number;
}

const PALETTE_LEVELS = [0, 51, 102, 153, 204, 255];

/**
 * 256-color Global Color Table:
 * - 0..215: 6×6×6 uniform RGB color cube
 * - 216..255: 40 grayscale shades for smooth skin/sky gradients
 */
export function buildGlobalColorTable(): Uint8Array {
  const table = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r += 1) {
    for (let g = 0; g < 6; g += 1) {
      for (let b = 0; b < 6; b += 1) {
        table[idx * 3] = PALETTE_LEVELS[r];
        table[idx * 3 + 1] = PALETTE_LEVELS[g];
        table[idx * 3 + 2] = PALETTE_LEVELS[b];
        idx += 1;
      }
    }
  }
  for (let i = 0; i < 40; i += 1) {
    const gray = Math.round((i / 39) * 255);
    table[idx * 3] = gray;
    table[idx * 3 + 1] = gray;
    table[idx * 3 + 2] = gray;
    idx += 1;
  }
  return table;
}

export function quantizeRgbToIndex(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min <= 10) {
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    return 216 + Math.min(39, Math.max(0, Math.round((lum / 255) * 39)));
  }
  const ri = Math.min(5, Math.max(0, Math.round(r / 51)));
  const gi = Math.min(5, Math.max(0, Math.round(g / 51)));
  const bi = Math.min(5, Math.max(0, Math.round(b / 51)));
  return ri * 36 + gi * 6 + bi;
}

export function rgbaToIndexedPixels(rgba: Uint8ClampedArray | Uint8Array): Uint8Array {
  const pixelCount = Math.floor(rgba.length / 4);
  const indexed = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i += 1) {
    const base = i * 4;
    indexed[i] = quantizeRgbToIndex(rgba[base], rgba[base + 1], rgba[base + 2]);
  }
  return indexed;
}

function lzwEncodeGif8(indexedPixels: Uint8Array): number[] {
  const minCodeSize = 8;
  const clearCode = 1 << minCodeSize; // 256
  const eoiCode = clearCode + 1; // 257

  const outBytes: number[] = [];
  let curByte = 0;
  let curBits = 0;

  const writeBits = (code: number, bitWidth: number) => {
    curByte |= (code & ((1 << bitWidth) - 1)) << curBits;
    curBits += bitWidth;
    while (curBits >= 8) {
      outBytes.push(curByte & 0xff);
      curByte >>= 8;
      curBits -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<string, number>();

  const resetDict = () => {
    dict = new Map<string, number>();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  writeBits(clearCode, codeSize);
  if (indexedPixels.length === 0) {
    writeBits(eoiCode, codeSize);
    if (curBits > 0) outBytes.push(curByte & 0xff);
    return outBytes;
  }

  let prefix = String(indexedPixels[0]);
  let prefixCode = indexedPixels[0];

  for (let i = 1; i < indexedPixels.length; i += 1) {
    const k = indexedPixels[i];
    const combined = `${prefix},${k}`;
    const found = dict.get(combined);
    if (found !== undefined) {
      prefix = combined;
      prefixCode = found;
    } else {
      writeBits(prefixCode, codeSize);
      if (nextCode < 4096) {
        dict.set(combined, nextCode);
        nextCode += 1;
        if (nextCode > 1 << codeSize && codeSize < 12) {
          codeSize += 1;
        }
      } else {
        writeBits(clearCode, codeSize);
        resetDict();
      }
      prefix = String(k);
      prefixCode = k;
    }
  }

  writeBits(prefixCode, codeSize);
  writeBits(eoiCode, codeSize);
  if (curBits > 0) outBytes.push(curByte & 0xff);
  return outBytes;
}

export function encodeRgbaFramesToGifBytes(
  frames: Array<Uint8ClampedArray | Uint8Array>,
  width: number,
  height: number,
  delayCentiseconds = 12
): Uint8Array {
  if (!frames.length || width <= 0 || height <= 0) {
    throw new Error('حداقل یک فریم معتبر برای تبدیل به گیف لازم است.');
  }

  const clampedW = Math.min(65535, Math.max(1, Math.round(width)));
  const clampedH = Math.min(65535, Math.max(1, Math.round(height)));
  const delay = Math.min(65535, Math.max(2, Math.round(delayCentiseconds)));

  const bytes: number[] = [];
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i += 1) bytes.push(s.charCodeAt(i));
  };
  const push16 = (val: number) => {
    bytes.push(val & 0xff, (val >> 8) & 0xff);
  };

  // Header: GIF89a
  pushStr('GIF89a');

  // Logical Screen Descriptor
  push16(clampedW);
  push16(clampedH);
  // Global Color Table Flag (1), Color Res (7), Sort (0), Size of GCT (7 => 2^(7+1)=256)
  bytes.push(0xf7);
  bytes.push(0x00); // Background color index
  bytes.push(0x00); // Pixel aspect ratio

  // Global Color Table (256 * 3 bytes)
  const gct = buildGlobalColorTable();
  for (let i = 0; i < gct.length; i += 1) bytes.push(gct[i]);

  // Netscape 2.0 Application Extension for infinite looping
  bytes.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (const frame of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04);
    bytes.push(0x04); // Disposal method 1 (do not dispose)
    push16(delay);
    bytes.push(0x00); // Transparent index
    bytes.push(0x00); // Block terminator

    // Image Descriptor
    bytes.push(0x2c);
    push16(0); // left
    push16(0); // top
    push16(clampedW);
    push16(clampedH);
    bytes.push(0x00); // No local color table

    // Image Data
    bytes.push(0x08); // LZW minimum code size = 8
    const indexed = rgbaToIndexedPixels(frame);
    const lzw = lzwEncodeGif8(indexed);
    for (let offset = 0; offset < lzw.length; offset += 255) {
      const chunkLen = Math.min(255, lzw.length - offset);
      bytes.push(chunkLen);
      for (let j = 0; j < chunkLen; j += 1) {
        bytes.push(lzw[offset + j]);
      }
    }
    bytes.push(0x00); // End of image data sub-blocks
  }

  // GIF Trailer
  bytes.push(0x3b);
  return new Uint8Array(bytes);
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function encodeRgbaFramesToGifDataUrl(
  frames: Array<Uint8ClampedArray | Uint8Array>,
  width: number,
  height: number,
  delayCentiseconds = 12
): string {
  const bytes = encodeRgbaFramesToGifBytes(frames, width, height, delayCentiseconds);
  return `data:image/gif;base64,${uint8ToBase64(bytes)}`;
}

/**
 * Decodes frames from a local browser video File onto an offscreen canvas and encodes a looping GIF89a.
 */
export async function convertVideoFileToGif(
  file: File,
  options: { maxWidth?: number; maxFrames?: number; maxDurationSec?: number } = {}
): Promise<GifConversionResult> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('تبدیل ویدیو به گیف فقط در مرورگر امکان‌پذیر است.');
  }

  const maxWidth = options.maxWidth ?? 200;
  const maxFrames = options.maxFrames ?? 12;
  const maxDurationSec = options.maxDurationSec ?? 4.0;

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('بارگذاری ویدیو بیش از حد طول کشید.')), 12000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('خواندن فایل ویدیویی ناموفق بود.'));
      };
    });

    const rawDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 2.0;
    const clipDuration = Math.min(rawDuration, maxDurationSec);
    const frameCount = Math.max(4, Math.min(maxFrames, Math.round(clipDuration * 3.5)));

    const srcW = Math.max(1, video.videoWidth || 320);
    const srcH = Math.max(1, video.videoHeight || 240);
    const targetW = Math.min(maxWidth, srcW);
    const targetH = Math.max(1, Math.round((srcH / srcW) * targetW));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('دسترسی به بوم پردازش تصویر ممکن نشد.');
    }

    const frames: Uint8ClampedArray[] = [];
    for (let i = 0; i < frameCount; i += 1) {
      const seekSec = Math.min(Math.max(0.02, rawDuration - 0.05), (i / frameCount) * clipDuration);
      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        const t = window.setTimeout(finish, 900);
        video.onseeked = () => {
          window.clearTimeout(t);
          finish();
        };
        try {
          video.currentTime = seekSec;
        } catch {
          window.clearTimeout(t);
          finish();
        }
      });

      ctx.drawImage(video, 0, 0, targetW, targetH);
      const imgData = ctx.getImageData(0, 0, targetW, targetH);
      frames.push(imgData.data);
    }

    const delayCs = Math.max(8, Math.round((clipDuration / frames.length) * 100));
    const gifBytes = encodeRgbaFramesToGifBytes(frames, targetW, targetH, delayCs);
    const dataUrl = `data:image/gif;base64,${uint8ToBase64(gifBytes)}`;

    return {
      dataUrl,
      width: targetW,
      height: targetH,
      frameCount: frames.length,
      durationSec: Math.round(clipDuration * 10) / 10,
      sizeBytes: gifBytes.length,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
