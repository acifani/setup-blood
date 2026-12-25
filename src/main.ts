import { execFileSync } from "node:child_process";
import path from "node:path";
import * as core from "@actions/core";
import { restorePackages } from "./cache.ts";
import { install } from "./install.ts";
import { resolveVersion } from "./version.ts";

try {
  const version = await resolveVersion(
    core.getInput("blood-version"),
    core.getInput("blood-version-file"),
  );
  const bloodPath = await install(version);

  // Without this, blood stops when the project pins a version other than the installed one.
  core.exportVariable("BLOOD_TOOLCHAIN", "local");
  core.addPath(bloodPath);
  core.info(execFileSync(path.join(bloodPath, "blood"), ["--version"], { encoding: "utf8" }));

  core.setOutput("blood-version", version);
  core.setOutput("blood-path", bloodPath);
  core.info(`::add-matcher::${path.join(import.meta.dirname, "../matchers.json")}`);

  await restorePackages(version);
} catch (error) {
  core.setFailed(error instanceof Error ? error.message : String(error));
}
