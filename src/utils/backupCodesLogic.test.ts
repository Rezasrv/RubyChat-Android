import test from 'node:test';
import assert from 'node:assert/strict';
import {
  consumeBackupCode,
  formatBackupCodesForExport,
  generateBackupCodes,
  getRemainingBackupCodesCount,
} from './backupCodesLogic';

test('backupCodesLogic generates unique codes and marks consumed code as used once only', () => {
  const codes = generateBackupCodes(8);
  assert.equal(codes.length, 8);
  assert.equal(getRemainingBackupCodesCount(codes), 8);
  assert.ok(codes[0].code.startsWith('RB-'));

  // Accepts lowercase and missing hyphens
  const compact = codes[2].code.toLowerCase().replace(/-/g, '');
  const firstUse = consumeBackupCode(codes, compact, '۱۴:۳۰');
  assert.equal(firstUse.valid, true);
  assert.equal(firstUse.matchedCode, codes[2].code);
  assert.equal(getRemainingBackupCodesCount(firstUse.nextCodes), 7);

  // Re-using the same code must fail
  const secondUse = consumeBackupCode(firstUse.nextCodes, codes[2].code);
  assert.equal(secondUse.valid, false);

  const exported = formatBackupCodesForExport('@arash_mohammadi', firstUse.nextCodes);
  assert.ok(exported.includes('@arash_mohammadi'));
  assert.ok(exported.includes('استفاده‌شده'));
});
