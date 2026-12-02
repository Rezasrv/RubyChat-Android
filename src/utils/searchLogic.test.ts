import test from 'node:test';
import assert from 'node:assert/strict';
import type { DirectoryUser } from '../types/rubika';
import { searchRubinoUsersById } from './searchLogic';

const SAMPLE_USERS: DirectoryUser[] = [
  {
    id: 'u1',
    name: 'سارا رضایی',
    username: '@sara_design',
    phone: '09124457810',
    avatarInitials: 'سر',
    avatarBg: 'bg-rose-600',
    isOnline: true,
    isFollowing: true,
    followersCount: 2450,
    bio: 'طراح UI/UX',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
  {
    id: 'u2',
    name: 'پارسا نوری',
    username: '@parsa_code',
    phone: '09369012288',
    avatarInitials: 'پن',
    avatarBg: 'bg-cyan-600',
    isOnline: false,
    isFollowing: false,
    followersCount: 720,
    bio: 'برنامه‌نویس',
    isPrivateRubino: true,
    disableIncomingMessages: true,
  },
  {
    id: 'u3',
    name: 'الهام کاظمی',
    username: '@elham_nature',
    phone: '09117723340',
    avatarInitials: 'اک',
    avatarBg: 'bg-emerald-600',
    isOnline: true,
    isFollowing: false,
    followersCount: 5400,
    bio: 'عکاس طبیعت',
    isPrivateRubino: false,
    disableIncomingMessages: false,
  },
];

test('searchRubinoUsersById matches with or without @ prefix and ranks exact handle matches first', () => {
  const res = searchRubinoUsersById(SAMPLE_USERS, 'sara_design');
  assert.equal(res.length, 1);
  assert.equal(res[0].id, 'u1');

  const partial = searchRubinoUsersById(SAMPLE_USERS, '@elham');
  assert.equal(partial.length, 1);
  assert.equal(partial[0].username, '@elham_nature');
});

import { filterDirectoryUsers } from './chatLogic';

test('searchRubinoUsersById respects online, open_dm, and following filters', () => {
  assert.equal(searchRubinoUsersById(SAMPLE_USERS, '', 'online').length, 2);
  assert.equal(searchRubinoUsersById(SAMPLE_USERS, '', 'open_dm').length, 2);
  assert.equal(searchRubinoUsersById(SAMPLE_USERS, '', 'following').length, 1);
  assert.equal(searchRubinoUsersById(SAMPLE_USERS, 'parsa', 'open_dm').length, 0);
});

test('self-deleted accounts return zero results when searched by @id, name, or phone', () => {
  const withDeleted: DirectoryUser[] = [
    ...SAMPLE_USERS,
    {
      id: 'u-del',
      name: 'حساب حذف شده',
      username: '@deleted_ghost',
      phone: '09128889900',
      avatarInitials: 'حح',
      avatarBg: 'bg-slate-500',
      isOnline: false,
      isFollowing: true,
      followersCount: 99,
      bio: '',
      isPrivateRubino: false,
      disableIncomingMessages: false,
      isDeletedByUser: true,
    },
  ];

  assert.equal(searchRubinoUsersById(withDeleted, '@deleted_ghost').length, 0);
  assert.equal(searchRubinoUsersById(withDeleted, 'deleted_ghost').length, 0);
  assert.equal(filterDirectoryUsers(withDeleted, '@deleted_ghost').length, 0);
  assert.equal(filterDirectoryUsers(withDeleted, '09128889900').length, 0);
  assert.equal(filterDirectoryUsers(withDeleted, '').length, 3);
});
