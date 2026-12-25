import { existsSync, readFileSync } from "node:fs";
import * as core from "@actions/core";
import { downloadRelease } from "./release.ts";

export async function resolveVersion(version: string, versionFile: string): Promise<string> {
  if (version) {
    return version === "latest" ? latestVersion() : parseVersion(version);
  }

  // Blood reads its pin from the first of these files that exists.
  const files = versionFile ? [versionFile] : ["workspace.blood", "package.blood"];
  const file = files.find((name) => existsSync(name));
  const pin = file && readPin(readFileSync(file, "utf8"));
  if (pin) {
    core.info(`${file} pins Blood ${pin}.`);
    return parseVersion(pin);
  }
  if (versionFile) {
    throw new Error(
      file
        ? `${file} doesn't pin a version. Add a line like toolchain: "0.0.23".`
        : `Couldn't find ${versionFile}. Check the path, and run actions/checkout before this action.`,
    );
  }

  core.info("The project doesn't pin a Blood version. Using the latest release.");
  return latestVersion();
}

export function parseVersion(version: string): string {
  const match = /^v?(\d+\.\d+\.\d+)$/.exec(version);
  if (!match) throw new Error(`"${version}" isn't a Blood version. Use one like 0.0.23.`);
  return match[1];
}

/** Finds the `toolchain` field of a workspace.blood or package.blood file. */
export function readPin(manifest: string): string | undefined {
  // Also matches whole comments and strings, to skip the ones that mention the field.
  const pattern = /\/\/.*|\btoolchain\s*:\s*"([^"]*)"|"(?:\\.|[^"\\])*"/g;
  for (const [, pin] of manifest.matchAll(pattern)) {
    if (pin) return pin;
  }
}

async function latestVersion(): Promise<string> {
  // The files listed here have the version in their names. GitHub's API would need a token.
  const checksums = await downloadRelease("latest/download/SHA256SUMS.txt");
  const version = /blood-(\d+\.\d+\.\d+)-/.exec(readFileSync(checksums, "utf8"))?.[1];
  if (!version) throw new Error("Couldn't find the version of the latest Blood release.");
  return version;
}
