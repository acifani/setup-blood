import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { test } from "node:test";
import { archiveName, verifyChecksum } from "../src/install.ts";

test("archiveName rejects runners that Blood has no build for", () => {
  assert.throws(() => archiveName("0.0.22", "darwin", "x64"), /doesn't run on darwin x64/);
  assert.throws(() => archiveName("0.0.22", "win32", "arm64"), /doesn't run on win32 arm64/);
});

test("verifyChecksum only accepts the content listed for that archive", () => {
  const good = Buffer.from("good");
  const bad = Buffer.from("bad");
  const checksums = [
    `${hash("sha256", bad)}  old-blood.tar.gz`,
    `${hash("sha256", good)}  blood.tar.gz`,
    "",
  ].join("\n");

  verifyChecksum("blood.tar.gz", good, checksums);
  assert.throws(() => verifyChecksum("blood.tar.gz", bad, checksums), /is corrupt/);
  assert.throws(() => verifyChecksum("blood.zip", good, checksums), /is corrupt/);
});
