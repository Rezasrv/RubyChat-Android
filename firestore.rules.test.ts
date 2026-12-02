import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

interface MockAuth {
  uid: string;
  email: string;
  emailVerified: boolean;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function isAdminAuth(auth: MockAuth | null): boolean {
  return Boolean(auth && auth.emailVerified && auth.email === 'reza.tavassoli45gh@gmail.com');
}

function evaluateDirtyPayload(
  scenario:
    | 'unverified_admin_spoof'
    | 'shadow_field_injection'
    | 'identity_spoof_post'
    | 'orphaned_message'
    | 'revoked_member_message'
    | 'pii_scrape'
    | 'id_poisoning'
    | 'value_poisoning'
    | 'timestamp_forgery'
    | 'immortal_field_tamper'
    | 'moderation_status_bypass'
    | 'unbounded_array',
  auth: MockAuth,
  payload: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  switch (scenario) {
    case 'unverified_admin_spoof':
      return isAdminAuth(auth) ? 'ALLOW' : 'PERMISSION_DENIED';
    case 'shadow_field_injection': {
      const allowed = new Set([
        'uid',
        'name',
        'username',
        'avatarInitials',
        'avatarBg',
        'isOnline',
        'isPublicProfile',
        'createdAt',
        'updatedAt',
      ]);
      const hasShadow = Object.keys(payload).some((k) => !allowed.has(k));
      return hasShadow ? 'PERMISSION_DENIED' : 'ALLOW';
    }
    case 'identity_spoof_post':
      return payload.authorUid === auth.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    case 'orphaned_message':
      return payload.parentChatExists === true ? 'ALLOW' : 'PERMISSION_DENIED';
    case 'revoked_member_message': {
      const members = Array.isArray(payload.parentMemberUids) ? payload.parentMemberUids : [];
      return members.includes(auth.uid) || payload.parentAccessLevel === 'public'
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    }
    case 'pii_scrape':
      return payload.targetUid === auth.uid || isAdminAuth(auth) ? 'ALLOW' : 'PERMISSION_DENIED';
    case 'id_poisoning':
      return typeof payload.docId === 'string' && VALID_ID_RE.test(payload.docId)
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    case 'value_poisoning':
      return typeof payload.text === 'string' && payload.text.length <= 4000
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    case 'timestamp_forgery':
      return payload.createdAt === payload.serverRequestTime ? 'ALLOW' : 'PERMISSION_DENIED';
    case 'immortal_field_tamper':
      return payload.nextAuthorUid === payload.prevAuthorUid &&
        payload.nextCreatedAt === payload.prevCreatedAt
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    case 'moderation_status_bypass':
      return isAdminAuth(auth) && payload.prevStatus === 'pending'
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    case 'unbounded_array':
      return Array.isArray(payload.memberUids) && payload.memberUids.length <= 50
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
  }
}

test('Dirty Dozen security payloads all return PERMISSION_DENIED', () => {
  const normalUser: MockAuth = {
    uid: 'user_1',
    email: 'user1@example.com',
    emailVerified: true,
  };
  const spoofAdmin: MockAuth = {
    uid: 'attacker_1',
    email: 'reza.tavassoli45gh@gmail.com',
    emailVerified: false,
  };

  assert.equal(evaluateDirtyPayload('unverified_admin_spoof', spoofAdmin, {}), 'PERMISSION_DENIED');
  assert.equal(
    evaluateDirtyPayload('shadow_field_injection', normalUser, {
      uid: 'user_1',
      name: 'Ali',
      isAdmin: true,
      walletBalance: 9999999,
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('identity_spoof_post', normalUser, { authorUid: 'victim_user' }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('orphaned_message', normalUser, { parentChatExists: false }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('revoked_member_message', normalUser, {
      parentAccessLevel: 'private',
      parentMemberUids: ['owner_uid'],
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('pii_scrape', normalUser, { targetUid: 'victim_user' }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('id_poisoning', normalUser, { docId: '../etc/passwd' }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('value_poisoning', normalUser, { text: 'x'.repeat(5000) }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('timestamp_forgery', normalUser, {
      createdAt: '2020-01-01T00:00:00Z',
      serverRequestTime: '2026-11-22T09:55:00Z',
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('immortal_field_tamper', normalUser, {
      prevAuthorUid: 'user_1',
      nextAuthorUid: 'user_2',
      prevCreatedAt: 100,
      nextCreatedAt: 100,
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('moderation_status_bypass', normalUser, {
      prevStatus: 'pending',
      nextStatus: 'banned_24h',
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyPayload('unbounded_array', normalUser, {
      memberUids: Array.from({ length: 60 }, (_, i) => `u_${i}`),
    }),
    'PERMISSION_DENIED'
  );
});

test('Final firestore.rules enforces Eight Pillars structurally', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  assert.ok(fs.existsSync(rulesPath), 'firestore.rules must exist');
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**} {\n      allow read, write: if false;\n    }'));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes("request.auth.token.email == 'reza.tavassoli45gh@gmail.com'"));
  assert.ok(rules.includes('function isValidId(id)'));
  assert.ok(rules.includes('affectedKeys().hasOnly('));
  assert.ok(rules.includes('request.time'));
  assert.ok(rules.includes('existsAfter('));
  assert.ok(rules.includes("data.mediaType in ['image', 'video', 'text']"));
  assert.ok(rules.includes("data.audienceScope in ['all', 'followers']"));
  assert.ok(rules.includes('isDeletedByUser'));
});
