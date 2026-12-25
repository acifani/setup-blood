import * as core from '@actions/core';
import * as tool from '@actions/tool-cache';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { findChecksum, getBuild, releasesUrl } from './release.ts';

const toolName = 'blood';

/** Installs Blood and returns the folder that holds the blood executable. */
export async function installBlood(version: string): Promise<string> {
  const { archive, binDir } = getBuild(version, process.platform, process.arch);

  let installDir = tool.find(toolName, version);
  if (installDir) {
    core.info(`Found Blood ${version} in the tool cache`);
  } else {
    const archivePath = await download(version, archive);
    core.info(`Extracting ${archive}`);
    const extractedPath = archive.endsWith('.zip')
      ? await tool.extractZip(archivePath)
      : await tool.extractTar(archivePath);
    installDir = await tool.cacheDir(extractedPath, toolName, version);
  }

  return path.join(installDir, binDir);
}

async function download(version: string, archive: string): Promise<string> {
  const baseUrl = `${releasesUrl}/download/v${version}`;
  core.info(`Downloading ${baseUrl}/${archive}`);

  let checksumsPath: string;
  let archivePath: string;
  try {
    checksumsPath = await tool.downloadTool(`${baseUrl}/SHA256SUMS.txt`);
    archivePath = await tool.downloadTool(`${baseUrl}/${archive}`);
  } catch (error) {
    if (error instanceof tool.HTTPError && error.httpStatusCode === 404) {
      throw new Error(
        `Blood ${version} does not exist or has no ${archive}. See ${releasesUrl}`,
      );
    }
    throw new Error(`Failed to download Blood ${version}: ${error}`);
  }

  const expected = findChecksum(
    fs.readFileSync(checksumsPath, 'utf8'),
    archive,
  );
  const actual = await sha256(archivePath);
  if (actual !== expected) {
    throw new Error(
      `${archive} has the SHA-256 checksum ${actual}, but the release lists ${expected}`,
    );
  }
  return archivePath;
}

async function sha256(file: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(fs.createReadStream(file), hash);
  return hash.digest('hex');
}
