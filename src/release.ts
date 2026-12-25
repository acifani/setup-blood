import * as core from "@actions/core";
import { downloadTool, HTTPError } from "@actions/tool-cache";

const releasesUrl = "https://github.com/anomalyco/blood/releases";

/** Downloads a file of a Blood release and returns the path it was saved to. */
export async function downloadRelease(file: string): Promise<string> {
  const url = `${releasesUrl}/${file}`;
  core.info(`Downloading ${url}`);
  try {
    return await downloadTool(url);
  } catch (error) {
    if (error instanceof HTTPError && error.httpStatusCode === 404) {
      throw new Error(`Couldn't find ${url}. Choose a version from ${releasesUrl}`, {
        cause: error,
      });
    }
    const problem = error instanceof Error ? error.message : error;
    throw new Error(`Couldn't download ${url}: ${problem}`, { cause: error });
  }
}
