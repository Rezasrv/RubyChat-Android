import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAgeYears,
  canDisplayBirthDate,
  formatBirthDateDisplay,
  formatJalaliBirthDateWithAge,
  getBirthDateVisibilityLabel,
  isViewerContactForUser,
  parseBirthDateString,
  resolveBirthDateVisibility,
} from './birthDateLogic';

test('parses Jalali formatted strings and slash dates and computes exact age', () => {
  const ref = { year: 1405, month: 9, day: 2 };
  const parsed1 = parseBirthDateString('آذر ۰۱, ۱۳۶۲ (۴۲ ساله)');
  assert.deepEqual(parsed1, { year: 1362, month: 9, day: 1 });
  assert.equal(calculateAgeYears(parsed1, ref), 43);

  const parsed2 = parseBirthDateString('1378/11/25');
  assert.deepEqual(parsed2, { year: 1378, month: 11, day: 25 });
  assert.equal(calculateAgeYears(parsed2, ref), 26);

  const formatted = formatJalaliBirthDateWithAge(1375, 5, 14, ref);
  assert.ok(formatted.includes('مرداد'));
  assert.ok(formatted.includes('۳۰ ساله'));
});

test('formatBirthDateDisplay refreshes age inside existing labels and respects 3-tier visibility', () => {
  const ref = { year: 1405, month: 9, day: 2 };
  const disp = formatBirthDateDisplay('آذر ۰۱, ۱۳۶۲ (۴۲ ساله)', ref);
  assert.ok(disp);
  assert.equal(disp.age, 43);
  assert.ok(disp.label.includes('۴۳ ساله'));

  assert.equal(canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', undefined), true);
  assert.equal(canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', true), true);
  assert.equal(canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', false), false);
  assert.equal(canDisplayBirthDate('', true), false);

  // 3-tier audience visibility
  assert.equal(resolveBirthDateVisibility(true, 'contacts'), 'contacts');
  assert.equal(resolveBirthDateVisibility(false, undefined), 'nobody');
  assert.equal(getBirthDateVisibilityLabel('everyone'), 'برای همه');
  assert.equal(getBirthDateVisibilityLabel('contacts'), 'فقط مخاطبین');
  assert.equal(getBirthDateVisibilityLabel('nobody'), 'هیچ‌کس');

  assert.equal(
    canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', true, 'everyone', { isContact: false }),
    true
  );
  assert.equal(
    canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', true, 'contacts', { isContact: false }),
    false
  );
  assert.equal(
    canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', true, 'contacts', { isContact: true }),
    true
  );
  assert.equal(
    canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', true, 'contacts', { isSelf: true, isContact: false }),
    true
  );
  assert.equal(
    canDisplayBirthDate('آذر ۰۱، ۱۳۶۲', true, 'nobody', { isSelf: true, isContact: true }),
    false
  );

  assert.equal(
    isViewerContactForUser(
      '@sara_design',
      [
        {
          id: 'c1',
          title: 'سارا رضایی',
          kind: 'direct',
          peerUsername: '@sara_design',
          peerPhone: '09124457810',
          avatarInitials: 'سر',
          avatarBg: 'bg-rose-600',
          isPinned: false,
          isMuted: false,
          unreadCount: 0,
          messages: [],
        },
      ],
      []
    ),
    true
  );
  // Follower or direct chat WITHOUT saved phone number must NOT pass contacts check
  assert.equal(
    isViewerContactForUser(
      '@no_phone_user',
      [
        {
          id: 'c2',
          title: 'کاربر بدون شماره',
          kind: 'direct',
          peerUsername: '@no_phone_user',
          avatarInitials: 'کب',
          avatarBg: 'bg-slate-600',
          isPinned: false,
          isMuted: false,
          unreadCount: 0,
          messages: [],
        },
      ],
      [
        {
          id: 'u-np',
          name: 'کاربر بدون شماره',
          username: '@no_phone_user',
          phone: '',
          avatarInitials: 'کب',
          avatarBg: 'bg-slate-600',
          isOnline: false,
          isFollowing: true,
          followersCount: 10,
          bio: '',
          isPrivateRubino: false,
          disableIncomingMessages: false,
        },
      ]
    ),
    false
  );
  assert.equal(isViewerContactForUser('@unknown_user', [], []), false);
});

