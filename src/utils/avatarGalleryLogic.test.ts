import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addProfilePhotos,
  removeProfilePhoto,
  selectProfilePhoto,
} from './avatarGalleryLogic';

test('supports unlimited back-to-back profile photo uploads without capping', () => {
  let state: { avatarUrl?: string; avatarGallery: string[] } = {
    avatarUrl: undefined,
    avatarGallery: [],
  };

  for (let i = 1; i <= 12; i += 1) {
    state = addProfilePhotos(state.avatarGallery, state.avatarUrl, [
      `data:image/png;base64,photo_${i}`,
    ]);
    assert.equal(state.avatarUrl, `data:image/png;base64,photo_${i}`);
    assert.equal(state.avatarGallery.length, i);
  }
});

test('supports switching active photo and deleting any/current profile photo anytime', () => {
  const initial = addProfilePhotos(
    [],
    undefined,
    ['data:image/png;base64,p1', 'data:image/png;base64,p2', 'data:image/png;base64,p3']
  );
  assert.equal(initial.avatarUrl, 'data:image/png;base64,p1');
  assert.equal(initial.avatarGallery.length, 3);

  const switched = selectProfilePhoto(initial.avatarGallery, 'data:image/png;base64,p2');
  assert.equal(switched.avatarUrl, 'data:image/png;base64,p2');

  // Remove non-active photo keeps active photo unchanged
  const afterRemoveOther = removeProfilePhoto(
    switched.avatarGallery,
    switched.avatarUrl,
    'data:image/png;base64,p3'
  );
  assert.equal(afterRemoveOther.avatarUrl, 'data:image/png;base64,p2');
  assert.equal(afterRemoveOther.avatarGallery.length, 2);

  // Remove active photo promotes next photo cleanly
  const afterRemoveActive = removeProfilePhoto(
    afterRemoveOther.avatarGallery,
    afterRemoveOther.avatarUrl
  );
  assert.equal(afterRemoveActive.avatarUrl, 'data:image/png;base64,p1');
  assert.equal(afterRemoveActive.avatarGallery.length, 1);

  // Remove last remaining photo clears avatarUrl to undefined
  const afterRemoveLast = removeProfilePhoto(
    afterRemoveActive.avatarGallery,
    afterRemoveActive.avatarUrl
  );
  assert.equal(afterRemoveLast.avatarUrl, undefined);
  assert.deepEqual(afterRemoveLast.avatarGallery, []);
});
