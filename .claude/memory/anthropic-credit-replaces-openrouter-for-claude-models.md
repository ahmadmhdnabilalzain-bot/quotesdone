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
- **The matrix is drafted, not applied** (`scripts/sql/the_matrix_is_sonnet_for_chats_opus_for_the_weekly_plan_and_haiku_for_the_rest.sql`, pending note, probe updated). On a local Postgres seeded with the production routing tables (`model_registry`, `model_rate`, `model_policy`, `model_policy_by_identity`, `review_pool`, `llm_route_health`, `decision_policy`, `fn_task_class`, `it_model_consumer`, `seat_handoff_kind`) the SQL applies (1 / 2 / 11 / 1 / 67 / 6 rows) and 124 of 130 probe assertions pass. The last group fails by design: a reviewing class needs a pair from a different vendor than its author, and every author is now Claude. That is the founder's two rules colliding; it needs his decision, not a weaker check.
- The check `every_model_class_is_on_the_founders_matrix` cannot reach a verdict on the local build: other held files need tables the local schema lacks, and production replay is refused for dynamic SQL.
