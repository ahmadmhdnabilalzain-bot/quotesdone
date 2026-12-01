// ai_gateway/anthropic_direct.ts — the Anthropic Messages API as a second provider behind the gateway (1 Dec 2026).
//
// WHY: the founder's Claude Ultra plan carries USD 200 a month of Claude API credit (Anthropic's "API credits for Max,
// Ultra and Team plans", claimed by linking a Console organisation), and he asked for the paid inference that goes
// through OpenRouter to use it. The gateway stays the ONE door (scripts/checks/no_edge_function_calls_a_provider_directly):
// this module is part of the door, not a bypass of it.
//
// HOW: the gateway builds ONE OpenRouter-shaped payload per ladder attempt (model, max_tokens, messages, reasoning,
// tools, tool_choice, stream). This module turns that payload into a Messages API request and turns the answer back
// into the OpenRouter/OpenAI shape the rest of handle.ts already reads (choices[0].message, finish_reason,
// usage.prompt_tokens, prompt_tokens_details.cached_tokens). Nothing below the call site changes: the ledger, the
// breaker, the empty-completion rule and the streaming tap read the same fields they always did.
//
// WHAT THE CALLER MUST KNOW:
//   * It is OFF unless decision_policy 'anthropic_direct_enabled' is true AND app_secrets 'anthropic_api_key' exists.
//   * A failure of ANY kind (credit out, rate limit, 5xx, a request this module cannot express) returns {ok:false}
//     and the gateway sends the SAME model to OpenRouter in the same attempt. Credit out is the expected failure: the
//     credit expires every billing cycle and does not roll over, and a prepaid balance that reaches zero stops requests.
//   * Audio, OpenRouter plugins and non-Claude models never come here (directOk in handle.ts).
//   * The ledger keeps the OpenRouter model id ('anthropic/claude-haiku-5.5') so model_rate prices it unchanged; the
//     provider is named in the row's model_selected_because. No `usage.cost` is returned by Anthropic, so
//     cost_usd_reported stays null and the derived price (fn_model_cost_usd) is the figure, exactly as for any call
//     whose charge was not reported.
//
// prevented by: ai_gateway/anthropic_direct.test.ts

// deno-lint-ignore no-explicit-any
export type Json = Record<string, any>;

/** A request this module cannot express (audio, an unknown content part). The gateway sends it to OpenRouter. */
export class Unsupported extends Error {}

export const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
// The long-standing stable version string. A newer anthropic-version changes behaviour (it removes sampling parameters
// on every model), so it is moved on purpose, with the migration guide open, never by accident.
export const ANTHROPIC_VERSION = '2023-06-01';

const CLAUDE_ID = /^claude-(opus|sonnet|haiku|fable|mythos)-\d+(-\d+)?$/;

/** 'anthropic/claude-sonnet-5.5' -> 'claude-sonnet-5-5'. Null when the id is not an Anthropic model id this module knows
 *  ('claude-haiku-latest' is an OpenRouter alias, not an Anthropic id), so the call stays on OpenRouter. */
export function anthropicModelId(model: string): string | null {
  const m = String(model || '').replace(/^anthropic\//, '').split(':')[0].replace(/\./g, '-');
  return CLAUDE_ID.test(m) ? m : null;
}

const DATA_URL = /^data:([^;,]+);base64,([\s\S]*)$/;

function textBlock(text: unknown, cache?: unknown): Json | null {
  const t = typeof text === 'string' ? text : String(text ?? '');
  if (!t) return null;   // the API refuses an empty text block
  const b: Json = { type: 'text', text: t };
  if (cache) b.cache_control = cache;
  return b;
}

function blocksOf(content: unknown): Json[] {
  if (content == null) return [];
  if (typeof content === 'string') { const b = textBlock(content); return b ? [b] : []; }
  if (!Array.isArray(content)) throw new Unsupported('content is neither text nor parts');
  const out: Json[] = [];
  for (const p of content as Json[]) {
    const t = String(p?.type ?? '');
    if (t === 'text') { const b = textBlock(p.text, p.cache_control); if (b) out.push(b); }
    else if (t === 'image_url' || t === 'image') {
      const url = String(typeof p.image_url === 'string' ? p.image_url : p.image_url?.url ?? '');
      const d = DATA_URL.exec(url);
      if (d) out.push({ type: 'image', source: { type: 'base64', media_type: d[1], data: d[2] } });
      else if (/^https?:\/\//.test(url)) out.push({ type: 'image', source: { type: 'url', url } });
      else throw new Unsupported('image without a data or http url');
    } else if (t === 'file') {
      const d = DATA_URL.exec(String(p.file?.file_data ?? ''));
      if (d && d[1] === 'application/pdf') out.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: d[2] } });
      else throw new Unsupported('file part that is not a base64 pdf');
    } else throw new Unsupported('content part ' + (t || '(none)'));   // input_audio, audio, anything new
  }
  return out;
}

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

