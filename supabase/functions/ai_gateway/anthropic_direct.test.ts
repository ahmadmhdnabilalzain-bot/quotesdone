// ai_gateway/anthropic_direct.test.ts — the Anthropic provider adapter, proved with no network and no key.
//   deno test -A supabase/functions/ai_gateway/anthropic_direct.test.ts
import { assert, assertEquals, assertRejects } from 'jsr:@std/assert@1';
import {
  anthropicModelId, anthropicStreamToOpenAI, callAnthropic, directOk, fromAnthropicResponse, noProviderResponse,
  newStreamState, resetDirectPause, toAnthropicRequest, translateEvent, usageOf,
} from './anthropic_direct.ts';

Deno.test('model ids: OpenRouter ids map to Anthropic ids, aliases and other vendors do not', () => {
  assertEquals(anthropicModelId('anthropic/claude-sonnet-5.5'), 'claude-sonnet-5-5');
  assertEquals(anthropicModelId('anthropic/claude-haiku-5.5'), 'claude-haiku-5-5');
  assertEquals(anthropicModelId('anthropic/claude-opus-5.5'), 'claude-opus-5-5');
  assertEquals(anthropicModelId('anthropic/claude-sonnet-5'), 'claude-sonnet-5');
  assertEquals(anthropicModelId('anthropic/claude-opus-4.8'), 'claude-opus-4-8');
  assertEquals(anthropicModelId('anthropic/claude-haiku-latest'), null);   // an OpenRouter alias, not an Anthropic id
  assertEquals(anthropicModelId('openai/gpt-6-luna-pro'), null);
  assertEquals(anthropicModelId('google/gemini-3.8-flash'), null);
});

Deno.test('request: system messages are hoisted with their cache_control, order kept', () => {
  const r = toAnthropicRequest({
    model: 'anthropic/claude-sonnet-5.5', max_tokens: 5000, reasoning: { effort: 'high' }, temperature: 0.7, provider: { data_collection: 'deny' }, usage: { include: true },
    messages: [
      { role: 'system', content: [{ type: 'text', text: 'shared brief', cache_control: { type: 'ephemeral', ttl: '1h' } }, { type: 'text', text: 'stable half' }] },
      { role: 'user', content: 'hello' },
    ],
  });
  assertEquals(r.model, 'claude-sonnet-5-5');
  assertEquals(r.max_tokens, 5000);
  assertEquals(r.system, [{ type: 'text', text: 'shared brief', cache_control: { type: 'ephemeral', ttl: '1h' } }, { type: 'text', text: 'stable half' }]);
  assertEquals(r.messages, [{ role: 'user', content: [{ type: 'text', text: 'hello' }] }]);
  assertEquals(r.output_config, { effort: 'high' });
  for (const k of ['temperature', 'provider', 'usage', 'reasoning']) assert(!(k in r), k + ' must not be sent to Anthropic');
});

Deno.test('request: empty text is dropped, a data-url image becomes base64, an http image a url', () => {
  const r = toAnthropicRequest({
    model: 'anthropic/claude-haiku-5.5', max_tokens: 100,
    messages: [{ role: 'user', content: [
      { type: 'text', text: '' },
      { type: 'text', text: 'what is this' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,QUJD' } },
      { type: 'image_url', image_url: { url: 'https://example.invalid/a.jpg' } },
    ] }],
  });
  assertEquals(r.messages[0].content, [
    { type: 'text', text: 'what is this' },
    { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'QUJD' } },
    { type: 'image', source: { type: 'url', url: 'https://example.invalid/a.jpg' } },
  ]);
});

Deno.test('request: a FIRST turn that offers tools maps them and never forces one', () => {
  const r = toAnthropicRequest({
    model: 'anthropic/claude-opus-5.5', max_tokens: 100, tool_choice: 'required',
    tools: [{ type: 'function', function: { name: 'lookup', description: 'find it', parameters: { type: 'object', properties: { q: { type: 'string' } } } } }],
    messages: [{ role: 'user', content: 'find two things' }],
  });
  assertEquals(r.tools, [{ name: 'lookup', description: 'find it', input_schema: { type: 'object', properties: { q: { type: 'string' } } } }]);
  assertEquals(r.tool_choice, { type: 'auto' });   // forced tool use is a 400 on the 5.5 generation
});

