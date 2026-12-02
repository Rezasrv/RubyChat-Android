import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAllUrls,
  extractFirstUrl,
  resolveLinkPreview,
  splitTextWithLinks,
} from './linkPreviewLogic';

test('linkPreviewLogic extracts URLs and builds site title, description, and featured image', () => {
  const msg = 'سلام ببین این لینک https://github.com/facebook/react خیلی مفیده!';
  const first = extractFirstUrl(msg);
  assert.equal(first, 'https://github.com/facebook/react');
  assert.equal(extractAllUrls(msg).length, 1);

  const preview = resolveLinkPreview(first!);
  assert.ok(preview);
  assert.equal(preview.domain, 'github.com');
  assert.equal(preview.siteName, 'GitHub');
  assert.ok(preview.title.includes('گیت‌هاب'));
  assert.ok(preview.description.length > 10);
  assert.ok(preview.accentGradient);
});

test('splitTextWithLinks preserves plain Persian text and highlights clickable URL segments', () => {
  const parts = splitTextWithLinks('آدرس وب‌سایت www.rubichat.ir/join/devs_ir را بررسی کن.');
  const urlParts = parts.filter((p) => p.isUrl);
  assert.equal(urlParts.length, 1);
  assert.equal(urlParts[0].href, 'https://www.rubichat.ir/join/devs_ir');
});