/** The OpenRouter-shaped payload the gateway built -> a Messages API request body. Throws Unsupported. */
export function toAnthropicRequest(payload: Json): Json {
  const model = anthropicModelId(String(payload.model));
  if (!model) throw new Unsupported('not an Anthropic model id: ' + String(payload.model));
  // response_format (json_object / json_schema) is DROPPED, not refused (advisor, 1 Dec 2026): there is no OpenRouter left to constrain it, ten callers
  // send it, and each keeps the fence-stripping parser it already had for a model that lacks it (request_shape.ts does the same). The reply is
  // unconstrained; the provider note on the ledger row says so.
  const system: Json[] = [];
  const messages: Json[] = [];

  for (const m of (payload.messages ?? []) as Json[]) {
    const role = String(m?.role ?? '');
    if (role === 'system') { system.push(...blocksOf(m.content)); continue; }
    // A MULTI-TURN TOOL LOOP STAYS ON OPENROUTER (independent review, 1 Dec 2026). Claude thinks by default on every current model, and a
    // conversation that replays an assistant tool_use turn needs that turn's thinking block back; the gateway's history does not carry
    // it, so Anthropic may answer 400 ("expected a thinking block before tool_use"). Unverified against the live API, so refused here until
    // a live check shows otherwise. A FIRST turn that merely offers tools is fine.
    if (role === 'tool') throw new Unsupported('tool result in history (multi-turn tool loop)');
    if (role === 'assistant') {
      if (Array.isArray(m.tool_calls) && m.tool_calls.length) throw new Unsupported('assistant tool call in history (multi-turn tool loop)');
      const blocks = blocksOf(m.content);
      if (blocks.length) messages.push({ role: 'assistant', content: blocks });
    } else if (role === 'user') {
      const blocks = blocksOf(m.content);
      if (blocks.length) messages.push({ role: 'user', content: blocks });
    } else throw new Unsupported('message role ' + role);
  }

  const req: Json = { model, max_tokens: Number(payload.max_tokens), messages };
  if (system.length) req.system = system;
  if (Array.isArray(payload.tools) && payload.tools.length) {
    req.tools = (payload.tools as Json[]).map((t) => ({
      name: String(t.function?.name ?? t.name ?? ''), description: String(t.function?.description ?? t.description ?? ''),
      input_schema: t.function?.parameters ?? t.input_schema ?? { type: 'object', properties: {} },
    }));
    // Forced tool use ('required', a named function) is a 400 on the 5.5 generation, so every choice is 'auto' except an
    // explicit 'none'. The prompt names the tool; the gateway's empty-completion rule catches a model that answers in prose.
    req.tool_choice = payload.tool_choice === 'none' ? { type: 'none' } : { type: 'auto' };
  }
  // Effort is output_config.effort on Anthropic (not reasoning.effort). Thinking is left at the model's own default
  // (adaptive on every current model); the gateway already added THINKING_HEADROOM to max_tokens.
  const eff = String(payload.reasoning?.effort ?? '');
  if (EFFORTS.includes(eff)) req.output_config = { effort: eff };
  if (payload.stream === true) req.stream = true;
  // No temperature (rejected on these models) and no OpenRouter fields (provider, usage, plugins): none of them exists here.
  return req;
}

const FINISH: Record<string, string> = { end_turn: 'stop', stop_sequence: 'stop', pause_turn: 'stop', max_tokens: 'length', tool_use: 'tool_calls', refusal: 'content_filter' };

/** Anthropic reports input_tokens WITHOUT the cached part; OpenRouter's prompt_tokens INCLUDES it. The ledger and the
 *  cost function read the OpenRouter meaning, so the three are summed here. */
export function usageOf(u: Json | null | undefined): Json {
  const read = Number(u?.cache_read_input_tokens ?? 0) || 0;
  const write = Number(u?.cache_creation_input_tokens ?? 0) || 0;
  const input = Number(u?.input_tokens ?? 0) || 0;
  const out = Number(u?.output_tokens ?? 0) || 0;
  return { prompt_tokens: input + read + write, completion_tokens: out, total_tokens: input + read + write + out,
    prompt_tokens_details: { cached_tokens: read, cache_write_tokens: write } };
}

