import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PROFILE } from '../data/seedData';
import type { AppAccount, Chat, WalletTransaction } from '../types/rubika';
import {
  cancelPremiumSubscription,
  canTogglePinChat,
  formatPersianDateTimeParts,
  formatPremiumRemainingDays,
  FREE_PIN_LIMIT,
  getVoiceTranscript,
  LATEST_APP_VERSION,
  normalizePremiumBadgeIcon,
  PREMIUM_BADGE_OPTIONS,
  PREMIUM_FEATURES,
  PREMIUM_PIN_LIMIT,
  purchasePremiumSubscription,
  resolveVoiceTranscriptAndTranslation,
  sanitizePremiumExpiry,
} from './premiumLogic';
import { evaluatePasswordStrength, loginExistingAccount } from './moderationLogic';

const SAMPLE_WALLET_BALANCE = 1_500_000;
const SAMPLE_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-fixture-1',
    title: 'شارژ کیف پول',
    subtitle: 'واریز مستقیم بانکی',
    amount: 1_500_000,
    createdAt: '۱۴۰۴/۰۱/۱۰',
    category: 'topup',
  },
];
const SAMPLE_ACCOUNTS: AppAccount[] = [
  {
    id: 'acc-fixture-1',
    name: 'آرش محمدی',
    username: '@arash_mohammadi',
    phone: '09123456789',
    password: 'password123',
    twoFactorEnabled: true,
    twoFactorPin: '1234',
    avatarInitials: 'آم',
    avatarBg: 'bg-slate-900',
    followersCount: 120,
    followingCount: 40,
    isPrivateRubino: false,
    disableIncomingMessages: false,
    bio: 'حساب نمونه تست',
  },
];
const SAMPLE_CHATS: Chat[] = Array.from({ length: FREE_PIN_LIMIT + 2 }, (_, idx) => ({
  id: `chat-fixture-${idx + 1}`,
  title: `گفتگوی ${idx + 1}`,
  kind: 'direct',
  peerUsername: `@user_${idx + 1}`,
  avatarInitials: 'گ',
  avatarBg: 'bg-slate-800',
  isPinned: false,
  isMuted: false,
  unreadCount: 0,
  messages: [],
}));

