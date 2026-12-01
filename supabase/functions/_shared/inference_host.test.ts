// inference_host.test.ts — the one door to the inference host (founder ledger 1756, 1 Dec 2026). A fake fetch and a fake
// app_secrets reader stand in for the host: nothing here reaches a network.
import { assertEquals } from 'jsr:@std/assert@1';
import { _resetHostConfigForTest, askHostToEmbed, embedOnHost, embedsViaHost, hostConfig } from './inference_host.ts';
import { embedLine, embedLineText } from './gte_embed.ts';
import { _resetEmbedClientForTest, embedGteRemote, embedQueryMlRemote } from './ml_embed_client.ts';

const vec = (x: number) => Array.from({ length: 384 }, (_, i) => (i === 0 ? x : 0));
const cfg = (o: Record<string, string> = {}) => async (k: string) => ({ inference_host_url: 'https://host.invalid', inference_host_token: 't0k', inference_embed_via: 'host', ...o } as Record<string, string>)[k] ?? null;
const answer = (space: string, n: number) => new Response(JSON.stringify({ space, vectors: Array.from({ length: n }, (_, i) => vec(i + 1)) }), { status: 200, headers: { 'content-type': 'application/json' } });
type Call = { url: string; auth: string | null; body: { space: string; texts: string[] } };
const spy = (make: (n: number) => Response | Promise<Response>) => {
  const calls: Call[] = [];
  const f = (async (u: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(u), auth: new Headers(init?.headers).get('authorization'), body: JSON.parse(String(init?.body)) });
    return await make(calls[calls.length - 1].body.texts.length);
  }) as typeof fetch;
  return { calls, f };
};
const fresh = () => { _resetHostConfigForTest(); _resetEmbedClientForTest(); };

Deno.test('no host configured: nothing is called and the answer is null, never a guess', async () => {
  fresh();
  assertEquals(await hostConfig(async () => null), null);
  const s = spy(() => answer('gte', 1));
  assertEquals(await embedOnHost('gte', ['x'], 1000, { fetch: s.f, read: async () => null }), null);
  assertEquals(s.calls.length, 0);
});

Deno.test('the host is a bare https origin with a token: http, a path, or no token is no host', async () => {
  for (const bad of [{ inference_host_url: 'http://host.invalid' }, { inference_host_url: 'https://host.invalid/v1' }, { inference_host_token: '' }, { inference_host_url: 'host.invalid' }] as Record<string, string>[]) {
    fresh(); assertEquals(await hostConfig(cfg(bad)), null, JSON.stringify(bad));
  }
  fresh(); assertEquals((await hostConfig(cfg({ inference_host_url: 'https://host.invalid:8443/' })))?.url, 'https://host.invalid:8443');
});

Deno.test('embeddings go to the host only when inference_embed_via is host', async () => {
  fresh(); assertEquals(await embedsViaHost(cfg({ inference_embed_via: '' })), false);
  fresh(); assertEquals(await embedsViaHost(cfg({ inference_embed_via: 'supabase' })), false);
  fresh(); assertEquals(await embedsViaHost(cfg()), true);
});

Deno.test('a batch is posted with the bearer token and the space; vectors come back in order', async () => {
  fresh();
  const s = spy((n) => answer('ml', n));
  const v = await embedOnHost('ml', ['a', 'b', 'c'], 1000, { fetch: s.f, read: cfg() });
  assertEquals(v?.length, 3);
  assertEquals(v?.map((x) => x[0]), [1, 2, 3]);
  assertEquals(s.calls[0].url, 'https://host.invalid/embed');
  assertEquals(s.calls[0].auth, 'Bearer t0k');
  assertEquals(s.calls[0].body, { space: 'ml', texts: ['a', 'b', 'c'] });
});

Deno.test('a vector is accepted only from the space asked, with 384 numbers, one per text', async () => {
  const run = async (res: () => Response, texts = ['a']) => { fresh(); return await askHostToEmbed('gte', texts, 1000, { fetch: (async () => res()) as typeof fetch, read: cfg() }); };
  assertEquals((await run(() => answer('ml', 1))).ok, false, 'wrong space');
  assertEquals((await run(() => answer('gte', 2))).ok, false, 'wrong count');
  assertEquals((await run(() => new Response(JSON.stringify({ space: 'gte', vectors: [[1, 2, 3]] })))).ok, false, 'wrong length');
  assertEquals((await run(() => new Response(JSON.stringify({ space: 'gte', vectors: [Array(384).fill(null)] })))).ok, false, 'not numbers');
  assertEquals((await run(() => answer('gte', 1))).ok, true);
  assertEquals((await askHostToEmbed('gte', Array(17).fill('x'), 1000, { read: cfg() })).ok, false, 'over the batch ceiling: refused before any call');
});

