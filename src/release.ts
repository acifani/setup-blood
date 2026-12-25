export const releasesUrl = 'https://github.com/anomalyco/blood/releases';

export interface Build {
  /** The name of the archive in the GitHub release. */
  archive: string;
  /** The folder of the archive that holds the blood executable. */
  binDir: string;
}

const hosts: Record<string, string> = {
  'linux-x64': 'linux-x86_64',
  'linux-arm64': 'linux-arm64',
  'darwin-arm64': 'macos-arm64',
  'win32-x64': 'windows-x86_64',
};

export function getBuild(
  version: string,
  platform: string,
  arch: string,
): Build {
  const host = hosts[`${platform}-${arch}`];
  if (!host) {
    throw new Error(
      `Blood has no build for ${platform} ${arch}. It supports Linux x64 and arm64, macOS arm64 and Windows x64`,
    );
  }
  return platform === 'win32'
    ? { archive: `blood-${version}-${host}.zip`, binDir: 'bin' }
    : { archive: `blood-${version}-${host}.tar.gz`, binDir: '' };
}

/** Finds the SHA-256 digest of a file in the contents of SHA256SUMS.txt. */
export function findChecksum(checksums: string, file: string): string {
  for (const line of checksums.split(/\r?\n/)) {
    const match = /^([0-9a-f]{64}) [ *](?:\.\/)?(.+)$/i.exec(line);
    if (match?.[2] === file) {
      return match[1].toLowerCase();
    }
  }
  throw new Error(`SHA256SUMS.txt has no checksum for ${file}`);
}
