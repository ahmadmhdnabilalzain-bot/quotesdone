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
| Embeddings | `Supabase/gte-small` (space `gte`, fp32) and `Quotesdone/multilingual-e5-small-ar-en` at the pinned revision (space `ml`, q8), through transformers.js on onnxruntime-node | transformers.js Apache-2.0 (from memory, not re-read); gte-small MIT (its card, not re-read this session); multilingual-e5-small MIT (stated in `_shared/ml_embed_recipe.ts`) | `services/inference/embed_server.mjs`, `Dockerfile` |
| Speech to text | whisper.cpp `whisper-server` (pinned commit) with `ggml-large-v3-turbo-q5_0` and the Silero VAD, behind nginx that checks the bearer token | whisper.cpp MIT; Whisper large-v3-turbo MIT; Silero VAD MIT (each read from the repo's LICENSE file or model card, 1 Dec 2026) | `services/inference/speech/` |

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

## Measured on 1 Dec 2026 (and what that means)

### Embeddings: do the stored vectors still match?
Node transformers.js against 278 stored gte rows and 572 stored ml rows (read-only, from production).

| Space | Result | Consequence |
|---|---|---|
| gte, fp32, explicit 512-token cut | cosine 1.00000 on 276 of 278 rows (the other two are company_faq rows edited after their vector was made) | no re-embed |
| gte, the library's own cut | 36 rows at 0.990-0.999: it cuts a text over 512 tokens as [CLS] + 511 tokens, Supabase cut [CLS] + 510 + [SEP] | `embed_server.mjs` cuts explicitly |
| gte, q8 | mean 0.9978, min 0.9874, not one row at 1.000 | never use q8 for gte |
| ml, q8 | mean 0.9975, min 0.9928, not one row at 1.000; the same text embedded alone or in a batch differs by the same amount (0.997), so it is the model's own noise, not the host | no re-embed; 64 of 64 stored vectors found their own recomputed vector as nearest neighbour (0.9976 against 0.888 for the best other row) |

Not measured: `kb_chunks.embedding_gte` and `llm_cache.embedding_gte` (their text builder was not found), the edge runtime's own ml vector for the same single text (it cannot run here), and Gulf-Arabic recall.
Warm cost per text on 4 vCPU: gte fp32 78 ms median (35 ms short, 194 ms at 1,000+ characters), ml q8 46 ms; peak memory 431 MB (gte) and 448 MB (ml); a batch of 16 ml texts reached 1.3 GB, so size the host at 2 GB or more. Cold start with the model on disk: 0.7 s.

### Speech: the only model whose Arabic is usable is the slow one
Real Arabic speech (Google FLEURS `ar_eg`, 12 clips, 141 s, Egyptian dialect, CC-BY; not Gulf), each clip sent as 16 kbit/s ogg/opus:

| Model | Word error | Time for the 12 clips (4 vCPU) |
|---|---|---|
| base | 49.6% | 19 s |
| small | 30.7% | 59-70 s |
| large-v3-turbo q5_0 | 8.2% (7.0% with VAD and `-sns`) | 278 s |

A 120 s note took 131 s on turbo (4 vCPU), about 20-25 s for any note up to 30 s. **The caller's old 25 s timeout cannot be met on a CPU host with the accurate model.** The configuration allows up to 180 s now (`voice_transcription_timeout_ms`), and WhatsApp work already runs behind the request (`waitUntil`), so a note up to 30 s is heard in about 25 s and a two-minute note in about two minutes. A GPU host would make it near real time; no GPU was measured.
Requests: the server needs `--convert` (ffmpeg) to take ogg/opus, webm and m4a (without it only WAV); start it with `-l auto` (its default language is English, and Arabic sent with no language came back as an English YouTube phrase); one request runs at a time. Corrupt input is HTTP 500 with `FFmpeg conversion failed.`, never retried by the caller. Silence and noise with the VAD give empty text; without it the model invents words, so the VAD stays on and the caller also treats `[BLANK_AUDIO]` as silence.

### Not measured
Gulf-dialect WhatsApp audio (collect 20-30 real notes with human transcripts before relying on it), a GPU, more than 4 vCPU, concurrent load, the Docker image build (no Docker daemon in the session: the pieces were tested separately), and the Apache-2.0 notice duties if the small or large-v3 weights are ever used instead of turbo (turbo is MIT).

## The decision this needs from the founder
One host, paid by him, running two containers (`services/inference/Dockerfile` for embeddings, `services/inference/speech/Dockerfile` for Whisper). Embeddings alone need about 2 GB and any 2 vCPU. Voice with the accurate model needs 4-8 vCPU and is slow, or a GPU. The cheapest honest start: embeddings first (they carry the 7 Dec deadline), voice on the same box with the long timeout, then measure real notes.