Deno.test('a host that is down says so; a host that refuses does not', async () => {
  fresh();
  const r5 = await askHostToEmbed('gte', ['a'], 1000, { fetch: (async () => new Response('x', { status: 503 })) as typeof fetch, read: cfg() });
  assertEquals(r5.ok === false && r5.down, true);
  fresh();
  const r4 = await askHostToEmbed('gte', ['a'], 1000, { fetch: (async () => new Response('x', { status: 401 })) as typeof fetch, read: cfg() });
  assertEquals(r4.ok === false && r4.down, false);
  fresh();
  const rt = await askHostToEmbed('gte', ['a'], 1000, { fetch: (async () => { throw new DOMException('t', 'TimeoutError'); }) as typeof fetch, read: cfg() });
  assertEquals(rt.ok === false && rt.down && /timeout/.test(rt.reason), true);
});

// ── the callers ────────────────────────────────────────────────────────────────────────────────────
const withHostFetch = async (s: ReturnType<typeof spy>, body: () => Promise<void>) => {
  const real = globalThis.fetch; const env = Deno.env.get('SUPABASE_URL');
  Deno.env.set('SUPABASE_URL', 'https://db.invalid'); Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'srk');
  globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
    const url = String(u);
    if (url.startsWith('https://db.invalid/rest/v1/app_secrets')) {   // the config row, as PostgREST would answer it
      const key = new URL(url).searchParams.get('key')!.replace(/^eq\./, '');
      const v = ({ inference_host_url: 'https://host.invalid', inference_host_token: 't0k', inference_embed_via: 'host' } as Record<string, string>)[key];
      return new Response(JSON.stringify(v ? [{ value: v }] : []), { status: 200 });
    }
    return await s.f(u, init);
  }) as typeof fetch;
  try { await body(); } finally { globalThis.fetch = real; if (env) Deno.env.set('SUPABASE_URL', env); else Deno.env.delete('SUPABASE_URL'); }
};

Deno.test('embedLine asks the host for gte once the row says host, and cuts the text at 1200 characters', async () => {
  fresh();
  const s = spy((n) => answer('gte', n));
  await withHostFetch(s, async () => {
    const v = await embedLine('x'.repeat(5000));
    assertEquals(v?.length, 384);
    assertEquals(s.calls[0].body.space, 'gte');
    assertEquals(s.calls[0].body.texts[0].length, 1200);
    const t = await embedLineText('hello');
    assertEquals(t?.startsWith('[1,0,'), true);
  });
});

Deno.test('with the switch off, outside the edge runtime embedLine is null and the host is never asked', async () => {
  fresh();
  const s = spy((n) => answer('gte', n));
  const real = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify([]), { status: 200 })) as typeof fetch;
  try { assertEquals(await embedLine('hello'), null); } finally { globalThis.fetch = real; }
  assertEquals(s.calls.length, 0);
});

Deno.test('the seats reach the host directly (no embed_ml hop), and a host that is down opens one cool-off, not one per text', async () => {
  fresh();
  const ok = spy((n) => answer('ml', n));
  const admin = { from: () => { throw new Error('the credential for embed_ml must not be read on the host path'); } };
  await withHostFetch(ok, async () => {
    const v = await embedQueryMlRemote(admin, 'مرحبا', 'case_recall:test', 8_000);
    assertEquals(v?.length, 384);
    assertEquals(ok.calls.length, 1);
    assertEquals(ok.calls[0].body.space, 'ml');
  });
  fresh();
  let asked = 0;
  const down = spy(() => { asked++; return new Response('x', { status: 503 }); });
  const why: string[] = [];
  await withHostFetch(down, async () => {
    assertEquals(await embedGteRemote(admin, 'a', 'test', 8_000, (r) => why.push(r)), null);
    assertEquals(await embedGteRemote(admin, 'b', 'test', 8_000, (r) => why.push(r)), null);
  });
  assertEquals(asked, 1);
  assertEquals(/inference_host_http_503/.test(why[0]) && /cooling_off/.test(why[1]), true, why.join(' | '));
});
