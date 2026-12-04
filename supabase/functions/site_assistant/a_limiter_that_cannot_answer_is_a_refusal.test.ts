// Pre-launch audit, 3 Dec 2026. The public chat spends model credit per message and its rate limiter let a request through when
// rl_check errored, so a database fault removed every cap at the moment the limiter was needed. A limiter that cannot answer is now
// a refusal: the same HTTP 200 body as any rate-limited visitor (turn_outcome.test.ts pins that index.ts has no 5xx exit), with the
// bucket named 'limiter_unavailable', and no model gateway call is made.
//   deno test --allow-all supabase/functions/site_assistant/a_limiter_that_cannot_answer_is_a_refusal.test.ts
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { invoke, loadFunction, type Stub } from '../_shared/twilio_free_harness.ts';

const fn = () => loadFunction('site_assistant', () => import('./index.ts'));
const limiterDown: Stub = {
  handle: (req, u) => (req.method === 'POST' && u.pathname.endsWith('/rest/v1/rpc/rl_check'))
    ? new Response(JSON.stringify({ message: 'boom' }), { status: 500, headers: { 'content-type': 'application/json' } }) : undefined,
};
const limiterHealthy: Stub = { rpc: { rl_check: true } };
const ask = { message: 'How do I post a job?', path: '/', conv: '0b9f6c1e-3a4d-4c7e-9a52-2f1d8e6b7a10' };

Deno.test('a limiter that cannot answer refuses the turn with the ordinary rate-limited reply at HTTP 200', async () => {
  const v = await invoke(await fn(), limiterDown, ask);
  assertEquals(v.status, 200, JSON.stringify(v.json));
  assertEquals(v.json.rate_limited, true);
  assertEquals(v.json.bucket, 'limiter_unavailable');
  assert(String(v.json.reply).includes('info@quotesdone.com'), 'the existing rate-limited reply carries the public contact');
});

Deno.test('a refused turn reaches no model gateway', async () => {
  const v = await invoke(await fn(), limiterDown, ask);
  assert(!v.calls.some((c) => c.url.includes('/functions/v1/ai_gateway')), 'the gateway was called');
});

Deno.test('control: with a healthy limiter the same turn is not refused', async () => {
  const v = await invoke(await fn(), limiterHealthy, ask);
  assert(v.json?.rate_limited !== true, JSON.stringify(v.json).slice(0, 300));
});
