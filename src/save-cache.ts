import * as core from '@actions/core';
import { savePackages } from './cache.ts';

// A problem with the cache is not a reason to fail the job.
try {
  await savePackages();
} catch (error) {
  core.warning(`Failed to save the package cache: ${error}`);
}
