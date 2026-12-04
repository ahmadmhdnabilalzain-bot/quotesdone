---
name: anthropic-credit-replaces-openrouter-for-claude-models
description: "1 Dec 2026, ledger 1745-1756 — OpenRouter is gone; every model call is Anthropic direct on the USD 200/month Ultra credit; the model matrix, what is dark, and the voice/embedding host that replaces Supabase's ONNX on 7 Dec"
metadata:
  node_type: memory
  type: project
---

Founder, 1 Dec 2026 (ledger 1745): replace OpenRouter totally, using the API credit of his Claude Ultra plan. He then cancelled the
OpenRouter account and removed its key. **There is one provider now: Anthropic, through `ai_gateway/anthropic_direct.ts`.** Runbook:
`docs/runbooks/anthropic-direct.md`. Released as PR #2094 and #2095 (merged, deployed, parity-checked 1 Dec).

**What the credit is (Anthropic docs):** USD 200 a month for Ultra, claimed by linking ONE Console organisation (permanent). It covers
the Claude API and the Agent SDK, not Claude Code. It expires every billing cycle with no rollover; at zero requests fail with
"credit balance is too low" and there is NO fallback and NO balance endpoint, so nothing alerts the founder. Console Billing is the place to look.

**The matrix (ledgers 1748/1749, applied):** Sonnet 5.5 for every chat a customer, supplier or visitor reads and for the comparison
report (11 classes); Opus 5.5 only for `ceo_strategic_planning`; Haiku 5.5 for the other 67 classes. All effort is `high` (ledger 1747).
Chat memory carries up to 100 turns (`REPLY_TURNS`); caching measured 97-99% on Sonnet. The reviewer function is cancelled
(`INDEPENDENT_REVIEW = false`; four review checks retired to `scripts/checks/retired/`).

**Still dark (no Claude route):** video/audio watching (`marketing_watch`), the two web-search classes (`marketing_geo_online`,
`marketing_geo_search`), multi-turn tool loops (thinking blocks are not carried; unverified live). Voice: see the host below.

**Findings a later session needs**
- The session's `SUPABASE_ACCESS_TOKEN` is invalid (401), but a dummy works: `SUPABASE_ACCESS_TOKEN=sbp_` + 40 zeros and `NODE_USE_ENV_PROXY=1`
  (`api.supabase.com` is proxy-authenticated). The repo's DB scripts, checks, apply and deploy scripts then run.
- The key reached the database as `ultra-api-key` and was renamed to `anthropic_api_key`. After a founder pastes a secret, read back the key
  name and length (never the value) before building on it.
- Live proof with no secret shown: `select net.http_post(... '__secret' from app_secrets key cred_fn_site_assistant ...)`, then read `net._http_response`.
- The check `every_model_class_is_on_the_founders_matrix` does reach a verdict locally once the seed script copies `llm_failure_class` and the test skips pending notes that start "A PROBE" (fixed 1 Dec on the Actions branch; 14 pass).
- Anthropic `input_tokens` EXCLUDES cached tokens; our ledger's `prompt_tokens` includes them. Haiku 5.5 costs USD 0.10/0.50 per Mtok up to a 100K prompt
  and 5x beyond; `model_rate` has one price per model, so a longer prompt is under-priced in the ledger.

**The 15-minute chat rule (ledger 1752) is NOT done.** Nothing in code ends a chat on silence; the 5-minute triggers are
`fn_support_case_summaries_owed` and `fn_support_case_email_summaries_owed` (when a case summary is written). Not confirmed with the founder what "end" means.

**7 Dec 2026: Supabase removes the ONNX Runtime built into Edge Functions (ledger 1756).** It carried both embedding spaces (gte-small
and the multilingual-e5 `ml` space) and every call site; edge-runtime PR #769 warns on `Supabase.ai.Session('gte-small').run` too.
Built: `_shared/inference_host.ts` (the one client; rows `inference_host_url`, `inference_host_token`, `inference_embed_via`), `services/inference/`
(embedding server + Dockerfile), a `host` speech provider in `_shared/speech_to_text.ts` (ledger 1755; the dead `gateway` provider is gone),
`docs/runbooks/inference-host.md`. The production cut-over needs a host the founder pays for: see the runbook for the state.

**Why:** a credit that expires monthly is use-it-or-lose-it, so idle days waste it and a test day can spend a month of it.
**How to apply:** give production its own Console workspace with a spend limit. Related: [[never-raise-openrouter-again]] (history only now),
[[the-model-ruling-23-sep]] (superseded by the 1 Dec matrix).
