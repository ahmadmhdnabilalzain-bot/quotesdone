// inference_host.ts — THE ONE DOOR TO THE INFERENCE HOST. Seat: it_engineer. 1 Dec 2026, founder ledger 1756.
//
// WHY THIS FILE EXISTS. On 7 Dec 2026 Supabase removes the ONNX Runtime built into Edge Functions (founder's forwarded
// email, ledger 1756; edge-runtime PR #769 warns on BOTH `Supabase.ai.Session('gte-small').run` and the native
// `InferenceSession.run`, so every embedding call site is affected, not only embed_ml). Production function logs showed the
// warning from embed_ml, resilience_ping, marketing and site_assistant from 30 Nov 02:15 UTC. The two embedding spaces (gte =
// Supabase/gte-small, ml = the trimmed multilingual-e5-small) and the speech-to-text of voice notes now run on an INFERENCE
// HOST: one small HTTPS service outside the edge runtime that the founder hosts (services/inference/, docs/runbooks/inference-host.md).
// Every edge caller reaches it through THIS module, so cutting over (or rolling back) is one app_secrets row, not a redeploy:
//
//   inference_host_url     https origin of the host, no trailing path        (unset = no host)
//   inference_host_token   bearer token the host checks                       (secret; never logged, never in the repo)
//   inference_embed_via    'host' = embeddings come from the host; anything else = the built-in Supabase.ai path, which
//                          works only until 7 Dec 2026 and is deleted after the cut-over has run clean for a day
//
// The host is a SUB-PROCESSOR: it receives customer text (embeddings) and customer voice (transcription). It is listed in
// _shared/integration_registry.json as `inference_host` and goes into the Privacy Policy 1.10 release.
//
// FAIL SOFT, NEVER WRONG, as the in-edge embedders were: any failure returns null and the caller takes the path it already
// takes for a null (lexical retrieval, no semantic cache). A vector is accepted only if the host says it is from the space
// asked and it has 384 numbers; the two spaces never mix.
//
// prevented by: _shared/inference_host.test.ts

export const HOST_KEYS = {
  url: 'inference_host_url', token: 'inference_host_token', embedVia: 'inference_embed_via',
} as const;

export type HostConfig = { url: string; token: string; embedViaHost: boolean };
export type SecretReader = (key: string) => Promise<string | null | undefined>;
export type EmbedSpace = 'gte' | 'ml';

const MAX_TEXTS = 16;                 // the host's own batch ceiling (services/inference/embed_server.mjs)
export const HOST_EMBED_MS = 8_000;   // a warm embed is tens of ms; the first call after an idle host loads a model

/** app_secrets read with the function's own service-role key. This module has no Admin client to borrow: it is imported
 *  by workers that never create one (gte_embed.ts is used inside accountant, sales_engineer, marketing and wa_inbound). */
const readFromDatabase: SecretReader = async (key) => {
  const base = Deno.env.get('SUPABASE_URL'); const srk = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!base || !srk) return null;
  const r = await fetch(`${base}/rest/v1/app_secrets?select=value&key=eq.${encodeURIComponent(key)}&limit=1`,
    { headers: { apikey: srk, Authorization: 'Bearer ' + srk }, signal: AbortSignal.timeout(3_000) });
  if (!r.ok) { await r.body?.cancel(); return null; }
  const rows = await r.json().catch(() => null) as { value?: string }[] | null;
  return rows?.[0]?.value ?? null;
};

// Read once per worker and kept for a few minutes: the row is configuration, and a cut-over is allowed to take a few
// minutes to reach every warm worker. A miss is kept for less, so a host that is configured while the worker is warm is found.
const KEEP_MS = 5 * 60_000, KEEP_MISS_MS = 30_000;
let kept: { v: HostConfig | null; at: number } | null = null;

