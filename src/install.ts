import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { download, releasesUrl } from "./download.ts";

const builds: Record<string, string> = {
  "linux-x64": "linux-x86_64.tar.gz",
  "linux-arm64": "linux-arm64.tar.gz",
  "darwin-arm64": "macos-arm64.tar.gz",
  "win32-x64": "windows-x86_64.zip",
};

/** Installs Blood in the runner's tool cache and returns the folder of its executable. */
export async function install(version: string, toolCache: string): Promise<string> {
  const archive = archiveName(version, process.platform, process.arch);
  const folder = path.join(toolCache, "blood", version, process.arch);
  // Self-hosted runners keep the tool cache between jobs. This file tells a finished
  // installation from one that was interrupted.
  const marker = path.join(folder, ".complete");

  if (!existsSync(marker)) {
    const archivePath = path.join(folder, archive);
    const content = await downloadArchive(version, archive);
    rmSync(folder, { recursive: true, force: true });
    mkdirSync(folder, { recursive: true });
    writeFileSync(archivePath, content);
    execFileSync(tarPath(), ["-xf", archivePath, "-C", folder]);
    rmSync(archivePath);
    writeFileSync(marker, "");
  }

  return process.platform === "win32" ? path.join(folder, "bin") : folder;
}

export function archiveName(version: string, platform: string, arch: string): string {
  const build = builds[`${platform}-${arch}`];
  if (!build) {
    throw new Error(
      `Blood doesn't run on ${platform} ${arch}. Use a Linux, Windows x64 or Apple silicon runner.`,
    );
  }
  return `blood-${version}-${build}`;
}

async function downloadArchive(version: string, archive: string): Promise<Buffer> {
  const url = `${releasesUrl}/download/v${version}`;
  console.log(`Downloading ${url}/${archive}`);
  const checksums = await download(`${url}/SHA256SUMS.txt`);
  const content = await download(`${url}/${archive}`);
  if (!checksums || !content) {
    throw new Error(`Couldn't find ${archive} in the Blood releases. See ${releasesUrl}`);
  }
  verifyChecksum(archive, content, checksums.toString());
  return content;
}

export function verifyChecksum(archive: string, content: Buffer, checksums: string): void {
  const line = checksums.split(/\r?\n/).find((line) => line.endsWith(`  ${archive}`));
  const expected = line?.split(" ")[0];
  const actual = hash("sha256", content);
  if (actual !== expected) {
    throw new Error(
      `${archive} is corrupt. Its SHA-256 checksum is ${actual}, but the release lists ${expected}.`,
    );
  }
}

function tarPath(): string {
  // Git for Windows can put its own tar first on the PATH, and that one can't read zip files.
  return process.platform === "win32"
    ? path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe")
    : "tar";
}
