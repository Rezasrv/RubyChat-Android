import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampNonEmptyStr,
  clampStringArray,
  clampUrlForFirestore,
  sanitizeHandle,
  toFirestoreSafeId,
} from './firestoreSanitizer';

test('toFirestoreSafeId produces valid Firestore path segment IDs', () => {
  assert.equal(toFirestoreSafeId('../bad$id/here'), '___bad_id_here');
  assert.ok(/^[a-zA-Z0-9_-]{1,128}$/.test(toFirestoreSafeId('a'.repeat(200))));
  assert.ok(/^[a-zA-Z0-9_-]{1,128}$/.test(toFirestoreSafeId('!!!', 'msg')));
});

test('sanitizeHandle matches firestore.rules ^@[a-zA-Z0-9_.]+$ regex', () => {
  assert.equal(sanitizeHandle('Reza'), '@Reza');
  assert.equal(sanitizeHandle('@ali_reza 99!'), '@ali_reza_99_');
  assert.ok(/^@[a-zA-Z0-9_.]+$/.test(sanitizeHandle('سلام دنیا')));
});

test('clampUrlForFirestore blocks huge inline data URLs while preserving HTTP/media URLs', () => {
  assert.equal(clampUrlForFirestore('/api/media/med_123'), '/api/media/med_123');
  assert.equal(clampUrlForFirestore(`data:image/png;base64,${'A'.repeat(2000)}`), '');
});

test('clampStringArray & clampNonEmptyStr respect blueprint limits', () => {
  const tags = clampStringArray(
    Array.from({ length: 30 }, (_, i) => `#tag_${i}`),
    20,
    40
  );
  assert.equal(tags.length, 20);
  assert.equal(clampNonEmptyStr('', 80, 'کاربر'), 'کاربر');
});
