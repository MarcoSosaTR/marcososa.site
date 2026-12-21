import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCrosswordHandler, fetchCrossword } from './crossword.mjs';
import { randomCrossword } from '../tests/fixtures/crossword.mjs';

async function request(handler) {
  const response = { setHeader() {}, end(text) { this.body = JSON.parse(text); } };
  await handler({ url: '/api/crossword', method: 'GET' }, response);
  return response.body.puzzle;
}

test('requests a random theme, maps crossings and shares one request per UTC day', async () => {
  let calls = 0;
  let time = Date.parse('2026-12-20T23:00:00Z');
  const handler = createCrosswordHandler({
    apiKey: 'test-key', now: () => time,
    fetchImpl(url, options) {
      calls++;
      assert.equal(url, 'https://api.apiverve.com/v1/crossword?size=medium&theme=random&difficulty=medium');
      assert.equal(options.headers['x-api-key'], 'test-key');
      return Response.json(randomCrossword());
    },
  });
  const [a, b] = await Promise.all([request(handler), request(handler)]);
  assert.deepEqual(a.entries.map(entry => entry.cells), [[0, 1, 2], [1, 16, 31]]);
  assert.deepEqual(a, b);
  assert.equal(calls, 1);
  time += 3600_000;
  await request(handler);
  assert.equal(calls, 2);
});

test('an unavailable or inconsistent puzzle falls back without exposing provider errors', async () => {
  const invalid = randomCrossword();
  invalid.data.grid[0][1] = 'B';
  assert.equal(await fetchCrossword('key', () => Response.json(invalid)), null);
  assert.equal(await fetchCrossword('key', () => Response.json({ error: 'secret' }, { status: 429 })), null);
  let calls = 0;
  const fail = () => { calls++; throw new Error('Offline'); };
  assert.equal(await fetchCrossword('', fail), null);
  const handler = createCrosswordHandler({ apiKey: 'key', fetchImpl: fail });
  assert.equal(await request(handler), null);
  assert.equal(await request(handler), null);
  assert.equal(calls, 1);
});
