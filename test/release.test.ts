import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findChecksum, getBuild } from '../src/release.ts';

test('getBuild names the archive for each platform', () => {
  const archive = (platform: string, arch: string) =>
    getBuild('0.0.22', platform, arch).archive;

  assert.equal(archive('linux', 'x64'), 'blood-0.0.22-linux-x86_64.tar.gz');
  assert.equal(archive('linux', 'arm64'), 'blood-0.0.22-linux-arm64.tar.gz');
  assert.equal(archive('darwin', 'arm64'), 'blood-0.0.22-macos-arm64.tar.gz');
  assert.equal(archive('win32', 'x64'), 'blood-0.0.22-windows-x86_64.zip');
});

test('getBuild rejects platforms without a build', () => {
  assert.throws(
    () => getBuild('0.0.22', 'darwin', 'x64'),
    /no build for darwin x64/,
  );
  assert.throws(
    () => getBuild('0.0.22', 'win32', 'arm64'),
    /no build for win32 arm64/,
  );
});

test('findChecksum matches the whole file name', () => {
  const a = 'a'.repeat(64);
  const b = 'B'.repeat(64);
  const checksums = `${a}  blood.tar.gz.old\r\n${b} *./blood.tar.gz\r\n`;

  assert.equal(findChecksum(checksums, 'blood.tar.gz'), 'b'.repeat(64));
  assert.throws(() => findChecksum(checksums, 'blood.zip'), /no checksum/);
});
