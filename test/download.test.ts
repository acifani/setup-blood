import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { download } from "../src/download.ts";

let requests = 0;
const server = http.createServer((request, response) => {
  requests++;
  if (request.url === "/missing") response.writeHead(404).end();
  else if (request.url === "/moved") response.writeHead(302, { location: "/file" }).end();
  else if (request.url === "/down") response.writeHead(503).end();
  // Announces more bytes than it sends, like a connection that drops.
  else if (request.url === "/drops-once" && requests === 1) {
    response.writeHead(200, { "content-length": 100 }).write("par");
    setTimeout(() => response.destroy(), 10);
  } else response.end("content");
});

let origin: string;
before(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

async function get(path: string) {
  requests = 0;
  return (await download(origin + path, 0))?.toString();
}

test("follows redirects", async () => {
  assert.equal(await get("/moved"), "content");
});

test("tries again when a download drops", async () => {
  assert.equal(await get("/drops-once"), "content");
  assert.equal(requests, 2);
});

test("gives up after four attempts", async () => {
  await assert.rejects(get("/down"), /answered with status 503/);
  assert.equal(requests, 4);
});

test("returns nothing for a missing file, without trying again", async () => {
  assert.equal(await get("/missing"), undefined);
  assert.equal(requests, 1);
});