describe('premiumLogic', () => {
  it('provides only blue_tick and emerald_tick badges and version 8.0.0', () => {
    assert.ok(PREMIUM_FEATURES.length >= 19);
    assert.equal(PREMIUM_BADGE_OPTIONS.length, 2);
    const ids = PREMIUM_BADGE_OPTIONS.map((b) => b.id);
    assert.deepEqual(ids, ['blue_tick', 'emerald_tick']);
    assert.equal(normalizePremiumBadgeIcon('emerald_tick'), 'emerald_tick');
    assert.equal(normalizePremiumBadgeIcon('gold_tick'), 'blue_tick');
    assert.equal(LATEST_APP_VERSION, '8.0.0');
  });

  it('purchases a monthly premium subscription from RubiPay wallet and records date/time ledger', () => {
    const now = 1_750_000_000_000;
    const res = purchasePremiumSubscription({
      currentBalance: SAMPLE_WALLET_BALANCE,
      currentTransactions: SAMPLE_TRANSACTIONS,
      profile: INITIAL_PROFILE,
      planId: 'monthly',
      badgeIcon: 'blue_tick',
      nowMs: now,
    });

    assert.equal(res.ok, true);
    assert.equal(res.balance, SAMPLE_WALLET_BALANCE - 99_000);
    assert.equal(res.transactions[0]?.category, 'premium');
    assert.equal(res.transactions[0]?.amount, -99_000);
    assert.equal(res.nextProfile.isPremium, true);
    assert.equal(res.nextProfile.premiumPlan, 'monthly');
    assert.equal(res.nextProfile.premiumBadgeIcon, 'blue_tick');
    assert.equal(res.nextProfile.premiumPurchasedAt, now);
    assert.equal(res.nextProfile.premiumExpiresAt, now + 30 * 24 * 60 * 60 * 1000);

    const history = res.nextProfile.subscriptionHistory ?? [];
    assert.equal(history.length, 1);
    assert.equal(history[0]?.action, 'activate');
    assert.equal(history[0]?.amountToman, 99_000);
    assert.ok(history[0]?.dateLabel.length > 0);
    assert.ok(history[0]?.timeLabel.length > 0);
    assert.ok((history[0]?.expiresDateLabel ?? '').length > 0);
  });

  it('rejects purchase when wallet balance is insufficient without mutating balance or profile', () => {
    const res = purchasePremiumSubscription({
      currentBalance: 50_000,
      currentTransactions: SAMPLE_TRANSACTIONS,
      profile: INITIAL_PROFILE,
      planId: 'annual',
    });

    assert.equal(res.ok, false);
    assert.ok(res.error && res.error.includes('موجودی'));
    assert.equal(res.balance, 50_000);
    assert.equal(res.transactions.length, SAMPLE_TRANSACTIONS.length);
    assert.equal(Boolean(res.nextProfile.isPremium), false);
  });

  it('extends expiration and appends renewal entry when renewing while already premium', () => {
    const now = 1_750_000_000_000;
    const first = purchasePremiumSubscription({
      currentBalance: 2_000_000,
      currentTransactions: [],
      profile: INITIAL_PROFILE,
      planId: 'monthly',
      nowMs: now,
    });
    const second = purchasePremiumSubscription({
      currentBalance: first.balance,
      currentTransactions: first.transactions,
      profile: first.nextProfile,
      planId: 'quarterly',
      badgeIcon: 'emerald_tick',
      nowMs: now + 1000,
    });

    assert.equal(second.ok, true);
    assert.equal(second.nextProfile.premiumPlan, 'quarterly');
    assert.equal(second.nextProfile.premiumBadgeIcon, 'emerald_tick');
    assert.equal(
      second.nextProfile.premiumExpiresAt,
      now + (30 + 90) * 24 * 60 * 60 * 1000
    );
    assert.equal(second.nextProfile.subscriptionHistory?.length, 2);
    assert.equal(second.nextProfile.subscriptionHistory?.[0]?.action, 'renew');
  });

  it('cancels active premium subscription cleanly and logs cancellation in history', () => {
    const now = 1_750_000_000_000;
    const active = purchasePremiumSubscription({
      currentBalance: 1_000_000,
      currentTransactions: [],
      profile: INITIAL_PROFILE,
      planId: 'monthly',
      nowMs: now,
    }).nextProfile;

    const cancelled = cancelPremiumSubscription(active, now + 5000);
    assert.equal(cancelled.isPremium, false);
    assert.equal(cancelled.premiumPlan, undefined);
    assert.equal(cancelled.premiumExpiresAt, undefined);
    assert.equal(cancelled.subscriptionHistory?.length, 2);
    assert.equal(cancelled.subscriptionHistory?.[0]?.action, 'cancel');
  });

  it('enforces FREE_PIN_LIMIT for non-premium users and allows up to PREMIUM_PIN_LIMIT for premium users', () => {
    const baseChats = SAMPLE_CHATS.map((c, idx) => ({
      ...c,
      isPinned: idx < FREE_PIN_LIMIT,
    }));
    const unpinnedChat = baseChats[FREE_PIN_LIMIT];
    assert.ok(unpinnedChat);

    const blocked = canTogglePinChat(baseChats, unpinnedChat.id, false);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.maxPinned, FREE_PIN_LIMIT);
    assert.ok(blocked.error && blocked.error.includes('پرمیوم'));

    const unpinAllowed = canTogglePinChat(baseChats, baseChats[0].id, false);
    assert.equal(unpinAllowed.allowed, true);

    const premiumAllowed = canTogglePinChat(baseChats, unpinnedChat.id, true);
    assert.equal(premiumAllowed.allowed, true);
    assert.equal(premiumAllowed.maxPinned, PREMIUM_PIN_LIMIT);
  });

  it('formats Persian date/time parts, remaining days, and realistic voice transcripts', () => {
    const now = 1_750_000_000_000;
    const parts = formatPersianDateTimeParts(now);
    assert.ok(parts.dateLabel.length >= 6);
    assert.ok(parts.timeLabel.includes(':'));

    assert.equal(
      formatPremiumRemainingDays(now + 12 * 24 * 60 * 60 * 1000, now),
      '12 روز باقی‌مانده'
    );
    assert.equal(formatPremiumRemainingDays(now - 1000, now), 'منقضی شده');

    const saraTranscript = getVoiceTranscript({
      id: 'm-sara-4',
      voiceDurationSec: 14,
      isMe: false,
    });
    assert.ok(saraTranscript.includes('فایل‌های نهایی'));
  });

  it('validates loginExistingAccount by username or phone and evaluates password strength', () => {
    const okByUser = loginExistingAccount(SAMPLE_ACCOUNTS, '@arash_mohammadi', 'password123');
    assert.equal(okByUser.ok, true);
    assert.equal(okByUser.requires2FA, true);

    const okByPhone = loginExistingAccount(SAMPLE_ACCOUNTS, '09123456789', 'password123');
    assert.equal(okByPhone.ok, true);

    const badPass = loginExistingAccount(SAMPLE_ACCOUNTS, '@arash_mohammadi', 'wrong');
    assert.equal(badPass.ok, false);

    assert.equal(evaluatePasswordStrength('12345').score, 1);
    assert.equal(evaluatePasswordStrength('abc12345').score, 2);
    assert.equal(evaluatePasswordStrength('RubiChat@2026!').score, 3);
  });

  it('sanitizes absurdly distant premiumExpiresAt timestamps back to realistic plan duration', () => {
    const now = 1_750_000_000_000;
    const inflated = sanitizePremiumExpiry(
      {
        ...INITIAL_PROFILE,
        isPremium: true,
        premiumPlan: 'quarterly',
        premiumExpiresAt: now + 5400 * 24 * 60 * 60 * 1000,
      },
      now
    );
    assert.equal(formatPremiumRemainingDays(inflated.premiumExpiresAt, now), '90 روز باقی‌مانده');
  });

  it('applies owner-configured dynamic premium prices and resolves voice transcript + translation', () => {
    const customConfig = {
      plans: {
        monthly: { priceToman: 120_000, tagline: 'طرح ویژه مالک' },
        quarterly: { priceToman: 300_000, discountBadge: '۲۰٪ تخفیف' },
        annual: { priceToman: 950_000 },
      },
      freePinLimit: 4,
      premiumPinLimit: 12,
    };

    const res = purchasePremiumSubscription({
      currentBalance: 500_000,
      currentTransactions: [],
      profile: INITIAL_PROFILE,
      planId: 'monthly',
      premiumConfig: customConfig,
    });
    assert.equal(res.ok, true);
    assert.equal(res.balance, 380_000);
    assert.equal(res.plan.priceToman, 120_000);

    const resolved = resolveVoiceTranscriptAndTranslation({
      id: 'm-custom-voice',
      voiceDurationSec: 8,
      isMe: true,
      voiceTranscript: 'سلام، فایل طراحی را ارسال کردم',
    });
    assert.equal(resolved.transcript, 'سلام، فایل طراحی را ارسال کردم');
    assert.ok(resolved.translation.includes('Hello'));
  });
});
