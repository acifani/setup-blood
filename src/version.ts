import * as core from '@actions/core';
import { HttpClient } from '@actions/http-client';
import fs from 'node:fs';
import path from 'node:path';
import { releasesUrl } from './release.ts';

// The files Blood itself reads a version pin from, in the same order.
const manifestNames = ['workspace.blood', 'package.blood'];

export async function resolveVersion(): Promise<string> {
  const version = core.getInput('blood-version');
  const versionFile = core.getInput('blood-version-file');

  if (version) {
    if (versionFile) {
      core.warning(
        'Both blood-version and blood-version-file are set, only blood-version will be used',
      );
    }
    return version === 'latest' ? findLatestVersion() : parseVersion(version);
  }

  const workspace = process.env.GITHUB_WORKSPACE ?? process.cwd();

  if (versionFile) {
    const file = path.resolve(workspace, versionFile);
    if (!fs.existsSync(file)) {
      throw new Error(`The blood-version-file ${versionFile} does not exist`);
    }
    const pin = readPin(fs.readFileSync(file, 'utf8'));
    if (!pin) {
      throw new Error(
        `${versionFile} does not pin a version. Add a line such as toolchain: "0.0.22"`,
      );
    }
    core.info(`${versionFile} pins Blood ${pin}`);
    return parseVersion(pin);
  }

  const manifest = manifestNames.find((name) =>
    fs.existsSync(path.join(workspace, name)),
  );
  if (manifest) {
    const pin = readPin(
      fs.readFileSync(path.join(workspace, manifest), 'utf8'),
    );
    if (pin) {
      core.info(`${manifest} pins Blood ${pin}`);
      return parseVersion(pin);
    }
  }

  core.info('No Blood version requested or pinned, using the latest release');
  return findLatestVersion();
}

export function parseVersion(version: string): string {
  const match = /^v?((?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2})$/.exec(version);
  if (!match) {
    throw new Error(
      `Invalid Blood version "${version}". Use an exact version such as 0.0.22, or latest`,
    );
  }
  return match[1];
}

/**
 * Reads the `toolchain` field of a workspace.blood or package.blood file,
 * ignoring comments, strings and fields of nested values.
 */
export function readPin(manifest: string): string | undefined {
  const tokens =
    manifest
      .match(/\/\/.*|"(?:\\.|[^"\\])*"|\w+|[^\s\w]/g)
      ?.filter((token) => !token.startsWith('//')) ?? [];

  let depth = 0;
  for (const [i, token] of tokens.entries()) {
    if ('{[('.includes(token)) {
      depth++;
    } else if ('}])'.includes(token)) {
      depth--;
    } else if (depth === 1 && token === 'toolchain' && tokens[i + 1] === ':') {
      return tokens[i + 2]?.replaceAll('"', '');
    }
  }
  return undefined;
}

// Reads the version from where the "latest" page redirects to, because the
// GitHub API needs a token to avoid its rate limit.
async function findLatestVersion(): Promise<string> {
  const client = new HttpClient('setup-blood', [], {
    allowRedirects: false,
    allowRetries: true,
    maxRetries: 3,
  });
  const response = await client.head(`${releasesUrl}/latest`);
  const tag = response.message.headers.location?.split('/tag/')[1];
  if (!tag) {
    throw new Error(
      `Could not find the latest Blood release: ${releasesUrl}/latest answered with status ${response.message.statusCode}`,
    );
  }
  return parseVersion(decodeURIComponent(tag));
}
