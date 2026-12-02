import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  buildProjectZipBuffer,
  buildZipArchive,
  collectAllProjectFiles,
  computeCrc32,
} from './sourceBundle';

const ROOT_DIR = path.resolve(process.cwd());

test('collectAllProjectFiles gathers root configs, all src subfolders, and public icons', () => {
  const files = collectAllProjectFiles(ROOT_DIR, { includeTests: true });
  const paths = files.map((f) => f.relativePath);
  assert.ok(paths.includes('server.ts'), 'Expected server.ts in collected files');
  assert.ok(paths.includes('index.html'), 'Expected index.html in collected files');
  assert.ok(paths.includes('package.json'), 'Expected package.json in collected files');
  assert.ok(paths.includes('vite.config.ts'), 'Expected vite.config.ts in collected files');
  assert.ok(paths.includes('firestore.rules'), 'Expected firestore.rules in collected files');
  assert.ok(paths.includes('src/App.tsx'), 'Expected src/App.tsx in collected files');
  assert.ok(
    paths.some((p) => p.startsWith('src/components/')),
    'Expected src/components/* in collected files'
  );
  assert.ok(
    paths.some((p) => p.startsWith('src/utils/')),
    'Expected src/utils/* in collected files'
  );
  assert.ok(
    paths.some((p) => p.startsWith('src/assets/images/')),
    'Expected src/assets/images/* in collected files'
  );
  assert.ok(paths.includes('public/icon.svg'), 'Expected public/icon.svg in collected files');
  assert.ok(
    !paths.some((p) => p.startsWith('public/assets/aistudio/')),
    'Chat attachment cache should be excluded'
  );
});

test('computeCrc32 and buildZipArchive produce valid PKZIP archive readable by inflateRawSync', () => {
  const sampleText = 'سلام روبی‌چت — RubiChat ZIP test payload repeating repeating repeating';
  const raw = Buffer.from(sampleText, 'utf8');
  assert.equal(computeCrc32(Buffer.from('123456789', 'utf8')), 0xcbf43926);

  const zipBuf = buildZipArchive([{ name: 'hello.txt', data: raw }]);
  assert.equal(zipBuf.readUInt32LE(0), 0x04034b50);
  const eocdOffset = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(eocdOffset > 0);
  assert.equal(zipBuf.readUInt16LE(eocdOffset + 8), 1);

  const method = zipBuf.readUInt16LE(8);
  const compressedSize = zipBuf.readUInt32LE(18);
  const nameLen = zipBuf.readUInt16LE(26);
  const dataStart = 30 + nameLen;
  const payload = zipBuf.subarray(dataStart, dataStart + compressedSize);
  const extracted = method === 8 ? zlib.inflateRawSync(payload) : payload;
  assert.equal(extracted.toString('utf8'), sampleText);
});

test('buildProjectZipBuffer packages project folders cleanly without APK guides or TXT bundle', () => {
  const zipBuf = buildProjectZipBuffer(ROOT_DIR);
  assert.ok(zipBuf.length > 500_000);
  assert.equal(zipBuf.readUInt32LE(0), 0x04034b50);
  const eocdOffset = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(eocdOffset > 0);
  assert.ok(zipBuf.includes(Buffer.from('src/App.tsx', 'utf8')));
  assert.ok(zipBuf.includes(Buffer.from('server.ts', 'utf8')));
  assert.ok(!zipBuf.includes(Buffer.from('rubichat-all-code.txt', 'utf8')));
  assert.ok(!zipBuf.includes(Buffer.from('capacitor.config.json', 'utf8')));
  assert.ok(!zipBuf.includes(Buffer.from('INSTALL_AND_APK_BUILD_GUIDE.txt', 'utf8')));
});
