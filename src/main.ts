import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import path from "node:path";
import { install } from "./install.ts";
import { resolveVersion } from "./version.ts";

const env = process.env as Record<string, string>;

try {
  const version = await resolveVersion(env["INPUT_BLOOD-VERSION"], env["INPUT_BLOOD-VERSION-FILE"]);
  const bloodPath = await install(version, env.RUNNER_TOOL_CACHE);

  // Without this, blood stops when the project pins a version other than the installed one.
  env.BLOOD_TOOLCHAIN = "local";
  console.log(execFileSync(path.join(bloodPath, "blood"), ["--version"], { encoding: "utf8" }));

  appendFileSync(env.GITHUB_ENV, "BLOOD_TOOLCHAIN=local\n");
  appendFileSync(env.GITHUB_PATH, `${bloodPath}\n`);
  appendFileSync(env.GITHUB_OUTPUT, `blood-version=${version}\nblood-path=${bloodPath}\n`);
  console.log(`::add-matcher::${path.join(import.meta.dirname, "../matchers.json")}`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  // A line break would end the ::error:: command.
  console.log(`::error::${message.replaceAll("\n", "%0A")}`);
  process.exitCode = 1;
}