Deno.test('request: a multi-turn tool loop stays on OpenRouter (review finding: thinking blocks are not carried, unverified live)', () => {
  const asst = { role: 'assistant', content: null, tool_calls: [{ id: 't1', type: 'function', function: { name: 'lookup', arguments: '{}' } }] };
  for (const messages of [
    [{ role: 'user', content: 'x' }, asst],
    [{ role: 'user', content: 'x' }, { role: 'tool', tool_call_id: 't1', content: 'A' }],
  ]) {
    let threw = false;
    try { toAnthropicRequest({ model: 'anthropic/claude-sonnet-5.5', max_tokens: 10, messages }); } catch (_e) { threw = true; }
    assert(threw);
  }
});

Deno.test('request: response_format is dropped, never refused and never forwarded (no OpenRouter is left to constrain it)', () => {
  const r = toAnthropicRequest({ model: 'anthropic/claude-haiku-5.5', max_tokens: 10, response_format: { type: 'json_schema', json_schema: {} }, messages: [{ role: 'user', content: 'x' }] });
  assert(!('response_format' in r) && !('output_config' in r));
});

Deno.test('request: audio, an unknown part and a non-Claude model are refused, never half-sent', () => {
  const base = { model: 'anthropic/claude-sonnet-5.5', max_tokens: 10 };
  for (const part of [{ type: 'input_audio', input_audio: { data: 'x', format: 'wav' } }, { type: 'mystery' }]) {
    let threw = false;
    try { toAnthropicRequest({ ...base, messages: [{ role: 'user', content: [part] }] }); } catch (_e) { threw = true; }
    assert(threw, 'part ' + part.type);
  }
  let threw = false;
  try { toAnthropicRequest({ model: 'openai/gpt-6-luna-pro', max_tokens: 10, messages: [] }); } catch (_e) { threw = true; }
  assert(threw);
});

Deno.test('usage: prompt_tokens INCLUDES the cached part, as OpenRouter reports it and the ledger reads it', () => {
  const u = usageOf({ input_tokens: 100, cache_read_input_tokens: 2000, cache_creation_input_tokens: 300, output_tokens: 50 });
  assertEquals(u.prompt_tokens, 2400);
  assertEquals(u.completion_tokens, 50);
  assertEquals(u.prompt_tokens_details, { cached_tokens: 2000, cache_write_tokens: 300 });
});

Deno.test('response: text, tool calls and the finish reasons map to the shape handle.ts reads', () => {
  const t = fromAnthropicResponse({ id: 'msg_1', model: 'claude-haiku-5-5', stop_reason: 'end_turn',
    content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'Hello ' }, { type: 'text', text: 'there' }],
    usage: { input_tokens: 10, output_tokens: 4 } });
  assertEquals(t.choices[0].message.content, 'Hello there');
  assertEquals(t.choices[0].finish_reason, 'stop');
  assertEquals(t.id, 'msg_1');
  const c = fromAnthropicResponse({ id: 'msg_2', stop_reason: 'tool_use', usage: {},
    content: [{ type: 'tool_use', id: 'tu1', name: 'lookup', input: { q: 'x' } }] });
  assertEquals(c.choices[0].message.tool_calls[0].function, { name: 'lookup', arguments: '{"q":"x"}' });
  assertEquals(c.choices[0].finish_reason, 'tool_calls');
  assertEquals(fromAnthropicResponse({ stop_reason: 'max_tokens', content: [], usage: {} }).choices[0].finish_reason, 'length');
  assertEquals(fromAnthropicResponse({ stop_reason: 'refusal', content: [], usage: {} }).choices[0].finish_reason, 'content_filter');
  assertEquals(fromAnthropicResponse({ stop_reason: 'end_turn', content: [], usage: {} }).choices[0].message.content, '');   // an empty completion stays empty, the gateway's rule decides
});

