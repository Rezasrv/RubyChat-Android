import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ARCHIVE_LOCK_CONFIG,
  validateArchivePattern,
  validateArchivePin,
  verifyAppLockCredentials,
  verifyArchiveLockPattern,
  verifyArchiveLockPin,
} from './archiveLockLogic';

test('archiveLockLogic validates and verifies numeric PIN and 3x3 pattern', () => {
  assert.equal(validateArchivePin('123').ok, false);
  assert.equal(validateArchivePin('abcd').ok, false);
  assert.equal(validateArchivePin('2580').ok, true);

  assert.equal(validateArchivePattern([0, 1, 2]).ok, false);
  assert.equal(validateArchivePattern([0, 1, 1, 2]).ok, false);
  assert.equal(validateArchivePattern([0, 1, 2, 5, 8]).ok, true);

  const lockedConfig = { ...DEFAULT_ARCHIVE_LOCK_CONFIG, enabled: true };
  assert.equal(verifyArchiveLockPin(lockedConfig, '2580'), true);
  assert.equal(verifyArchiveLockPin(lockedConfig, '9999'), false);
  assert.equal(verifyArchiveLockPattern(lockedConfig, [0, 1, 2, 5, 8]), true);
  assert.equal(verifyArchiveLockPattern(lockedConfig, [0, 4, 8, 7]), false);
});

test('verifyAppLockCredentials verifies PIN, Pattern, and Biometric modes cleanly', () => {
  assert.equal(
    verifyAppLockCredentials(
      { appLockEnabled: true, appLockMode: 'pin', appLockPin: '4321' },
      { pin: '4321' }
    ),
    true
  );
  assert.equal(
    verifyAppLockCredentials(
      { appLockEnabled: true, appLockMode: 'pattern', appLockPattern: [0, 4, 8, 7] },
      { pattern: [0, 4, 8, 7] }
    ),
    true
  );
  assert.equal(
    verifyAppLockCredentials(
      { appLockEnabled: true, appLockMode: 'pattern', appLockPattern: [0, 4, 8, 7] },
      { pattern: [0, 1, 2, 5] }
    ),
    false
  );
  assert.equal(
    verifyAppLockCredentials(
      { appLockEnabled: true, appLockMode: 'biometric', appLockPin: '1234' },
      { biometricVerified: true }
    ),
    true
  );
});

