// ai_gateway/provider_stub.ts — TEST HELPER, not a test. The gateway's tests were written against an OpenAI-shaped provider stub (the
// provider answered a chat.completion JSON). The provider is Anthropic now (founder ledger 1745, 1 Dec 2026), whose wire format is the
// Messages API. This module sits between the gateway and each test's stub, so the stubs and the assertions about timeouts, empty answers and
// outages keep testing the same behaviours:
//   chatBodyOf         the Anthropic request the gateway sent, read back as the chat-shaped body the tests assert on
//   anthropicAnswerOf  the chat.completion the stub returned, written as the Anthropic answer the gateway reads
// It is a faithful, small translation and nothing more: a test of the translation itself is anthropic_direct.test.ts.

// deno-lint-ignore no-explicit-any
type J = Record<string, any>;

/** 'claude-sonnet-5-5' -> 'anthropic/claude-sonnet-5.5' (the ids routes and tests name). */
export const routeIdOf = (id: string): string => 'anthropic/' + String(id).replace(/^(claude-[a-z]+)-(\d+)-(\d+)$/, '$1-$2.$3');

export function chatBodyOf(b: J): J {
  const sys = Array.isArray(b.system) ? b.system : b.system ? [{ type: 'text', text: String(b.system) }] : [];
  const out: J = { model: routeIdOf(b.model), max_tokens: b.max_tokens, messages: [...(sys.length ? [{ role: 'system', content: sys }] : []), ...(b.messages ?? [])] };
  if (b.output_config?.effort) out.reasoning = { effort: b.output_config.effort };
  if (b.stream) out.stream = true;
  if (b.tools) out.tools = b.tools;
  return out;
}

export async function anthropicAnswerOf(res: Response): Promise<Response> {
  if (!res.ok) return res;                                             // a refusal or an outage is returned as the stub made it
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('json')) return res;
  const j = await res.clone().json().catch(() => null) as J | null;
  if (!j || !Array.isArray(j.choices)) return res;                      // already not a chat.completion: pass it through
  const msg = j.choices[0]?.message ?? {};
  const text = typeof msg.content === 'string' ? msg.content : Array.isArray(msg.content) ? msg.content.map((p: J) => p?.text ?? '').join('') : '';
  const blocks: J[] = text ? [{ type: 'text', text }] : [];
  for (const c of msg.tool_calls ?? []) blocks.push({ type: 'tool_use', id: c.id, name: c.function?.name, input: (() => { try { return JSON.parse(c.function?.arguments || '{}'); } catch (_e) { return {}; } })() });
  const stop = ({ length: 'max_tokens', stop: 'end_turn', tool_calls: 'tool_use', content_filter: 'refusal' } as J)[String(j.choices[0]?.finish_reason ?? 'stop')] ?? 'end_turn';
  const u = j.usage ?? {};
  const cached = Number(u.prompt_tokens_details?.cached_tokens ?? 0) || 0;
  const write = Number(u.prompt_tokens_details?.cache_write_tokens ?? 0) || 0;
  return new Response(JSON.stringify({
    id: j.id ?? 'msg_zz', type: 'message', role: 'assistant', model: j.model ?? 'claude-zz', content: blocks, stop_reason: stop,
    usage: { input_tokens: Math.max(0, (Number(u.prompt_tokens ?? 0) || 0) - cached - write), output_tokens: Number(u.completion_tokens ?? 0) || 0,
             cache_read_input_tokens: cached, cache_creation_input_tokens: write },
  }), { status: 200, headers: { 'content-type': 'application/json' } });
}
