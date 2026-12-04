// embed_server.mjs — THE EMBEDDING HALF OF THE INFERENCE HOST. Seat: it_engineer. 1 Dec 2026, founder ledger 1756.
//
// WHY. On 7 Dec 2026 Supabase removes the ONNX Runtime built into Edge Functions, which is what produced both embedding
// spaces. This runs the SAME two models in Node (onnxruntime-node, no edge CPU cap) behind one authenticated endpoint that the
// edge reaches through supabase/functions/_shared/inference_host.ts:
//   gte  Supabase/gte-small                                      (384-d, the English space: embedding_gte columns)
//   ml   Quotesdone/multilingual-e5-small-ar-en @ the pinned rev (384-d, the Arabic+English space: knowledge_vector_ml)
// The caller applies the recipe (prefix 'query: '/'passage: ', Arabic marks, the 1200-character cut: _shared/ml_embed_recipe.ts);
// this server embeds the text exactly as given, mean-pooled and normalised, and says which space the vectors are in.
//
//   POST /embed   Authorization: Bearer <INFERENCE_TOKEN>   { space: 'gte'|'ml', texts: string[1..16] }
//                 -> 200 { space, vectors: number[][], ms }   400 bad request   401 bad token   413 too many/too long
//   GET  /health  no token; { ok, loaded: ['gte','ml'] }; never reveals configuration
//
// The token is an environment variable, never a file in the repository. Constant-time comparison. A 401 costs the caller nothing
// but a log line here. Nothing about a request (text) is logged: only space, count and milliseconds.
// prevented by: services/inference/embed_server.test.mjs
import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';

export const MAX_TEXTS = 16;
export const MAX_CHARS = 3000;       // the edge cuts at 1200 (gte) and 2000 + prefix (ml); this is the wall behind it
export const MAX_BODY = 256 * 1024;
export const SPACES = {
  gte: { model: process.env.GTE_MODEL || 'Supabase/gte-small', revision: process.env.GTE_REVISION || undefined, dtype: process.env.GTE_DTYPE || 'fp32' },
  // the revision is _shared/ml_embed_recipe.ts ML_MODEL_HF_REVISION: whoever can push to the repo could otherwise change every vector
  ml: { model: process.env.ML_MODEL || 'Quotesdone/multilingual-e5-small-ar-en', revision: process.env.ML_REVISION || '168b358a0281aa5025743618492360adf41e0295', dtype: process.env.ML_DTYPE || 'q8' },
};


// THE GTE CUT (measured 1 Dec 2026 against 278 stored production vectors). Supabase's built-in gte-small cut a text over 512 tokens to
// [CLS] + the first 510 tokens + [SEP] and mean-pooled that. The transformers.js 3.8.1 pipeline cuts it differently ([CLS] + 511
// tokens, no [SEP]) without saying so, which left 34 long (mostly Arabic) rows at cosine 0.990-0.999 against what is stored. Cutting
// explicitly here reproduces the stored vectors at 1.00000 on 276 of 278 rows (the other two are stale stored vectors). A text of
// 512 tokens or fewer takes the ordinary pipeline, which already matched to 1.00000. fp32 only: q8 reached 0.9978 and no row at 1.000.
const GTE_TOKENS = 512;
async function gteCut(f, text) {
  const { Tensor } = await import('@huggingface/transformers');
  const ids = Array.from(f.tokenizer(text, { truncation: false }).input_ids.data, Number);
  if (ids.length <= GTE_TOKENS) return (await f([text], { pooling: 'mean', normalize: true })).tolist()[0];
  const cut = [ids[0], ...ids.slice(1, -1).slice(0, GTE_TOKENS - 2), ids[ids.length - 1]];
  const n = cut.length;
  const mk = (g) => new Tensor('int64', BigInt64Array.from({ length: n }, (_, i) => BigInt(g(i))), [1, n]);
  const h = (await f.model({ input_ids: mk((i) => cut[i]), attention_mask: mk(() => 1), token_type_ids: mk(() => 0) })).last_hidden_state;
  const D = h.dims[2], v = new Float64Array(D);
  for (let t = 0; t < n; t++) for (let k = 0; k < D; k++) v[k] += h.data[t * D + k];
  let norm = 0; for (let k = 0; k < D; k++) { v[k] /= n; norm += v[k] ** 2; }
  norm = Math.sqrt(norm);
  return Array.from(v, (x) => x / norm);
}