/** A Messages API answer -> the chat.completion shape handle.ts reads. */
export function fromAnthropicResponse(j: Json): Json {
  const blocks = Array.isArray(j?.content) ? j.content as Json[] : [];
  const text = blocks.filter((b) => b?.type === 'text').map((b) => String(b.text ?? '')).join('');
  const calls = blocks.filter((b) => b?.type === 'tool_use').map((b, i) => ({
    index: i, id: String(b.id), type: 'function', function: { name: String(b.name), arguments: JSON.stringify(b.input ?? {}) } }));
  const msg: Json = { role: 'assistant', content: text };
  if (calls.length) msg.tool_calls = calls;
  const stop = String(j?.stop_reason ?? '');
  return { id: j?.id ?? null, object: 'chat.completion', model: j?.model,
    choices: [{ index: 0, message: msg, finish_reason: FINISH[stop] ?? (stop || 'stop'), native_finish_reason: stop || null }],
    usage: usageOf(j?.usage) };
}

// ---- streaming: Anthropic SSE -> OpenAI-style SSE, with the usage in the last chunk (what tapUsage reads) --------

export interface StreamState { id: string | null; model: string | null; usage: Json; stop: string | null; tools: Map<number, number>; nextTool: number }
export const newStreamState = (): StreamState => ({ id: null, model: null, usage: {}, stop: null, tools: new Map(), nextTool: 0 });

const chunk = (s: StreamState, delta: Json, finish: string | null = null, usage?: Json): string =>
  'data: ' + JSON.stringify({ id: s.id, object: 'chat.completion.chunk', model: s.model,
    choices: [{ index: 0, delta, finish_reason: finish }], ...(usage ? { usage } : {}) }) + '\n\n';

/** One parsed Anthropic event -> zero or more OpenAI SSE frames. Pure, so it is tested without a network. */
export function translateEvent(s: StreamState, ev: Json): string[] {
  const out: string[] = [];
  switch (ev?.type) {
    case 'message_start':
      s.id = ev.message?.id ?? null; s.model = ev.message?.model ?? null; s.usage = { ...(ev.message?.usage ?? {}) };
      out.push(chunk(s, { role: 'assistant', content: '' }));
      break;
    case 'content_block_start':
      if (ev.content_block?.type === 'tool_use') {
        const k = s.nextTool++; s.tools.set(Number(ev.index), k);
        out.push(chunk(s, { tool_calls: [{ index: k, id: ev.content_block.id, type: 'function', function: { name: ev.content_block.name, arguments: '' } }] }));
      }
      break;
    case 'content_block_delta': {
      const d = ev.delta ?? {};
      if (d.type === 'text_delta' && d.text) out.push(chunk(s, { content: String(d.text) }));
      else if (d.type === 'input_json_delta') {
        const k = s.tools.get(Number(ev.index));
        if (k != null) out.push(chunk(s, { tool_calls: [{ index: k, function: { arguments: String(d.partial_json ?? '') } }] }));
      }   // thinking_delta and signature_delta are never shown to a caller
      break;
    }
    case 'message_delta':
      if (ev.delta?.stop_reason) s.stop = String(ev.delta.stop_reason);
      if (ev.usage) s.usage = { ...s.usage, ...ev.usage };
      break;
    case 'message_stop':
      out.push(chunk(s, {}, FINISH[s.stop ?? ''] ?? (s.stop || 'stop'), usageOf(s.usage)));
      out.push('data: [DONE]\n\n');
      break;
    case 'error':
      out.push('data: ' + JSON.stringify({ error: ev.error ?? { message: 'upstream stream error' } }) + '\n\n');
      break;
  }
  return out;
}

export function anthropicStreamToOpenAI(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const src = body.getReader(); const dec = new TextDecoder(); const enc = new TextEncoder();
  const st = newStreamState(); let buf = '';
  const drain = (flush: boolean): string[] => {
    const frames: string[] = [];
    const take = (raw: string) => {
      const data = raw.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
      if (!data) return;   // 'event: ping' frames and blanks carry no data line
      try { frames.push(...translateEvent(st, JSON.parse(data))); } catch (_e) { /* a partial or foreign frame */ }
    };
    let k: number;
    while ((k = buf.indexOf('\n\n')) >= 0) { const raw = buf.slice(0, k); buf = buf.slice(k + 2); take(raw); }
    if (flush && buf.trim()) { take(buf); buf = ''; }
    return frames;
  };
  return new ReadableStream<Uint8Array>({
    async pull(c) {
      // KEEP READING UNTIL A FRAME IS READY OR THE SOURCE ENDS. A read that ends mid-frame yields nothing to queue, and a
      // pull that queues nothing is never called again: the stream would stall with the caller waiting (found by the
      // 'bytes split mid-frame' test, 1 Dec 2026).
      try {
        while (true) {
          const { done, value } = await src.read();
          if (done) { for (const f of drain(true)) c.enqueue(enc.encode(f)); c.close(); return; }
          buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          const frames = drain(false);
          if (frames.length) { for (const f of frames) c.enqueue(enc.encode(f)); return; }
        }
      } catch (e) { c.error(e); }
    },
    async cancel(reason) { try { await src.cancel(reason); } catch (_e) { /* already closed */ } },
  });
}

