# Anthropic: the model provider

Owner: ceo seat (model routing). Written 1 Dec 2026 for founder ledger 1745 and 1746; rewritten the same day when OpenRouter
was cancelled and removed. This page records names and behaviour only. A key value never goes in this repository or in a chat message.

## What it is

Every paid model call goes through the edge function `ai_gateway` to the Anthropic Messages API (`api.anthropic.com`). There is no
second provider and no fallback: OpenRouter was cancelled by the founder on 1 Dec 2026 and its code was removed. The code is
`supabase/functions/ai_gateway/anthropic_direct.ts`; the call site is the attempt loop in `handle.ts`; the proof is
`anthropic_direct.test.ts`. The cost is paid from the monthly API credit of the founder's Claude Ultra plan
(https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers): USD 200 a month, which expires at the end of each
billing cycle and does not roll over.

## The model matrix (founder ledgers 1748 and 1749)

| Model | Which classes |
|---|---|
| Claude Sonnet 5.5 | every chat a customer, a supplier or a homepage visitor reads (conversation_reply, customer_communication, customer_portal_assistant, supplier_communication, support_ai, visitor_chat, wa_inbound, status_reply, voice_draft, inquiry_qualification_conversation) and the comparison report (quote_comparison) |
| Claude Opus 5.5 | the CEO's weekly plan: `ceo_strategic_planning` |
| Claude Haiku 5.5 | every other class that names a model (67 classes, 1 Dec 2026) |

Plan B inside the family: Haiku > Sonnet, Sonnet > Opus, Opus > Sonnet. `status_reply` and `voice_draft` fall back to Haiku (300 tokens
cannot carry Opus's thinking room). All reasoning effort is `high` (ledger 1747, `_shared/effort_policy.ts`).

## What it covers and what stays dark

| Works | Does not work (no provider) |
|---|---|
| plain text, images, base64 PDFs (the `file-parser` plugin is let through), single-turn tools, streaming, prompt caching incl. the 1-hour tier | audio (voice notes, `speech_transcription`), video and audio watching (`marketing_watch`), web-grounded search (`marketing_geo_online`, `marketing_geo_search`), multi-turn tool loops (thinking blocks are not carried; unverified live) |

A request Anthropic cannot be asked is a `NotExpressible` refusal: it is never recorded against the model's circuit breaker and it
is not retried. A non-Claude model id in a stale route has no provider and fails as `no provider for <id>`.

## Where the pieces live

| Piece | Where | Names only |
|---|---|---|
| The key | `public.app_secrets`, key `anthropic_api_key` | registered in `_shared/integration_registry.json` as `anthropic` |
| The credit | platform.claude.com, Settings, Billing, "Promotional credits" | USD 200 per billing cycle |
| The old switch | `public.decision_policy` key `anthropic_direct_enabled` | no longer read; harmless |

## How to see it working

Every `ai_cost_log` row says what happened in `model_selected_because`:

- `| provider: Anthropic direct` means Anthropic answered.
- `| Anthropic direct failed (<reason>)` means Anthropic refused or failed; the attempt is a failure with that reason.
- `insufficient_credit: ...` inside the reason is the credit-out; `fn_classify_llm_failure` reads it as billing.

```sql
select count(*) filter (where model_selected_because like '%provider: Anthropic direct%') as answered,
       count(*) filter (where model_selected_because like '%Anthropic direct failed%')   as failed
from public.ai_cost_log where occurred_at > now() - interval '1 day';
```

A live call with no secret shown (1 Dec 2026 method): `select net.http_post(url := '<project>/functions/v1/ai_gateway', headers := ..., body := jsonb_build_object('__secret', (select value from public.app_secrets where key = 'cred_fn_site_assistant'), 'fn', 'site_assistant', 'task_class', 'general_drafting', 'sys', '...', 'input', '...', 'max_tokens', 50))`, then read `net._http_response`.

## When the credit runs out

At zero, requests return `Your credit balance is too low to access the Anthropic API` and nothing is charged to the Claude plan. There is no fallback:
every model call fails until the next monthly credit arrives or credit is bought (Console, Billing; or auto-reload). The gateway pauses calling Anthropic
for five minutes in that isolate after a credit, key or permission refusal, so it does not pay a round trip to learn it again. Customers and suppliers
get the holding notice (`_shared/provider_down.ts` reads a 5xx or an all-models-failed answer as the provider being down). There is NO automatic alert for
a low or zero credit balance: Anthropic offers no balance endpoint, the registry entry `anthropic` records the intent (`notify_founder`), and a
watch that reads the ledger for a run of `insufficient_credit` failures is not built. Until it is, the Console Billing page is the place to look. Every key and workspace in the linked organisation draws from the same balance: give
production its own Console workspace with a spend limit so a test cannot spend the month.

## What is not measured

- Spend at real volume. Before the 23 Nov outage the company averaged about 150 model calls and about USD 1.7 a day.
- Haiku 5.5 is priced at USD 0.10 in / 0.50 out per million tokens up to a 100K-token prompt and USD 0.50 / 2.50 beyond
  (Anthropic price table, 3 Nov 2026); `model_rate` carries one price per model, so a longer prompt is under-priced in our ledger. The
  Console Cost page is the reconciliation.
- The Start-tier rate limits against 117K-token chat prompts.
- `anthropic-version` is `2023-06-01`; a newer version removes sampling parameters on every model. Move it on purpose.
