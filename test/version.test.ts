import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { parseVersion, readPin, resolveVersion } from '../src/version.ts';

let workspace: string;

beforeEach(() => {
  workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'setup-blood-'));
  process.env.GITHUB_WORKSPACE = workspace;
  delete process.env['INPUT_BLOOD-VERSION'];
  delete process.env['INPUT_BLOOD-VERSION-FILE'];
});

function write(file: string, content: string) {
  fs.mkdirSync(path.dirname(path.join(workspace, file)), { recursive: true });
  fs.writeFileSync(path.join(workspace, file), content);
}

test('parseVersion accepts exact versions', () => {
  assert.equal(parseVersion('0.0.22'), '0.0.22');
  assert.equal(parseVersion('v1.20.3'), '1.20.3');
});

test('parseVersion rejects anything else', () => {
  for (const version of ['0.0', '0.0.x', '^0.0.22', '01.0.0', '0.0.22-dev']) {
    assert.throws(() => parseVersion(version), /Invalid Blood version/);
  }
});

test('readPin finds the toolchain field', () => {
  assert.equal(
    readPin('Package {\n  name: "app"\n  toolchain: "0.0.22"\n}'),
    '0.0.22',
  );
  assert.equal(
    readPin('Workspace { members: ["a", "b"], toolchain: "0.0.21" }'),
    '0.0.21',
  );
});

test('readPin ignores comments, strings and nested fields', () => {
  assert.equal(
    readPin(`Package {
      // toolchain: "0.0.1"
      name: "toolchain: \\"0.0.2\\" // }"
      deps: [Dep { toolchain: "0.0.3" }]
      toolchain: "0.0.22" // the current release
    }`),
    '0.0.22',
  );
  assert.equal(readPin('Package { name: "app" }'), undefined);
  assert.equal(readPin(''), undefined);
});

test('resolveVersion prefers blood-version', async () => {
  write('package.blood', 'Package { toolchain: "0.0.21" }');
  process.env['INPUT_BLOOD-VERSION'] = '0.0.22';
  assert.equal(await resolveVersion(), '0.0.22');
});

test('resolveVersion reads blood-version-file', async () => {
  write('package.blood', 'Package { toolchain: "0.0.21" }');
  write('app/package.blood', 'Package { toolchain: "0.0.22" }');
  process.env['INPUT_BLOOD-VERSION-FILE'] = 'app/package.blood';
  assert.equal(await resolveVersion(), '0.0.22');
});

test('resolveVersion fails if blood-version-file is missing or has no pin', async () => {
  process.env['INPUT_BLOOD-VERSION-FILE'] = 'package.blood';
  await assert.rejects(resolveVersion(), /does not exist/);
  write('package.blood', 'Package { name: "app" }');
  await assert.rejects(resolveVersion(), /does not pin a version/);
});

test('resolveVersion reads the workspace before the package', async () => {
  write('package.blood', 'Package { toolchain: "0.0.21" }');
  assert.equal(await resolveVersion(), '0.0.21');
  write('workspace.blood', 'Workspace { toolchain: "0.0.22" }');
  assert.equal(await resolveVersion(), '0.0.22');
});