Deno.test('stream: text deltas then one final chunk that carries finish_reason AND usage (what tapUsage reads)', () => {
  const s = newStreamState();
  const frames: string[] = [];
  for (const ev of [
    { type: 'message_start', message: { id: 'msg_s', model: 'claude-haiku-5-5', usage: { input_tokens: 12, cache_read_input_tokens: 100, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'thinking' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'secret' } },
    { type: 'content_block_start', index: 1, content_block: { type: 'text' } },
    { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'Hi' } },
    { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: ' you' } },
    { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 7 } },
    { type: 'message_stop' },
  ]) frames.push(...translateEvent(s, ev));
  const data = frames.filter((f) => f !== 'data: [DONE]\n\n').map((f) => JSON.parse(f.slice(5)));
  assertEquals(data.map((d) => d.choices[0].delta.content).filter(Boolean), ['', 'Hi', ' you'].filter(Boolean));
  assert(!JSON.stringify(data).includes('secret'), 'thinking text is never shown');
  const last = data[data.length - 1];
  assertEquals(last.choices[0].finish_reason, 'stop');
  assertEquals(last.usage.prompt_tokens, 112);
  assertEquals(last.usage.completion_tokens, 7);
  assertEquals(last.usage.prompt_tokens_details.cached_tokens, 100);
  assertEquals(frames[frames.length - 1], 'data: [DONE]\n\n');
});

Deno.test('stream: a streamed tool call arrives as tool_calls deltas with its id and name first', () => {
  const s = newStreamState();
  const f = [
    { type: 'message_start', message: { id: 'm', usage: {} } },
    { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'tu9', name: 'lookup' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{"q":' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '"z"}' } },
    { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 3 } },
    { type: 'message_stop' },
  ].flatMap((e) => translateEvent(s, e)).filter((x) => x.includes('tool_calls') || x.includes('finish_reason":"tool_calls'));
  const first = JSON.parse(f[0].slice(5)).choices[0].delta.tool_calls[0];
  assertEquals([first.id, first.function.name], ['tu9', 'lookup']);
  const args = f.slice(1, 3).map((x) => JSON.parse(x.slice(5)).choices[0].delta.tool_calls[0].function.arguments).join('');
  assertEquals(args, '{"q":"z"}');
});

Deno.test('stream: bytes split mid-frame still translate (the wrapper, end to end)', async () => {
  const raw = 'event: message_start\ndata: {"type":"message_start","message":{"id":"m","usage":{"input_tokens":5}}}\n\n'
    + 'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"ok"}}\n\n'
    + 'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":2}}\n\n'
    + 'event: message_stop\ndata: {"type":"message_stop"}\n\n';
  const bytes = new TextEncoder().encode(raw);
  const src = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(bytes.slice(0, 77)); c.enqueue(bytes.slice(77, 190)); c.enqueue(bytes.slice(190)); c.close(); } });
  const text = await new Response(anthropicStreamToOpenAI(src)).text();
  assert(text.includes('"content":"ok"'));
  assert(text.includes('"prompt_tokens":5'));
  assert(text.trim().endsWith('data: [DONE]'));
});

function fakeFetch(status: number, body: unknown, seen?: { req?: Request }): typeof fetch {
  return ((input: Request | URL | string, init?: RequestInit) => {
    if (seen) seen.req = new Request(input as string, init);
    return Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
  }) as typeof fetch;
}
const PAYLOAD = { model: 'anthropic/claude-haiku-5.5', max_tokens: 100, messages: [{ role: 'user', content: 'hi' }] };

Deno.test('call: success is translated, carries the provider header, and sends the key and version headers', async () => {
  resetDirectPause();
  const seen: { req?: Request } = {};
  const out = await callAnthropic({ payload: PAYLOAD, key: 'sk-ant-test', signal: new AbortController().signal,
    f: fakeFetch(200, { id: 'm', stop_reason: 'end_turn', content: [{ type: 'text', text: 'yo' }], usage: { input_tokens: 3, output_tokens: 1 } }, seen) });
  assert(out.ok);
  if (out.ok) {
    assertEquals(out.res.headers.get('x-qd-provider'), 'anthropic');
    assertEquals((await out.res.json()).choices[0].message.content, 'yo');
  }
  assertEquals(seen.req?.url, 'https://api.anthropic.com/v1/messages');
  assertEquals(seen.req?.headers.get('x-api-key'), 'sk-ant-test');
  assertEquals(seen.req?.headers.get('anthropic-version'), '2023-06-01');
});

