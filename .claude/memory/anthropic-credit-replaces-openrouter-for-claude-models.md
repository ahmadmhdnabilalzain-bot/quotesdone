---
name: anthropic-credit-replaces-openrouter-for-claude-models
description: "1 Dec 2026, ledger 1745/1746 — the founder wants OpenRouter replaced by the USD 200/month Claude API credit his Ultra plan carries; voice is out of scope; what is built, what is not"
metadata:
  node_type: memory
  type: project
---

Founder, 1 Dec 2026 (ledger 1745): replace OpenRouter totally, using the API credit of his Claude Ultra plan.
Ledger 1746: *"we ignore voice for now or find a way using claude api"*.

**What the credit is (Anthropic docs, read 30 Nov):** USD 200 a month for Ultra, claimed by linking ONE Console
organisation (permanent; only Anthropic support changes it). It covers the Claude API and the Agent SDK, not Claude Code.
It expires every billing cycle with no rollover, no payment method is needed, and at zero requests fail with
"credit balance is too low". The new organisation shows USD 0 until the link is made on claude.ai, Settings, Billing.

**What is built:** `ai_gateway/anthropic_direct.ts`, a second provider behind the one door. Off unless
`app_secrets.anthropic_api_key` exists AND `decision_policy.anthropic_direct_enabled` is true. Claude models go to Anthropic
first and fall back to OpenRouter on any failure, the reason written on the ledger row. Runbook: docs/runbooks/anthropic-direct.md.

**What is NOT done, and must not be reported as done:**
- No live call was ever made from this code; unit tests use a fake fetch.
- The routing tables still name GPT-6 Luna Pro, Gemini, Qwen and DeepSeek as primaries. Moving them to Claude (Haiku 5.5 at
  USD 0.10/0.50 per Mtok up to 100K prompt tokens, USD 0.50/2.50 beyond) needs the Haiku-vs-Luna eval first, Arabic included.
- Voice is untouched. Whether Claude accepts audio was never checked against current docs.

**The key reached the database under the wrong name** (`ultra-api-key`); it was renamed to `anthropic_api_key` on 1 Dec.
Lesson: after the founder pastes a secret, read back the key name and length (never the value) before building on it.

**Why:** a credit that expires monthly is use-it-or-lose-it, so idle days waste it and a test day can spend a month of it.
**How to apply:** keep OpenRouter as the fallback; give production its own Console workspace with a spend limit.
Related: [[never-raise-openrouter-again]], [[openrouter-stays-on-all-tests-with-ai]], [[the-model-ruling-23-sep]].

**Findings of 1 Dec 2026 a later session needs:**
- **OpenRouter has had no credit since about 23 Nov.** `llm_route_health` shows `insufficient_credit` on Luna Pro, Sonnet 5.5 and Opus 5.5 (last OK 21-23 Nov; Sonnet 664 consecutive failures; the breaker still probes every 5 minutes). Paid calls through OpenRouter fail today, so the Anthropic path is the way to restore them and OpenRouter is not a working fallback.
- **The session's `SUPABASE_ACCESS_TOKEN` is invalid (401), but a dummy token works.** `api.supabase.com` is proxy-authenticated. Set `SUPABASE_ACCESS_TOKEN=sbp_` plus 40 zeros and `NODE_USE_ENV_PROXY=1` (Node's fetch ignores the proxy otherwise) and the repo's DB scripts, checks and apply/deploy scripts run. Raw `curl` works with any dummy bearer.
- **The matrix is APPLIED (1 Dec 2026, 01:00 UTC)**: `scripts/sql/the_matrix_is_sonnet_for_chats_opus_for_the_weekly_plan_and_haiku_for_the_rest.sql`, read back on production as 11 Sonnet / 1 Opus (ceo_strategic_planning) / 67 Haiku, no reviewing class, Haiku 5.5 approved and active with a rate row, WhatsApp chain Sonnet > Opus > code, six seat catch-alls on Haiku. Proved first on a local Postgres seeded with the production routing tables (PROBE OK routes=81 classes=83). Seeding script pattern: copy `model_registry, model_rate, model_policy, model_policy_by_identity, review_pool, llm_route_health, decision_policy, fn_task_class, it_model_consumer, seat_handoff_kind, model_fallback_chain` into `node scripts/db/local_pg16.mjs` (local rows are 0 otherwise).
- **The reviewer function is CANCELLED (ledger 1755)**: `INDEPENDENT_REVIEW = false` in `ai_gateway/handle.ts`; `model_policy.reviews_class` emptied; four checks retired to `scripts/checks/retired/`. The verification calls themselves (identity_redaction_verify, drawing_boq_confirm, knowledge_validation) still run on the class's own model.
- **Live proof (1 Dec, 01:11-01:20 UTC)**: Haiku, Sonnet (chat) and Opus (weekly plan) each answered through the deployed gateway via `provider: Anthropic direct`; a streamed call returned the OpenAI chunk shape; a second identical Sonnet call read 3,483 of 3,498 prompt tokens from cache (cost USD 0.0070 -> 0.0004). Method with no secret shown: `select net.http_post(... body := jsonb_build_object('__secret', (select value from app_secrets where key='cred_fn_site_assistant'), 'fn','site_assistant', 'task_class', ...))`, then read `net._http_response`. Switch: `decision_policy.anthropic_direct_enabled = true` (set 01:02 UTC).
- **Stopped, not yet codified in a repo file before this note**: cron jobs `openrouter_low_balance_hourly` (772) and `seat_duty:it_engineer.openrouter_unattributed` (662). The dead `openrouter_api_key` row is left (the guard on app_secrets protects only `no_paid_ai`; a revoked key is inert).
- **Still dark**: voice transcription, video/audio watching (`marketing_watch`), the two web-search classes (`marketing_geo_online`, `marketing_geo_search`). `extract_text` PDFs now go as base64 documents (file-parser plugin let through). Multi-turn tool loops stay refused (thinking blocks are not carried) and fail with no provider: unverified live.
- **Done 1 Dec (later)**: the case-summary door now sends the WHOLE conversation up to the 100-message cap beside the summary (`REPLY_TURNS` in `support_case_memory.ts`; `CASE_TURNS` = 6 stays the summariser's window). Six tests that pinned the old per-surface effort split were updated to high (ledger 1747).
- **Not done**: the 15-minute chat rule (nothing ends a chat on silence; `fn_support_case_summaries_owed` and `..._email_...` use 5 minutes); OpenRouter is NOT gone from the code (118 files under supabase/functions mention it, 51 non-comment lines: the gateway's fallback call, `openrouterMeterTick`, `integration_registry.json`, `isOpenRouterDown` naming, catalogue sync); n8n appears nowhere in the repository; OpenRouter watchers in code (`openrouterMeterTick`, `integration_registry.json`, `isOpenRouterDown` naming) still exist; Start-tier rate limits unchecked against 117K-token chat prompts; the Anthropic credit has no balance alert.
- The check `every_model_class_is_on_the_founders_matrix` cannot reach a verdict on the local build: other held files need tables the local schema lacks, and production replay is refused for dynamic SQL.
