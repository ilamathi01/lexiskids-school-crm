import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHealth } from "./health.mjs";

test("checks frontend and database-backed health endpoint", async () => {
  const urls = [];
  await checkHealth("https://example.com", async (url) => {
    urls.push(url.href);
    return urls.length === 1
      ? new Response("html")
      : Response.json({ status: "UP", database: "CONNECTED" });
  });
  assert.deepEqual(urls, ["https://example.com/", "https://example.com/api/public/health"]);
});

test("fails explicitly for frontend, backend, database and invalid URL failures", async () => {
  await assert.rejects(checkHealth("http://example.com"), /HTTPS origin/);
  await assert.rejects(checkHealth("https://example.com", async () =>
    new Response("", { status: 503 })), /Frontend returned HTTP 503/);
  let calls = 0;
  await assert.rejects(checkHealth("https://example.com", async () =>
    ++calls === 1 ? new Response("ok") : new Response("", { status: 503 })),
  /Backend returned HTTP 503/);
  calls = 0;
  await assert.rejects(checkHealth("https://example.com", async () =>
    ++calls === 1 ? new Response("ok") : Response.json({ status: "DOWN", database: "UNREACHABLE" })),
  /unhealthy/);
});
