# Anthropic direct: Claude models on the founder's API credit

Owner: ceo seat (model routing). Written 1 Dec 2026 for founder ledger 1745 and 1746.
This page records names and behaviour only. A key value never goes in this repository or in a chat message.

## What it is

The founder's Claude Ultra plan includes USD 200 a month of Claude API credit
(https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers). `ai_gateway` can now send a
Claude model to `api.anthropic.com` instead of OpenRouter. The code is `supabase/functions/ai_gateway/anthropic_direct.ts`;
the call site is the attempt loop in `handle.ts`; the proof is `anthropic_direct.test.ts`.

It is a second provider behind the same door. It is not a bypass: `scripts/checks/no_edge_function_calls_a_provider_directly.test.mjs`
still passes because the call lives inside `ai_gateway`.

## What it does and does not cover

| Covered | Not covered, stays on OpenRouter |
|---|---|
| Any model whose id is `anthropic/claude-*` and maps to an Anthropic id (`claude-sonnet-5.5` becomes `claude-sonnet-5-5`) | GPT-6 Luna / Luna Pro, Gemini, Qwen, DeepSeek and every other vendor |
| Plain text, images, base64 PDFs, tool calls, streaming | Audio (`input_audio`): voice is out of scope (ledger 1746) |
| | Requests that use an OpenRouter plugin such as web search |

Retiring OpenRouter completely needs a Claude primary for every task class in `model_policy`. That routing change
is a separate step and is not made by this code. It needs the Haiku 5.5 versus Luna Pro eval first.

## Where the pieces live

| Piece | Where | Names only |
|---|---|---|
| The key | `public.app_secrets`, key `anthropic_api_key` | present since 1 Dec 2026 |
| The switch | `public.decision_policy`, key `anthropic_direct_enabled`, value `true` | **absent = off** |
| The credit | platform.claude.com, Settings, Billing, "Promotional credits" | USD 200 per billing cycle |

## Turn it on, and off

On (after the PR is merged and `ai_gateway` is deployed):

```sql
insert into public.decision_policy (key, value, description)
values ('anthropic_direct_enabled', 'true'::jsonb, 'Send Claude models to Anthropic first; OpenRouter is the fallback (runbook anthropic-direct.md)')
on conflict (key) do update set value = excluded.value, updated_at = now();
```

Off: set the value to `false` (or delete the row). No deploy is needed; the gateway reads it on every call.

## How to see it working

Every `ai_cost_log` row says which provider answered, in `model_selected_because`:

- `| provider: Anthropic direct` means Anthropic answered.
- `| Anthropic direct failed (<reason>), sent to OpenRouter` means Anthropic refused or failed and OpenRouter answered the same model.
- Neither phrase means the call never tried Anthropic (switch off, non-Claude model, audio, plugin).

```sql
select count(*) filter (where model_selected_because like '%provider: Anthropic direct%') as direct_ok,
       count(*) filter (where model_selected_because like '%Anthropic direct failed%')   as direct_failed
from public.ai_cost_log where created_at > now() - interval '1 day';
```

## When the credit runs out

Anthropic's credit expires at the end of each billing cycle and does not roll over. At zero, requests return
`Your credit balance is too low to access the Anthropic API` and nothing is charged to the Claude plan.
The gateway treats that as a failed attempt and sends the same model to OpenRouter, so customers see no outage;
the cost moves back to OpenRouter and the row says why. Buying credit or turning on auto-reload happens in the Console.

Every key and workspace in the linked organisation draws from the same balance. Give production its own workspace with a
spend limit so a test cannot spend the month.

## What is not measured yet

- No live call has been made from this code. The unit tests use a fake `fetch`. The first real call is the proof:
  enable the switch, send one cheap Haiku-class request through the gateway, read its `ai_cost_log` row.
- Cost: Anthropic returns tokens, not a charge, so `cost_usd_reported` is null and the price comes from `model_rate`
  (keyed by the OpenRouter id, which the ledger keeps). Anthropic's own bill is the reconciliation, in the Console Cost page.
- `anthropic-version` is `2023-06-01`. A newer version removes sampling parameters on every model; move it on purpose.
- Haiku 5.5 is priced at USD 0.10 in / 0.50 out per million tokens up to 100K prompt tokens and USD 0.50 / 2.50 beyond
  (Anthropic price table, 3 Nov 2026). Several task classes average above 100K prompt tokens, so measure before moving them.