/** The host this worker should use, or null when none is configured. Never throws. */
export async function hostConfig(read: SecretReader = readFromDatabase, now: () => number = Date.now): Promise<HostConfig | null> {
  if (kept && now() - kept.at < (kept.v ? KEEP_MS : KEEP_MISS_MS)) return kept.v;
  let v: HostConfig | null = null;
  try {
    const [url, token, via] = await Promise.all([HOST_KEYS.url, HOST_KEYS.token, HOST_KEYS.embedVia].map((k) => read(k).then((x) => String(x ?? '').trim(), () => '')));
    const origin = /^https:\/\/[A-Za-z0-9.-]+(:\d{2,5})?$/.test(url.replace(/\/+$/, '')) ? url.replace(/\/+$/, '') : '';
    if (origin && token) v = { url: origin, token, embedViaHost: via === 'host' };
  } catch (_e) { v = null; }
  kept = { v, at: now() };
  return v;
}
/** For tests: forget the kept configuration. */
export function _resetHostConfigForTest(): void { kept = null; }

export type EmbedDeps = { fetch?: typeof fetch; read?: SecretReader };
/** Why the host gave no vectors. `down` = it did not answer at all (a timeout, a throw, a 5xx): the caller may cool off.
 *  Anything else is the host answering and refusing, which says nothing about its health. */
export type HostAnswer = { ok: true; vectors: number[][] } | { ok: false; reason: string; down: boolean };

/** Embed `texts` (already prefixed and cut by the caller) in `space` on the host, saying why when it cannot. Never throws,
 *  never retries: the callers own their own cool-offs (ml_embed_client.ts). */
export async function askHostToEmbed(space: EmbedSpace, texts: string[], timeoutMs = HOST_EMBED_MS, deps: EmbedDeps = {}): Promise<HostAnswer> {
  if (!texts.length) return { ok: true, vectors: [] };
  if (texts.length > MAX_TEXTS) return { ok: false, reason: 'inference_host_batch_too_large', down: false };
  const host = await hostConfig(deps.read);
  if (!host) return { ok: false, reason: 'no_inference_host', down: false };
  try {
    const r = await (deps.fetch ?? fetch)(host.url + '/embed', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + host.token },
      body: JSON.stringify({ space, texts }), signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) { await r.body?.cancel(); return { ok: false, reason: 'inference_host_http_' + r.status, down: r.status >= 500 }; }
    const j = await r.json() as { space?: string; vectors?: unknown } | null;
    const v = j?.vectors;
    if (j?.space !== space || !Array.isArray(v) || v.length !== texts.length) return { ok: false, reason: 'inference_host_bad_answer', down: false };
    const good = v.every((x) => Array.isArray(x) && x.length === 384 && x.every((n) => typeof n === 'number' && Number.isFinite(n)));
    return good ? { ok: true, vectors: v as number[][] } : { ok: false, reason: 'inference_host_bad_vector', down: false };
  } catch (e) {
    const n = (e as Error)?.name;
    return { ok: false, reason: n === 'TimeoutError' || n === 'AbortError' ? 'inference_host_timeout_' + timeoutMs + 'ms' : 'inference_host_error', down: true };
  }
}

/** The same, as vectors or null, for a caller that has no use for the reason. */
export async function embedOnHost(space: EmbedSpace, texts: string[], timeoutMs = HOST_EMBED_MS, deps: EmbedDeps = {}): Promise<number[][] | null> {
  const a = await askHostToEmbed(space, texts, timeoutMs, deps);
  return a.ok ? a.vectors : null;
}

/** True when embeddings are to come from the host (configured, and switched on by inference_embed_via = 'host'). */
export async function embedsViaHost(read?: SecretReader): Promise<boolean> {
  return (await hostConfig(read))?.embedViaHost === true;
}

/** The host's origin and token as the speech provider wants them ({} when no host is configured, which transcribeAudio
 *  reports as no_key). Reads through the caller's own app_secrets reader. */
export async function hostDeps(read: SecretReader): Promise<{ hostUrl?: string; hostToken?: string }> {
  const h = await hostConfig(read);
  return h ? { hostUrl: h.url, hostToken: h.token } : {};
}