/** Build the real embedder: one transformers.js pipeline per space, loaded on first use and kept. */
export function transformersEmbedder() {
  const pipes = new Map();
  const load = (space) => {
    if (!pipes.has(space)) {
      const s = SPACES[space];
      pipes.set(space, (async () => {
        const { pipeline, env } = await import('@huggingface/transformers');
        env.allowLocalModels = false;
        if (process.env.MODEL_CACHE_DIR) env.cacheDir = process.env.MODEL_CACHE_DIR;   // the image bakes the models here
        return await pipeline('feature-extraction', s.model, { dtype: s.dtype, ...(s.revision ? { revision: s.revision } : {}) });
      })().catch((e) => { pipes.delete(space); throw e; }));
    }
    return pipes.get(space);
  };
  return {
    loaded: () => [...pipes.keys()],
    preload: async (spaces) => { for (const s of spaces) await load(s); },
    embed: async (space, texts) => {
      const f = await load(space);
      if (space === 'gte') return await Promise.all(texts.map((t) => gteCut(f, t)));
      return (await f(texts, { pooling: 'mean', normalize: true })).tolist();
    },
  };
}

const safeEqual = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** The request handler, with the token and the embedder injected so a test needs neither a model nor a port. */
export function makeHandler({ token, embedder, now = Date.now, log = (m) => console.log(m) }) {
  if (!token || token.length < 24) throw new Error('INFERENCE_TOKEN must be set to at least 24 characters');
  const send = (res, status, body) => { const s = JSON.stringify(body); res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(s) }); res.end(s); };
  return async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, loaded: embedder.loaded() });
    if (req.method !== 'POST' || req.url !== '/embed') return send(res, 404, { error: 'not_found' });
    const got = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!safeEqual(got, token)) { log('401 /embed'); return send(res, 401, { error: 'unauthorized' }); }
    let raw = '';
    for await (const c of req) { raw += c; if (raw.length > MAX_BODY) return send(res, 413, { error: 'body_too_large' }); }
    let b; try { b = JSON.parse(raw); } catch { return send(res, 400, { error: 'bad_json' }); }
    if (!b || !(b.space in SPACES)) return send(res, 400, { error: 'unknown_space' });
    const texts = b.texts;
    if (!Array.isArray(texts) || !texts.length || !texts.every((t) => typeof t === 'string' && t.trim())) return send(res, 400, { error: 'texts_must_be_nonempty_strings' });
    if (texts.length > MAX_TEXTS || texts.some((t) => t.length > MAX_CHARS)) return send(res, 413, { error: 'too_many_or_too_long' });
    const t0 = now();
    try {
      const vectors = await embedder.embed(b.space, texts);
      if (!Array.isArray(vectors) || vectors.length !== texts.length || !vectors.every((v) => Array.isArray(v) && v.length === 384)) throw new Error('model returned a vector that is not 384 numbers');
      log(`200 /embed space=${b.space} n=${texts.length} ms=${now() - t0}`);
      return send(res, 200, { space: b.space, vectors, ms: now() - t0 });
    } catch (e) { log(`500 /embed space=${b.space} n=${texts.length} ${String(e?.message || e).slice(0, 120)}`); return send(res, 500, { error: 'embed_failed' }); }
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const embedder = transformersEmbedder();
  const server = http.createServer(makeHandler({ token: process.env.INFERENCE_TOKEN || '', embedder }));
  const port = Number(process.env.PORT || 8080);
  await embedder.preload((process.env.PRELOAD || 'gte,ml').split(',').filter(Boolean));   // a cold request must not pay a model download
  server.listen(port, () => console.log(`embed_server listening on ${port}, loaded: ${embedder.loaded().join(',')}`));
}
