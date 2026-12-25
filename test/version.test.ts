import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { parseVersion, readPin, resolveVersion } from "../src/version.ts";

let workspace: string;
beforeEach(() => {
  workspace = mkdtempSync(path.join(os.tmpdir(), "setup-blood-"));
  process.chdir(workspace);
});
afterEach(() => {
  process.chdir(os.tmpdir());
  rmSync(workspace, { recursive: true });
});

test("parseVersion accepts exact versions only", () => {
  assert.equal(parseVersion("0.0.22"), "0.0.22");
  assert.equal(parseVersion("v1.20.3"), "1.20.3");
  for (const version of ["", "0.0", "0.0.x", "^0.0.22", "0.0.22-dev", "0.0.22\n"]) {
    assert.throws(() => parseVersion(version), /isn't a Blood version/);
  }
});

test("readPin finds the toolchain field", () => {
  assert.equal(readPin('Package {\n  name: "app"\n  toolchain: "0.0.22"\n}'), "0.0.22");
  assert.equal(readPin('Workspace { members: ["a", "b"], toolchain: "0.0.21" }'), "0.0.21");
  assert.equal(readPin('Package { name: "app" }'), undefined);
});

test("readPin ignores comments and strings", () => {
  const manifest = `Package {
    // toolchain: "0.0.1"
    name: "toolchain: \\"0.0.2\\" // }"
    toolchain: "0.0.22" // current
  }`;
  assert.equal(readPin(manifest), "0.0.22");
});

test("blood-version wins over every pin", async () => {
  writeFileSync("package.blood", 'Package { toolchain: "0.0.21" }');
  assert.equal(await resolveVersion("0.0.22", "package.blood"), "0.0.22");
});

test("blood-version-file wins over the files at the root", async () => {
  writeFileSync("package.blood", 'Package { toolchain: "0.0.21" }');
  writeFileSync("other.blood", 'Package { toolchain: "0.0.22" }');
  assert.equal(await resolveVersion("", "other.blood"), "0.0.22");
});

test("blood-version-file must exist and pin a version", async () => {
  await assert.rejects(resolveVersion("", "package.blood"), /Couldn't find package.blood/);
  writeFileSync("package.blood", 'Package { name: "app" }');
  await assert.rejects(resolveVersion("", "package.blood"), /doesn't pin a version/);
});

test("the workspace pin wins over the package pin", async () => {
  writeFileSync("package.blood", 'Package { toolchain: "0.0.21" }');
  assert.equal(await resolveVersion("", ""), "0.0.21");
  writeFileSync("workspace.blood", 'Workspace { toolchain: "0.0.22" }');
  assert.equal(await resolveVersion("", ""), "0.0.22");
});