Deno.test('call: every failure is {ok:false} so the gateway can send the same model to OpenRouter', async () => {
  const sig = new AbortController().signal;
  resetDirectPause();
  const credit = await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig,
    f: fakeFetch(400, { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' } }) });
  assert(!credit.ok && credit.status === 400 && credit.why.includes('credit balance is too low'));
  assert(!credit.ok && credit.why.startsWith('insufficient_credit:'), 'the classifier reads billing by that word');
  for (const st of [401, 402, 403, 429, 500, 529]) {
    resetDirectPause();
    const o = await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig, f: fakeFetch(st, 'x') });
    assert(!o.ok && o.status === st, 'status ' + st);
  }
  resetDirectPause();
  const net = await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig, f: (() => Promise.reject(new Error('socket hang up'))) as typeof fetch });
  assert(!net.ok && net.status === null && net.why.startsWith('network:'));
  resetDirectPause();
  const audio = await callAnthropic({ payload: { ...PAYLOAD, messages: [{ role: 'user', content: [{ type: 'input_audio', input_audio: {} }] }] }, key: 'k', signal: sig, f: fakeFetch(200, {}) });
  assert(!audio.ok && audio.why.startsWith('not expressible') && audio.refusal === true, 'a refusal says so');
});

Deno.test('call: a 200 whose body is not JSON is an EMPTY ANSWER (the model is up, never an outage); a body cut by a failed read is a failure', async () => {
  resetDirectPause();
  const html = (() => Promise.resolve(new Response('<html>bad gateway page</html>', { status: 200 }))) as typeof fetch;
  const o = await callAnthropic({ payload: PAYLOAD, key: 'k', signal: new AbortController().signal, f: html });
  assert(o.ok, 'an unreadable 200 body is read as an empty completion');
  if (o.ok) assertEquals((await o.res.json()).choices[0].message.content, '');
  resetDirectPause();
  const cut = (() => Promise.resolve({ ok: true, status: 200, body: null, json: () => Promise.reject(new TypeError('connection reset')), text: () => Promise.resolve('') } as unknown as Response)) as typeof fetch;
  const c = await callAnthropic({ payload: PAYLOAD, key: 'k', signal: new AbortController().signal, f: cut });
  assert(!c.ok && c.why.startsWith('body unreadable'), JSON.stringify(c));
});

Deno.test('call: a stream that opens with an error event falls back (review finding), and a good stream is replayed whole', async () => {
  resetDirectPause();
  const sse = (txt: string) => (() => Promise.resolve(new Response(txt, { status: 200 }))) as typeof fetch;
  const bad = await callAnthropic({ payload: { ...PAYLOAD, stream: true }, key: 'k', signal: new AbortController().signal,
    f: sse('event: error\ndata: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}\n\n') });
  assert(!bad.ok && bad.why.includes('Overloaded'), JSON.stringify(bad));
  resetDirectPause();
  const good = await callAnthropic({ payload: { ...PAYLOAD, stream: true }, key: 'k', signal: new AbortController().signal,
    f: sse('event: message_start\ndata: {"type":"message_start","message":{"id":"m","usage":{"input_tokens":4}}}\n\n'
      + 'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"fine"}}\n\n'
      + 'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":1}}\n\n'
      + 'event: message_stop\ndata: {"type":"message_stop"}\n\n') });
  assert(good.ok);
  if (good.ok) {
    const t = await good.res.text();
    assert(t.includes('"content":"fine"') && t.includes('"prompt_tokens":4') && t.trim().endsWith('data: [DONE]'), t);
  }
});

