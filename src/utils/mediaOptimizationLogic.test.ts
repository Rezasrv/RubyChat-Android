import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOptimizedImageAttributes,
  computeTargetDimensions,
  estimateDataUrlBytes,
  formatCompressionSavings,
  MAX_8K_EDGE_PX,
  shouldConvertToWebP,
} from './mediaOptimizationLogic';

test('shouldConvertToWebP converts raster photos while preserving animated GIF and SVG', () => {
  assert.equal(shouldConvertToWebP('image/jpeg'), true);
  assert.equal(shouldConvertToWebP('image/png'), true);
  assert.equal(shouldConvertToWebP('image/webp'), true);
  assert.equal(shouldConvertToWebP('image/gif'), false);
  assert.equal(shouldConvertToWebP('image/svg+xml'), false);
  assert.equal(shouldConvertToWebP('video/mp4'), false);
});

test('computeTargetDimensions preserves up to 8K resolution and scales oversized images proportionally', () => {
  assert.equal(MAX_8K_EDGE_PX, 7680);
  const exact8k = computeTargetDimensions(7680, 4320);
  assert.deepEqual(exact8k, { width: 7680, height: 4320, resized: false });

  const oversized = computeTargetDimensions(15360, 8640);
  assert.deepEqual(oversized, { width: 7680, height: 4320, resized: true });
});

test('formatCompressionSavings and estimateDataUrlBytes calculate WebP compression telemetry accurately', () => {
  const sampleBase64 = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
  assert.ok(estimateDataUrlBytes(sampleBase64) > 20);

  const savings = formatCompressionSavings(1_000_000, 320_000);
  assert.equal(savings.percentSaved, 68);
  assert.ok(savings.labelFa.includes('WebP'));
  assert.ok(savings.labelFa.includes('8K'));
});

test('buildOptimizedImageAttributes defaults to lazy async loading', () => {
  assert.deepEqual(buildOptimizedImageAttributes(), {
    loading: 'lazy',
    decoding: 'async',
    fetchPriority: 'auto',
  });
  assert.deepEqual(buildOptimizedImageAttributes({ eager: true }), {
    loading: 'eager',
    decoding: 'async',
    fetchPriority: 'high',
  });
});
