import http from "node:http";
import { setTimeout } from "node:timers/promises";

export const releasesUrl = "https://github.com/anomalyco/blood/releases";

const maxAttempts = 4;

// Makes fetch use HTTPS_PROXY. Self-hosted runners with a Node.js older than 24.14 don't have it.
http.setGlobalProxyFromEnv?.();

/** Returns the content of a URL, or undefined if it doesn't exist. */
export async function download(url: string, retryDelay = 3000): Promise<Buffer | undefined> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url);
      if (response.status === 404) return undefined;
      if (!response.ok) throw new Error(`the server answered with status ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      // fetch puts the actual problem, such as a refused connection, in the cause.
      const { cause, message } = error as Error;
      const problem = `Couldn't download ${url}: ${cause instanceof Error ? cause.message : message}`;
      if (attempt === maxAttempts) throw new Error(problem, { cause: error });
      console.log(`${problem}. Trying again.`);
      await setTimeout(attempt * retryDelay);
    }
  }
}
