import { test } from "node:test";
import assert from "node:assert/strict";
import { createDadJokeHandler } from "./dad-joke.mjs";

async function request(handler, method = "GET", url = "/api/dad-joke") {
  const headers = {};
  const response = {
    statusCode: 200,
    setHeader(name, value) {
      headers[name] = value;
    },
    end(body) {
      this.body = body;
    },
  };
  let passed = false;
  await handler({ method, url }, response, () => {
    passed = true;
  });
  return { ...response, headers, passed };
}

test("missing credentials return fallback data without contacting the provider", async () => {
  const handler = createDadJokeHandler({
    fetchImpl: () => {
      throw new Error("Must not fetch");
    },
  });
  assert.deepEqual(JSON.parse((await request(handler)).body), { joke: null });
  assert.equal((await request(handler, "POST")).statusCode, 405);
  assert.equal((await request(handler, "GET", "/other")).passed, true);
});

test("uses server credentials and shares a cached daily joke across concurrent requests", async () => {
  let calls = 0;
  let time = Date.parse("2026-09-12T12:00:00Z");
  const handler = createDadJokeHandler({
    apiKey: "test-key",
    now: () => time,
    fetchImpl: async (url, options) => {
      calls++;
      assert.equal(url, "https://api.api-ninjas.com/v1/dadjokes");
      assert.equal(options.headers["X-Api-Key"], "test-key");
      return Response.json([{ joke: " A well-timed joke. " }]);
    },
  });
  const results = await Promise.all([
    request(handler),
    request(handler),
    request(handler),
  ]);
  for (const response of results)
    assert.deepEqual(JSON.parse(response.body), { joke: "A well-timed joke." });
  assert.equal(calls, 1);
  await request(handler);
  assert.equal(calls, 1);
  time = Date.parse("2026-09-13T00:01:00Z");
  await request(handler);
  assert.equal(calls, 2);
});

test("empty, malformed, denied, and failed responses fall back and briefly cache failures", async () => {
  const responses = [
    () => Response.json([]),
    () => Response.json([{ joke: "  " }]),
    () => Response.json({ error: "Wrong shape" }),
    () => new Response("not-json"),
    () => new Response("denied", { status: 403 }),
    () => {
      throw new Error("Network failure");
    },
  ];
  for (const response of responses) {
    let calls = 0;
    let time = Date.parse("2026-09-12T12:00:00Z");
    const handler = createDadJokeHandler({
      apiKey: "test-key",
      now: () => time,
      fetchImpl: async () => {
        calls++;
        return response();
      },
    });
    assert.deepEqual(JSON.parse((await request(handler)).body), { joke: null });
    await request(handler);
    assert.equal(calls, 1);
    time += 61_000;
    await request(handler);
    assert.equal(calls, 2);
  }
});
