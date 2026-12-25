import * as cache from '@actions/cache';
import * as core from '@actions/core';
import { hashFiles } from '@actions/glob';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const primaryKeyState = 'CACHE_KEY';
const matchedKeyState = 'CACHE_RESULT';

/** The folders where Blood keeps the packages it downloads. */
export function getPackageDirs(
  env: NodeJS.ProcessEnv = process.env,
  platform: string = process.platform,
): string[] {
  if (env.BLOOD_PKG_CACHE) {
    return [env.BLOOD_PKG_CACHE];
  }
  // The first folder is for Blood 0.0.22 and older, the second for later versions.
  if (platform === 'win32' && env.LOCALAPPDATA) {
    const root = path.join(env.LOCALAPPDATA, 'blood');
    return [path.join(root, 'pkgs'), path.join(root, 'cache', 'v1', 'pkgs')];
  }
  const root = path.join(os.homedir(), '.cache', 'blood');
  return [path.join(root, 'pkgs'), path.join(root, 'v1', 'pkgs')];
}

export async function restorePackages(version: string): Promise<void> {
  core.setOutput('cache-hit', false);

  if (!core.getBooleanInput('cache')) {
    return;
  }
  if (!cache.isFeatureAvailable()) {
    core.info('The cache service is not available, skipping the package cache');
    return;
  }

  const lockFiles = core.getInput('cache-dependency-path');
  const hash = await hashFiles(lockFiles);
  if (!hash) {
    core.info(`No file matches ${lockFiles}, skipping the package cache`);
    return;
  }

  const primaryKey = `setup-blood-${process.platform}-${process.arch}-${version}-${hash}`;
  core.saveState(primaryKeyState, primaryKey);

  const matchedKey = await cache.restoreCache(getPackageDirs(), primaryKey);
  if (matchedKey) {
    core.saveState(matchedKeyState, matchedKey);
    core.setOutput('cache-hit', true);
    core.info(`Restored the packages from the cache ${matchedKey}`);
  } else {
    core.info(`No cache found for ${primaryKey}`);
  }
}

export async function savePackages(): Promise<void> {
  const primaryKey = core.getState(primaryKeyState);
  if (!primaryKey) {
    return;
  }
  if (primaryKey === core.getState(matchedKeyState)) {
    core.info(`The cache ${primaryKey} is up to date, not saving it again`);
    return;
  }

  const packageDirs = getPackageDirs();
  if (!packageDirs.some((dir) => fs.existsSync(dir))) {
    core.info('No packages were downloaded, nothing to cache');
    return;
  }

  // The folders must be the same ones as in restoreCache, even if some of them
  // do not exist, because they are part of the cache's identity.
  const id = await cache.saveCache(packageDirs, primaryKey);
  if (id !== -1) {
    core.info(`Saved the packages to the cache ${primaryKey}`);
  }
}
