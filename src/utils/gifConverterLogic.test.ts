import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeRgbaFramesToGifBytes,
  encodeRgbaFramesToGifDataUrl,
  quantizeRgbToIndex,
} from './gifConverterLogic';

test('gifConverterLogic builds valid multi-frame animated GIF89a binary and data URL', () => {
  const width = 16;
  const height = 12;
  const createSolidFrame = (r: number, g: number, b: number) => {
    const arr = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i += 1) {
      arr[i * 4] = r;
      arr[i * 4 + 1] = g;
      arr[i * 4 + 2] = b;
      arr[i * 4 + 3] = 255;
    }
    return arr;
  };

  const frames = [
    createSolidFrame(240, 80, 90),
    createSolidFrame(20, 180, 210),
    createSolidFrame(245, 200, 40),
  ];

  const bytes = encodeRgbaFramesToGifBytes(frames, width, height, 14);
  const header = String.fromCharCode(...bytes.subarray(0, 6));
  assert.equal(header, 'GIF89a');
  assert.equal(bytes[bytes.length - 1], 0x3b);

  // Verify NETSCAPE2.0 looping block and 3 Image Descriptor frames (0x2C)
  const ascii = Buffer.from(bytes).toString('latin1');
  assert.ok(ascii.includes('NETSCAPE2.0'));

  let descriptorCount = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    if (bytes[i] === 0x2c && bytes[i + 5] === width && bytes[i + 7] === height) {
      descriptorCount += 1;
    }
  }
  assert.equal(descriptorCount, 3);

  const dataUrl = encodeRgbaFramesToGifDataUrl(frames, width, height, 14);
  assert.ok(dataUrl.startsWith('data:image/gif;base64,'));
  assert.ok(quantizeRgbToIndex(255, 255, 255) >= 216);
});
