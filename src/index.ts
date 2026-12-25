import * as core from '@actions/core';
import cp from 'node:child_process';
import path from 'node:path';
import { restorePackages } from './cache.ts';
import { installBlood } from './install.ts';
import { resolveVersion } from './version.ts';

async function setup() {
  try {
    const version = await resolveVersion();
    core.info(`Setting up Blood ${version}`);

    const binDir = await installBlood(version);
    core.info(`Adding ${binDir} to the PATH`);
    core.addPath(binDir);
    // Makes blood run this version even if the project pins another one,
    // instead of failing because the pinned one is not installed.
    core.exportVariable('BLOOD_TOOLCHAIN', 'local');

    const output = cp.execFileSync(path.join(binDir, 'blood'), ['--version'], {
      encoding: 'utf8',
    });
    core.info(output.trim());

    core.setOutput('blood-version', version);
    core.setOutput('blood-path', binDir);

    try {
      await restorePackages(version);
    } catch (error) {
      core.warning(`Failed to restore the package cache: ${error}`);
    }

    const matchers = path.join(import.meta.dirname, '../../matchers.json');
    core.info(`##[add-matcher]${matchers}`);
  } catch (error) {
    core.setFailed(error instanceof Error ? error.message : String(error));
  }
}

await setup();
