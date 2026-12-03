// Pre-launch audit, 3 Dec 2026. (1) E-mail code sends were capped per ADDRESS (8 an hour) but not per CALLER, so one caller could
// send to any number of fresh addresses; the SMS path has had a per-caller gate all along. (2) An unknown mobile number was answered
// 404 BEFORE any per-caller limit, so anyone could test numbers without limit. Both now stop at 429 once the caller's hour is spent.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { invoke, loadFunction, REAL_LOOKING, type Stub } from '../_shared/twilio_free_harness.ts';

const fn = () => loadFunction('login_otp', () => import('./index.ts'));
const json = (o: unknown) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
/** A stateful rl_check: counts per key, answers false once the call's own limit is passed; `down` makes it error. */
function limiter(down = false) {
  const seen = new Map<string, number>();
  const stub: Stub = {
    handle: (req, u) => {
      if (req.method !== 'POST' || !u.pathname.endsWith('/rest/v1/rpc/rl_check')) return undefined;
      if (down) return new Response(JSON.stringify({ message: 'boom' }), { status: 500, headers: { 'content-type': 'application/json' } });
      return req.clone().json().then((b: { p_key: string; p_limit: number }) => {
        const n = (seen.get(b.p_key) ?? 0) + 1; seen.set(b.p_key, n);
        return json(n <= b.p_limit);
      });
    },
  };
  return { stub, seen };
}
const IP = { 'x-forwarded-for': '203.0.113.9' };

Deno.test('e-mail: the 31st send from one caller to fresh addresses is refused 429', async () => {
  const { stub } = limiter();
  const h = await fn();
  const codes: number[] = [];
  for (let i = 1; i <= 31; i++) codes.push((await invoke(h, stub, { action: 'send', user_kind: 'customer', identifier: `qd-stub-caller-${i}@example.invalid` }, IP)).status);
  assert(codes.slice(0, 30).every((c) => c !== 429), 'the first 30 were refused: ' + codes.join(','));
  assertEquals(codes[30], 429);
});

Deno.test('e-mail: a limiter that cannot answer is a 503, as on the SMS path', async () => {
  const { stub } = limiter(true);
  const v = await invoke(await fn(), stub, { action: 'send', user_kind: 'customer', identifier: 'qd-stub-down@example.invalid' }, IP);
  assertEquals([v.status, v.json.code], [503, 'limiter_unavailable']);
});

Deno.test('phone: past the caller ceiling an unknown number gets 429, not the 404 that confirms it is unlinked', async () => {
  const { stub } = limiter();
  const h = await fn();
  const number = (i: number) => '+97150' + String(2000000 + i);
  const first = await invoke(h, stub, { action: 'send', user_kind: 'customer', identifier: number(1) }, IP);
  assertEquals([first.status, first.json.code], [404, 'no_account_for_number']); // wording and shape unchanged under the ceiling
  let last = first;
  for (let i = 2; i <= 21; i++) last = await invoke(h, stub, { action: 'send', user_kind: 'customer', identifier: number(i) }, IP);
  assertEquals(last.status, 429);
  assertEquals(last.json.code, 'rate_limited');
});

Deno.test('phone: the sign-up wording is unchanged under the ceiling', async () => {
  const { stub } = limiter();
  const v = await invoke(await fn(), stub, { action: 'send', user_kind: 'customer', identifier: REAL_LOOKING, allow_signup: true }, IP);
  assertEquals([v.status, v.json.code], [404, 'sms_signup_refused']);
});

Deno.test('phone: a limiter that cannot answer is a 503', async () => {
  const { stub } = limiter(true);
  const v = await invoke(await fn(), stub, { action: 'send', user_kind: 'customer', identifier: REAL_LOOKING }, IP);
  assertEquals([v.status, v.json.code], [503, 'limiter_unavailable']);
});
