import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as tool from "@actions/tool-cache";
import { downloadRelease } from "./release.ts";

const builds: Record<string, string> = {
  "linux-x64": "linux-x86_64.tar.gz",
  "linux-arm64": "linux-arm64.tar.gz",
  "darwin-arm64": "macos-arm64.tar.gz",
  "win32-x64": "windows-x86_64.zip",
};

/** Installs Blood in the runner's tool cache and returns the folder of its executable. */
export async function install(version: string): Promise<string> {
  const archive = archiveName(version, process.platform, process.arch);
  const folder = tool.find("blood", version) || (await downloadBlood(version, archive));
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

async function downloadBlood(version: string, archive: string): Promise<string> {
  const checksums = await downloadRelease(`download/v${version}/SHA256SUMS.txt`);
  const archivePath = await downloadRelease(`download/v${version}/${archive}`);
  verifyChecksum(archive, readFileSync(archivePath), readFileSync(checksums, "utf8"));

  const extract = archive.endsWith(".zip") ? tool.extractZip : tool.extractTar;
  return tool.cacheDir(await extract(archivePath), "blood", version);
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
