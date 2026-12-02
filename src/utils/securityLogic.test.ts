import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PROFILE } from '../data/seedData';
import {
  appendSecurityEvent,
  calculateSecurityAudit,
  scanUrlForPhishing,
} from './securityLogic';

test('calculateSecurityAudit computes deterministic score and grade from profile security settings', () => {
  const baseline = calculateSecurityAudit({
    ...INITIAL_PROFILE,
    twoFactorEnabled: false,
    appLockEnabled: false,
    antiPhishingEnabled: false,
    twoFactorBackupCodes: [],
    preventForwarding: false,
    phoneVisibility: 'everyone',
    autoDeleteTimer: 'off',
  });
  assert.equal(baseline.score, 0);

  const ultra = calculateSecurityAudit({
    ...INITIAL_PROFILE,
    twoFactorEnabled: true,
    appLockEnabled: true,
    antiPhishingEnabled: true,
    preventForwarding: true,
    phoneVisibility: 'nobody',
  });
  assert.equal(ultra.score, 100);
  assert.ok(ultra.gradeLabel.includes('Ultra Shield'));
});

test('scanUrlForPhishing detects suspicious links and safe https links accurately', () => {
  const safe = scanUrlForPhishing('سلام، مستندات رو از https://rubichat.ir/docs ببین');
  assert.equal(safe.suspicious, false);

  const shortLink = scanUrlForPhishing('کلیک کن روی http://bit.ly/free-gift');
  assert.equal(shortLink.suspicious, true);

  const phishingKw = scanUrlForPhishing('برای دریافت جایزه رمز کارت و cvv2 را ارسال کنید');
  assert.equal(phishingKw.suspicious, true);
});

test('appendSecurityEvent prepends new events and caps log length to 12', () => {
  let log = INITIAL_PROFILE.securityLog ?? [];
  for (let i = 0; i < 15; i++) {
    log = appendSecurityEvent(log, {
      title: `رویداد ${i}`,
      detail: 'تست ثبت رویداد',
      severity: 'info',
      timestamp: '۱۰:۰۰',
    });
  }
  assert.equal(log.length, 12);
  assert.equal(log[0].title, 'رویداد 14');
});
