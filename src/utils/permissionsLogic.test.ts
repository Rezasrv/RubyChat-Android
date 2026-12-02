import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countGrantedPermissions,
  getDefaultDevicePermissions,
  getPermissionStatusLabelFa,
  hasUnrequestedPermissions,
} from './permissionsLogic';

test('default device permissions start as prompt and report unrequested count cleanly', () => {
  const defaults = getDefaultDevicePermissions();
  assert.equal(hasUnrequestedPermissions(defaults), true);
  assert.equal(countGrantedPermissions(defaults), 0);

  const allGranted = {
    notifications: 'granted' as const,
    microphone: 'granted' as const,
    camera: 'granted' as const,
    gallery: 'granted' as const,
  };
  assert.equal(hasUnrequestedPermissions(allGranted), false);
  assert.equal(countGrantedPermissions(allGranted), 4);
  assert.equal(getPermissionStatusLabelFa('granted'), 'مجوز داده شده');
  assert.equal(getPermissionStatusLabelFa('denied'), 'رد شده');
});