/** Reads until the first complete SSE event, returns the error text when that event is an `error`, and hands back a stream that
 *  replays the bytes already read. */
export async function peekFirstEvent(body: ReadableStream<Uint8Array>, wall: AbortSignal): Promise<{ error: string | null; body: ReadableStream<Uint8Array> }> {
  const reader = body.getReader(); const dec = new TextDecoder();
  const held: Uint8Array[] = []; let text = ''; let error: string | null = null;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      held.push(value); text += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      const k = text.indexOf('\n\n');
      if (k < 0) continue;
      const data = text.slice(0, k).split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
      try { const ev = JSON.parse(data); if (ev?.type === 'error') error = String(ev.error?.message ?? ev.error?.type ?? 'error').slice(0, 150); } catch (_e) { /* not json: pass it on */ }
      break;
    }
  } catch (e) { if (wall.aborted) throw e; error = 'read failed: ' + String((e as Error)?.message || e).slice(0, 100); }
  if (error) { try { await reader.cancel(); } catch (_e) { /* closing */ } }
  const replay = new ReadableStream<Uint8Array>({
    start(c) { for (const b of held) c.enqueue(b); },
    async pull(c) { try { const { done, value } = await reader.read(); if (done) c.close(); else c.enqueue(value); } catch (e) { c.error(e); } },
    async cancel(reason) { try { await reader.cancel(reason); } catch (_e) { /* closing */ } },
  });
  return { error, body: replay };
}

// ---- the call ------------------------------------------------------------------------------------------------------

/** `refusal`: the request cannot be expressed to Anthropic at all. That says nothing about the MODEL, so the gateway must never count it against one. */
export type DirectOut = { ok: true; res: Response } | { ok: false; why: string; status: number | null; refusal?: boolean };

/** Thrown by the gateway for a refusal when there is no OpenRouter to send the request to: it is not a failed attempt of any model. */
export class NotExpressible extends Error {}

// A REFUSAL IS REMEMBERED, SO THE NEXT CALLS DO NOT PAY A ROUND TRIP TO LEARN IT AGAIN (independent review, 1 Dec 2026). Credit out is the
// expected failure and lasts until the next monthly credit; a deterministic 400 would otherwise repeat on every request. Per isolate, in
// memory, never stored: a new worker simply tries once.
let pausedUntil = 0;
export const resetDirectPause = () => { pausedUntil = 0; };
// ACCOUNT-LEVEL REFUSALS ONLY (advisor review, 1 Dec 2026). A 400 about ONE payload must not switch Anthropic off for every caller,
// so only credit/auth (5 minutes) and rate/overload (30 s) pause the provider; anything else is tried again on the next request.
const pauseFor = (status: number | null, why: string): number =>
  (status === 401 || status === 402 || status === 403 || /credit balance/i.test(why)) ? 5 * 60_000
  : (status === 429 || status === 529) ? 30_000 : 0;

export interface DirectIn {
  payload: Json; key: string;
  signal: AbortSignal;   // this call's own: the gateway gives it a share of the time left, so a slow failure leaves the fallback some
  wall?: AbortSignal;    // the gateway's wall for the whole attempt; defaults to `signal`
  f?: typeof fetch; now?: () => number;
}

/** One Messages API call. {ok:false} for ANY refusal or failure, so the gateway can send the same model to OpenRouter.
 *  The wall's own abort is re-thrown: a call that ran out of the caller's time must not start a second one. */
