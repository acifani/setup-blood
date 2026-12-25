import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { packageFolders } from "../src/cache.ts";

test("packageFolders follows BLOOD_PKG_CACHE", () => {
  assert.deepEqual(packageFolders({ BLOOD_PKG_CACHE: "/tmp/pkgs" }, "linux"), ["/tmp/pkgs"]);
});

test("packageFolders defaults to the user's cache folder", () => {
  const root = path.join(os.homedir(), ".cache", "blood");
  assert.deepEqual(packageFolders({}, "linux"), [
    path.join(root, "pkgs"),
    path.join(root, "v1", "pkgs"),
  ]);
  assert.deepEqual(packageFolders({ LOCALAPPDATA: "local" }, "win32"), [
    path.join("local", "blood", "pkgs"),
    path.join("local", "blood", "cache", "v1", "pkgs"),
  ]);
});
