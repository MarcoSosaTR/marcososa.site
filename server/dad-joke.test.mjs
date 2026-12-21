import { test } from "node:test";
import assert from "node:assert/strict";
import { createDadJokeHandler } from "./dad-joke.mjs";
import { spanishJoke } from "../tests/fixtures/joke.mjs";

const spanishPath = "/api/dad-joke?lang=es";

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

test("Spanish accepts both JokeAPI formats without requiring an English key", async () => {
  let time = Date.parse("2026-12-20T23:59:59Z");
  const calls = [];
  const handler = createDadJokeHandler({
    now: () => time,
    fetchImpl: async (url, options) => {
      calls.push({ url: new URL(url), headers: new Headers(options.headers) });
      return Response.json(calls.length === 1 ? spanishJoke() : spanishJoke({
        type: "twopart", joke: undefined, setup: " ¿Qué hace una abeja? ", delivery: " ¡Zum-ba! ",
      }));
    },
  });
  const read = async () => JSON.parse((await request(handler, "GET", spanishPath)).body).joke;
  assert.deepEqual(await Promise.all([read(), read()]), ["Chiste del día", "Chiste del día"]);
  assert.equal(calls.length, 1);
  const { url, headers } = calls[0];
  assert.equal(url.origin, "https://v2.jokeapi.dev");
  assert.equal(url.searchParams.get("lang"), "es");
  assert.ok(url.searchParams.has("safe-mode"));
  assert.equal(url.searchParams.get("blacklistFlags"), "nsfw,religious,political,racist,sexist,explicit");
  assert.equal(headers.has("x-api-key"), false);
  time += 1000;
  assert.equal(await read(), "¿Qué hace una abeja?\n¡Zum-ba!");
  assert.equal(calls.length, 2);
});

test("invalid or repeated languages never reach a provider", async () => {
  let calls = 0;
  const handler = createDadJokeHandler({
    apiKey: "test-key",
    fetchImpl: async () => { calls++; return Response.json([]); },
  });
  for (const params of ["lang=", "lang=de", "lang=en&lang=es"]) {
    const response = await request(handler, "GET", "/api/dad-joke?" + params);
    assert.equal(response.statusCode, 400);
  }
  assert.equal(calls, 0);
});

test("a Spanish outage and retry leave the English joke cached", async () => {
  let time = Date.parse("2026-12-20T12:00:00Z");
  let englishCalls = 0;
  let spanishCalls = 0;
  const handler = createDadJokeHandler({
    apiKey: "test-key",
    now: () => time,
    fetchImpl: async url => {
      if (new URL(url).hostname === "v2.jokeapi.dev") {
        spanishCalls++;
        return spanishCalls === 1 ? new Response(null, { status: 503 }) : Response.json(spanishJoke());
      }
      englishCalls++;
      return Response.json([{ joke: "English joke" }]);
    },
  });
  const read = async url => JSON.parse((await request(handler, "GET", url)).body).joke;
  const both = () => Promise.all([read("/api/dad-joke"), read(spanishPath)]);
  assert.deepEqual(await both(), ["English joke", null]);
  assert.deepEqual(await both(), ["English joke", null]);
  time += 60_000;
  assert.deepEqual(await both(), ["English joke", "Chiste del día"]);
  assert.equal(englishCalls, 1);
  assert.equal(spanishCalls, 2);
});

test("Spanish rejects unsafe, wrong-language, incomplete, and oversized responses", async () => {
  const invalid = [
    { error: true }, { lang: "en" }, { safe: false }, { flags: {} },
    { flags: { ...spanishJoke().flags, explicit: true } },
    { type: "other" }, { joke: "  " }, { joke: 42 }, { joke: "x".repeat(2001) },
    { type: "twopart", setup: "First" },
    { type: "twopart", setup: "First", delivery: " " },
    { type: "twopart", setup: "x".repeat(1000), delivery: "x".repeat(1000) },
  ];
  for (const overrides of invalid) {
    const handler = createDadJokeHandler({
      fetchImpl: async () => Response.json(spanishJoke(overrides)),
    });
    const response = await request(handler, "GET", spanishPath);
    assert.deepEqual(JSON.parse(response.body), { joke: null });
  }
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
