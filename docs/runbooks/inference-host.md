# The inference host

Owner: it_engineer seat. Written 1 Dec 2026 for founder ledger 1755 (voice notes) and 1756 (Supabase's email of the same week).
This page records names and behaviour only. A token value never goes in this repository or in a chat message.

## Why it exists

On **7 Dec 2026** Supabase removes the ONNX Runtime built into Edge Functions (the founder's forwarded email named `embed_ml`;
edge-runtime PR #769 shows the deprecation warning is raised by `Supabase.ai.Session('gte-small').run` as well, and production
function logs carried it from `embed_ml`, `resilience_ping`, `marketing` and `site_assistant` from 30 Nov 02:15 UTC). Both embedding
spaces were made there. Voice notes had no working provider either (OpenRouter's Gemini route died with the account on 1 Dec).
One small HTTPS service, outside the edge runtime, now serves both.

## What runs on it

| Piece | What | Licence (read from the project's own LICENSE file) | Where in the repo |
|---|---|---|---|
| Embeddings | `Supabase/gte-small` (space `gte`) and `Quotesdone/multilingual-e5-small-ar-en` at the pinned revision (space `ml`), through transformers.js on onnxruntime-node | see the licence table below | `services/inference/embed_server.mjs`, `Dockerfile` |
| Speech to text | an OpenAI-compatible `POST /v1/audio/transcriptions` server running Whisper | see the licence table below | filled in below |

## How the edge reaches it

Everything goes through `supabase/functions/_shared/inference_host.ts`. Three `app_secrets` rows decide, so a cut-over or a rollback
is a row, not a deploy:

| Row | Meaning |
|---|---|
| `inference_host_url` | the host's `https://` origin, no path |
| `inference_host_token` | the bearer token the host checks (`INFERENCE_TOKEN` on the host) |
| `inference_embed_via` | `host` sends every embedding to the host; anything else keeps the built-in Supabase path, which dies on 7 Dec |
| `voice_transcription_provider` | `host` hears voice notes on the host (`hf` = Hugging Face, `off` = the honest "please type it" reply) |
| `voice_transcription_host_model` | the model id the host's server answers to |

The embedding callers, all through `_shared/gte_embed.ts` or `_shared/ml_embed_client.ts`: the site assistant and WhatsApp FAQ match,
the seats' retrieval (`think`), case recall, the accountant, the sales engineer, marketing, the CEO agent, the IT engineer's knowledge
write, the embed queue tick (`embed_ml` action `tick`) and the ai_gateway semantic cache. With the row set to `host` the seats ask the
host directly (one hop, no `embed_ml` in between) and a host that does not answer opens one 30-second cool-off per worker, not one per text.

## Failure behaviour (what the customer sees)

| Host state | Embeddings | Voice notes |
|---|---|---|
| answering | normal | heard, shown back as "I heard: ..." |
| down or slow | every caller takes the path it already took for a null: lexical retrieval, no semantic cache hit | the "please type it" reply, with the reason on the `voice_claim` row |
| wrong token | 401 on every call, reason `inference_host_http_401` on the retrieve step | `failed`, `HTTP 401` in the claim's `detail` |

## The cut-over, in order

1. Host running and `GET /health` answers.
2. Parity proven on this host (below).
3. Set `inference_host_url` and `inference_host_token` (they do nothing alone).
4. Set `inference_embed_via = host`. Watch `select count(*) from ai_cost_log` is irrelevant here; watch the function logs for the ONNX
   deprecation warning (it must read zero across every function for 24 hours) and prove a newly inserted `support_knowledge` row
   receives both vectors from the next `embed_ml` tick.
5. After a clean day delete the built-in path (`gte_embed.ts` `builtIn`, the in-process transformers.js import in `ml_embed.ts`).

## What is not measured

Filled in with the measurements.
