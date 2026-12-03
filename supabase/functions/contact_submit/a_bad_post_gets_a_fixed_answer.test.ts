// The public contact form answers a bad request with a fixed plain message, never an exception text (pre-launch audit, 3 Dec 2026):
// anything but POST is 405, a body that is not JSON is 415, an oversized body is 413 before it is parsed, and an unexpected
// failure is a fixed 500 whose cause is logged server-side. A valid post keeps its answer.
import { assertEquals } from 'jsr:@std/assert@1';
import { invoke, invokeRequest, loadFunction } from '../_shared/twilio_free_harness.ts';

const fn = () => loadFunction('contact_submit', () => import('./index.ts'));
const URL_ = 'https://fn.invalid/';
const good = { name: 'Test Person', email: 'qd-stub@example.invalid', message: 'Hello, I would like some help please.' };
const send = (init: RequestInit) => fn().then((h) => invokeRequest(h, {}, new Request(URL_, init)));

Deno.test('GET is refused 405', async () => { assertEquals((await send({ method: 'GET' })).status, 405); });
Deno.test('PUT is refused 405', async () => { assertEquals((await send({ method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 405); });
Deno.test('the CORS preflight still answers', async () => { assertEquals((await send({ method: 'OPTIONS' })).status, 200); });
Deno.test('a form-encoded body is refused 415', async () => {
  assertEquals((await send({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'a=b' })).status, 415);
});
Deno.test('a post with no content type is refused 415', async () => { assertEquals((await send({ method: 'POST', body: '{}' })).status, 415); });
Deno.test('an oversized body is refused 413 before it is parsed', async () => {
  const big = JSON.stringify({ ...good, message: 'x'.repeat(100_000) });
  assertEquals((await send({ method: 'POST', headers: { 'content-type': 'application/json' }, body: big })).status, 413);
});
Deno.test('an oversized body with no declared length is refused 413 too', async () => {
  const big = new TextEncoder().encode(JSON.stringify({ ...good, message: 'x'.repeat(100_000) }));
  const stream = new ReadableStream({ start(c) { c.enqueue(big); c.close(); } });
  const r = await send({ method: 'POST', headers: { 'content-type': 'application/json' }, body: stream, duplex: 'half' } as RequestInit);
  assertEquals(r.status, 413);
});
Deno.test('a valid post is answered ok', async () => {
  const v = await invoke(await fn(), {}, good);
  assertEquals([v.status, v.json], [200, { ok: true }]);
});
Deno.test('an unexpected failure answers a fixed message, not the exception text', async () => {
  // a body of `null` parses, then `b.company` throws a TypeError whose text used to reach the visitor
  const r = await send({ method: 'POST', headers: { 'content-type': 'application/json' }, body: 'null' });
  assertEquals(r.status, 500);
  const res = await (await fn())(new Request(URL_, { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'null' }));
  assertEquals(await res.json(), { error: 'Could not send your message. Please try again.' });
});
