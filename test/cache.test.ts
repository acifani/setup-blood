import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { getPackageDirs } from '../src/cache.ts';

test('getPackageDirs follows BLOOD_PKG_CACHE', () => {
  assert.deepEqual(getPackageDirs({ BLOOD_PKG_CACHE: '/tmp/pkgs' }), [
    '/tmp/pkgs',
  ]);
});

test('getPackageDirs defaults to the cache folder of the user', () => {
  const root = path.join(os.homedir(), '.cache', 'blood');
  assert.deepEqual(getPackageDirs({}, 'linux'), [
    path.join(root, 'pkgs'),
    path.join(root, 'v1', 'pkgs'),
  ]);
  assert.equal(
    getPackageDirs({ LOCALAPPDATA: 'local' }, 'win32')[0],
    path.join('local', 'blood', 'cache', 'pkgs'),
  );
});
