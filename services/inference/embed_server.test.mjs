// embed_server.test.mjs — the embedding server's contract, with a stub embedder (no model, no network).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { makeHandler, MAX_TEXTS, MAX_CHARS } from './embed_server.mjs';

const TOKEN = 'x'.repeat(32);
const vec = (n) => Array.from({ length: n }, () => Array.from({ length: 384 }, (_, i) => (i === 0 ? 1 : 0)));
const stub = (over = {}) => ({ loaded: () => ['gte'], embed: async (_s, texts) => vec(texts.length), ...over });
const serve = async (embedder) => {
  const logs = [];
  const server = http.createServer(makeHandler({ token: TOKEN, embedder, log: (m) => logs.push(m) }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body, auth = 'Bearer ' + TOKEN) => fetch(base + '/embed', { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { base, post, logs, close: () => server.close() };
};

test('a token shorter than 24 characters is refused at start', () => {
  assert.throws(() => makeHandler({ token: 'short', embedder: stub() }), /at least 24/);
  assert.throws(() => makeHandler({ token: '', embedder: stub() }), /at least 24/);
});

test('health needs no token and reveals nothing but what is loaded', async () => {
  const s = await serve(stub());
  const j = await (await fetch(s.base + '/health')).json();
  assert.deepEqual(j, { ok: true, loaded: ['gte'] });
  s.close();
});

test('no token, a wrong token, or a token of another length is 401, and no text is embedded', async () => {
  let called = 0; const s = await serve(stub({ embed: async () => { called++; return []; } }));
  for (const a of [null, 'Bearer nope', 'Bearer ' + TOKEN + 'x', 'Bearer']) assert.equal((await s.post({ space: 'gte', texts: ['a'] }, a)).status, 401);
  assert.equal(called, 0); s.close();
});

test('a batch is embedded in order and the answer names its space', async () => {
  const s = await serve(stub()); const r = await s.post({ space: 'ml', texts: ['a', 'b', 'c'] });
  const j = await r.json(); assert.equal(r.status, 200); assert.equal(j.space, 'ml'); assert.equal(j.vectors.length, 3); assert.equal(j.vectors[0].length, 384); s.close();
});

test('bad requests are 400 or 413, never a model call', async () => {
  let called = 0; const s = await serve(stub({ embed: async () => { called++; return []; } }));
  assert.equal((await s.post('{not json')).status, 400);
  assert.equal((await s.post({ space: 'other', texts: ['a'] })).status, 400);
  assert.equal((await s.post({ space: 'gte', texts: [] })).status, 400);
  assert.equal((await s.post({ space: 'gte', texts: ['a', ''] })).status, 400);
  assert.equal((await s.post({ space: 'gte', texts: [1] })).status, 400);
  assert.equal((await s.post({ space: 'gte', texts: Array(MAX_TEXTS + 1).fill('a') })).status, 413);
  assert.equal((await s.post({ space: 'gte', texts: ['a'.repeat(MAX_CHARS + 1)] })).status, 413);
  assert.equal(called, 0); s.close();
});

test('a model that returns the wrong shape is a 500 embed_failed, never a vector of the wrong size', async () => {
  const s = await serve(stub({ embed: async (_s, t) => t.map(() => [1, 2, 3]) })); const r = await s.post({ space: 'gte', texts: ['a'] });
  assert.equal(r.status, 500); assert.deepEqual(await r.json(), { error: 'embed_failed' }); s.close();
});

test('no request text ever reaches the log', async () => {
  const s = await serve(stub()); await s.post({ space: 'gte', texts: ['SECRET-CUSTOMER-WORDS'] }); await s.post({ space: 'gte', texts: ['x'] }, 'Bearer bad');
  assert.ok(s.logs.length >= 2); assert.equal(s.logs.some((l) => /SECRET-CUSTOMER-WORDS/.test(l)), false); s.close();
});
