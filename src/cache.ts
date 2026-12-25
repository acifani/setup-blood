import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import * as cache from "@actions/cache";
import * as core from "@actions/core";
import { hashFiles } from "@actions/glob";

// The key to save the packages under when the job ends. Not set if there's nothing to save.
const keyState = "cache-key";

export async function restorePackages(version: string): Promise<void> {
  core.setOutput("cache-hit", false);
  if (!core.getBooleanInput("cache")) return;

  try {
    if (!cache.isFeatureAvailable()) {
      core.info("Not caching packages, because this runner has no cache service.");
      return;
    }

    const lockFiles = core.getInput("cache-dependency-path");
    const hash = await hashFiles(lockFiles);
    if (!hash) {
      core.info(`Not caching packages, because no file matches ${lockFiles}.`);
      return;
    }

    const key = `setup-blood-${process.platform}-${process.arch}-${version}-${hash}`;
    if (await cache.restoreCache(packageFolders(process.env, process.platform), key)) {
      core.setOutput("cache-hit", true);
    } else {
      core.info("Found no cached packages. They will be cached when this job succeeds.");
      core.saveState(keyState, key);
    }
  } catch (error) {
    // Blood can download the packages again, so a cache problem shouldn't fail the job.
    core.warning(`Couldn't restore the cached packages: ${error}`);
  }
}

export async function savePackages(): Promise<void> {
  const key = core.getState(keyState);
  if (!key) return;

  try {
    // GitHub identifies a cache by its folders too, so they must be the ones restorePackages used.
    const folders = packageFolders(process.env, process.platform);
    if (folders.some((folder) => existsSync(folder))) {
      await cache.saveCache(folders, key);
    } else {
      core.info("This job downloaded no packages, so there is nothing to cache.");
    }
  } catch (error) {
    core.warning(`Couldn't cache the packages: ${error}`);
  }
}

/** Returns the folders where Blood keeps the packages it downloads. */
export function packageFolders(env: NodeJS.ProcessEnv, platform: string): string[] {
  if (env.BLOOD_PKG_CACHE) return [env.BLOOD_PKG_CACHE];

  // The first folder is for Blood 0.0.22 and older, the second for later versions.
  if (platform === "win32" && env.LOCALAPPDATA) {
    const root = path.join(env.LOCALAPPDATA, "blood");
    return [path.join(root, "pkgs"), path.join(root, "cache", "v1", "pkgs")];
  }
  const root = path.join(os.homedir(), ".cache", "blood");
  return [path.join(root, "pkgs"), path.join(root, "v1", "pkgs")];
}