Deno.test('call: after a credit refusal the next calls are not even tried for a while, then they are (review finding: no repeated wasted round trip)', async () => {
  resetDirectPause();
  let calls = 0; let clock = 1_000_000;
  const f = (() => { calls++; return Promise.resolve(new Response('{"error":{"message":"Your credit balance is too low to access the Anthropic API."}}', { status: 400 })); }) as typeof fetch;
  const sig = new AbortController().signal; const now = () => clock;
  const first = await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig, f, now });
  assert(!first.ok && calls === 1);
  const second = await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig, f, now });
  assert(!second.ok && calls === 1 && second.why.startsWith('paused'), 'not tried again: ' + calls);
  clock += 5 * 60_000 + 1;
  await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig, f, now });
  assertEquals(calls, 2, 'tried again once the pause is over');
  resetDirectPause();
});

Deno.test('call: a 400 about ONE payload does not pause the provider for everyone (advisor review)', async () => {
  resetDirectPause();
  let calls = 0;
  const f = (() => { calls++; return Promise.resolve(new Response('{"error":{"message":"messages.0: bad"}}', { status: 400 })); }) as typeof fetch;
  const sig = new AbortController().signal;
  await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig, f });
  await callAnthropic({ payload: PAYLOAD, key: 'k', signal: sig, f });
  assertEquals(calls, 2, 'the second request was still tried');
  resetDirectPause();
});

Deno.test('call: a streamed reply that keeps emitting is never cut by a share of the clock (advisor review)', async () => {
  resetDirectPause();
  const enc = new TextEncoder();
  const frames = ['event: message_start\ndata: {"type":"message_start","message":{"id":"m","usage":{"input_tokens":3}}}\n\n',
    ...Array.from({ length: 30 }, (_, i) => `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"w${i} "}}\n\n`),
    'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":30}}\n\n',
    'event: message_stop\ndata: {"type":"message_stop"}\n\n'];
  let i = 0;
  const slow = new ReadableStream<Uint8Array>({ async pull(c) { await new Promise((r) => setTimeout(r, 5)); if (i < frames.length) c.enqueue(enc.encode(frames[i++])); else c.close(); } });
  const o = await callAnthropic({ payload: { ...PAYLOAD, stream: true }, key: 'k', signal: new AbortController().signal, f: (() => Promise.resolve(new Response(slow, { status: 200 }))) as typeof fetch });
  assert(o.ok);
  if (o.ok) { const t = await o.res.text(); assert(t.includes('w29') && t.trim().endsWith('data: [DONE]')); }
});

Deno.test('call: the wall\'s own abort is re-thrown, so a call out of time never starts a second one', async () => {
  resetDirectPause();
  const ac = new AbortController(); ac.abort();
  await assertRejects(() => callAnthropic({ payload: PAYLOAD, key: 'k', signal: ac.signal, f: (() => Promise.reject(new DOMException('aborted', 'AbortError'))) as typeof fetch }));
});

Deno.test('directOk: Claude only, never audio, never a web-search plugin; the file-parser plugin is let through', () => {
  assert(directOk('anthropic/claude-sonnet-5.5', [], [{ id: 'file-parser' }]));
  assert(directOk('anthropic/claude-sonnet-5.5', ['tools'], undefined));
  assert(!directOk('anthropic/claude-sonnet-5.5', ['audio'], undefined));
  assert(!directOk('anthropic/claude-sonnet-5.5', [], [{ id: 'web' }]));
  assert(!directOk('openai/gpt-6-luna-pro', [], undefined));
  assert(!directOk('google/gemini-3.8-flash', ['audio'], undefined));
});

Deno.test('no OpenRouter key: an unanswered attempt is a failed attempt with its reason, never an empty-bearer call (founder cancelling OpenRouter)', async () => {
  const credit = noProviderResponse('anthropic/claude-haiku-5.5', { ok: false, why: 'HTTP 400: credit balance is too low', status: 400 });
  assertEquals(credit.status, 400);
  assert((await credit.json()).error.message.includes('credit balance'));
  const other = noProviderResponse('openai/gpt-6-luna-pro', null);
  assertEquals(other.status, 502);
  assert((await other.json()).error.message.includes('no provider for openai/gpt-6-luna-pro'));
});
