import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAT_NOTIFICATION_CATEGORIES,
  DEFAULT_CATEGORY_NOTIFICATION_PREFS,
  NOTIFICATION_SOUND_OPTIONS,
  resolveCategoryNotificationPrefs,
  updateCategoryNotificationPref,
  VIBRATION_PATTERN_OPTIONS,
} from './notificationPrefsLogic';

test('notificationPrefsLogic resolves defaults and updates per-category sound and vibration independently', () => {
  const defaults = resolveCategoryNotificationPrefs();
  assert.deepEqual(defaults, DEFAULT_CATEGORY_NOTIFICATION_PREFS);
  assert.equal(CHAT_NOTIFICATION_CATEGORIES.length, 3);
  assert.ok(NOTIFICATION_SOUND_OPTIONS.length >= 4);
  assert.ok(VIBRATION_PATTERN_OPTIONS.length >= 4);

  const afterChannel = updateCategoryNotificationPref(defaults, 'channel', {
    sound: 'chime',
    vibration: 'pulse',
  });
  assert.equal(afterChannel.channel.sound, 'chime');
  assert.equal(afterChannel.channel.vibration, 'pulse');
  // Direct and group must remain untouched
  assert.equal(afterChannel.direct.sound, defaults.direct.sound);
  assert.equal(afterChannel.group.vibration, defaults.group.vibration);
});