export async function callAnthropic(i: DirectIn): Promise<DirectOut> {
  const wall = i.wall ?? i.signal;
  const now = i.now ?? Date.now;
  const t0 = now();
  if (now() < pausedUntil) return { ok: false, why: 'paused after a recent refusal, not tried', status: null };
  // fn_classify_llm_failure knows OpenRouter's wording ("insufficient_credit", "can only afford"), not Anthropic's "credit balance is too low"; without the
  // prefix a credit-out filed as a generic provider error. The prefix makes the existing classifier read it as billing, with no database change.
  const fail = (why: string, status: number | null, refusal = false): DirectOut => {
    if (/credit balance/i.test(why)) why = 'insufficient_credit: ' + why;
    const p = pauseFor(status, why); if (p) pausedUntil = now() + p;
    return { ok: false, why, status, refusal };
  };
  let body: Json;
  try { body = toAnthropicRequest(i.payload); }
  catch (e) { if (e instanceof Unsupported) return { ok: false, why: 'not expressible: ' + e.message, status: null, refusal: true }; throw e; }
  let r: Response;
  try {
    r = await (i.f ?? fetch)(ANTHROPIC_URL, {
      method: 'POST', signal: i.signal, body: JSON.stringify(body),
      headers: { 'x-api-key': i.key, 'anthropic-version': ANTHROPIC_VERSION, 'content-type': 'application/json' },
    });
  } catch (e) {
    // OUR OWN WALL IS NOT A NETWORK FAULT (it_engineer, 10 Nov 2026): said as what it is, so the ledger never reads it as the model's failure
    if (wall.aborted) throw new Error('gateway_wall: aborted after ' + (now() - t0) + ' ms at the budget the caller declared; no response headers had come');
    return fail('network: ' + String((e as Error)?.message || e).slice(0, 150), null);
  }
  if (!r.ok) {
    const t = (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200);
    return fail('HTTP ' + r.status + ': ' + t, r.status);
  }
  const headers = { 'x-qd-provider': 'anthropic' };
  if (body.stream === true && r.body) {
    // A 200 can still open with an error event (overloaded). Read to the first event before promising a stream, so that case falls back too.
    const peek = await peekFirstEvent(r.body, wall);
    if (peek.error) return fail('stream opened with an error: ' + peek.error, null);
    return { ok: true, res: new Response(anthropicStreamToOpenAI(peek.body), { status: 200, headers: { ...headers, 'content-type': 'text/event-stream' } }) };
  }
  let j: Json;
  try { j = await r.json(); }
  catch (e) {
    // headers came and the body did not: the attempt's own wall cut a model still writing (it_engineer, 10 Nov 2026), said as such
    if (wall.aborted) throw new Error('gateway_wall: aborted after ' + (now() - t0) + ' ms at the budget the caller declared; HTTP ' + r.status + ' headers had come, the body had not');
    // A 200 whose body is not JSON (an HTML page from a proxy) is the provider ANSWERING WITH NOTHING: an empty completion, the model is up,
    // never an outage and never a licence for a code-written reply (ledger 1339; drill "format"). Only a failed READ is a failure.
    if (e instanceof SyntaxError) return { ok: true, res: new Response(JSON.stringify({ id: null, choices: [{ index: 0, message: { role: 'assistant', content: '' }, finish_reason: 'stop' }], usage: {} }), { status: 200, headers: { ...headers, 'content-type': 'application/json' } }) };
    return fail('body unreadable: ' + String((e as Error)?.message || e).slice(0, 120), null);
  }
  return { ok: true, res: new Response(JSON.stringify(fromAnthropicResponse(j)), { status: 200, headers: { ...headers, 'content-type': 'application/json' } }) };
}

/** Which attempts may try Anthropic. Claude only, no audio, no web-search plugin. */
export function directOk(model: string, caps: string[], plugins: unknown): boolean {
  // OpenRouter's `file-parser` plugin only turns a PDF into pages for a model that cannot read one; Claude takes the base64 PDF itself
  // (blocksOf), so that one plugin is let through. A web-search plugin is not: nothing here can search the web.
  const onlyFileParser = !Array.isArray(plugins) || plugins.every((p) => String((p as { id?: unknown })?.id ?? '') === 'file-parser');
  return anthropicModelId(model) != null && !caps.includes('audio') && onlyFileParser;
}

/** An attempt Anthropic did not answer, or could not be asked (another vendor's model, audio, a web-search plugin), is a FAILED attempt with its
 *  reason, shaped like a provider's own error so the ladder, the breaker and the ledger read it as they always do. There is no second provider. */
export function noProviderResponse(model: string, direct: DirectOut | null): Response {
  const status = direct && !direct.ok && direct.status ? direct.status : 502;
  const why = direct && !direct.ok ? direct.why : 'no provider for ' + model + ': it is not an Anthropic model, or the request cannot be expressed to Anthropic (audio, a web-search plugin)';
  return new Response(JSON.stringify({ error: { message: why.slice(0, 200), code: status } }), { status, headers: { 'content-type': 'application/json', 'x-qd-provider': 'none' } });
}
