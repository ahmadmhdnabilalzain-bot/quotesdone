-- the_matrix_is_sonnet_for_chats_opus_for_the_weekly_plan_and_haiku_for_the_rest.sql
-- Assigned: ceo. Founder ledger 1748 and 1749 (1 Dec 2026), in his words:
--   "only customer chats and comparison reports will be on sonnet 5.5. and CEO weekly plan to achieve target will be opus 5.5.
--    the rest all is haiku 5.5"
--   "basically any chat with customer / suppliers / home page is sonnet 5.5"
-- Supersedes the 29 Sep 2026 seat matrix (ledger 1056) and the matrix v3 rows of 18 Oct 2026.
--
-- THE THREE GROUPS (counted on production 1 Dec 2026, model_policy 101 rows):
--   SONNET 5.5  11 classes. Every chat a customer, a supplier or a homepage visitor reads (conversation_reply, customer_communication,
--               customer_portal_assistant, supplier_communication, support_ai, visitor_chat, wa_inbound, status_reply, voice_draft = the
--               intake chat's own sentence, inquiry_qualification_conversation) and the comparison report (quote_comparison).
--   OPUS 5.5    1 class. ceo_strategic_planning: ceo_agent/plan.ts says "the weekly plan on ceo_strategic_planning". The other classes that
--               were on Opus (ceo_judgement, ceo_approval_decision, executive_report, department_planning, seat_deliberation_*, ...) move
--               to Haiku because the founder named ONE Opus job.
--   HAIKU 5.5   67 classes: every other active class that names a model.
--   UNTOUCHED   speech_transcription and marketing_watch (hear or see audio and video; voice is out of scope, ledger 1746), marketing_image
--               (inactive), marketing_geo_online and marketing_geo_search (web-grounded answers through OpenRouter's web plugin and Perplexity,
--               which Claude cannot be asked to do through the adapter), and the 17 classes whose model is 'none' (deterministic code).
--
-- FALLBACKS stay inside the Claude family: Haiku -> Sonnet 5.5, Sonnet -> Opus 5.5, Opus -> Sonnet 5.5.
--
-- WHAT THIS DOES NOT CHANGE, AND WHY IT MATTERS:
--   * The independent-review rule is CANCELLED by the founder (ledger 1755): section 6 below empties model_policy.reviews_class.
--   * max_tokens and tier per class, and model_policy.effort (all high, scripts/sql/model_policy_states_the_effort_of_every_task_class.sql).
--
-- Haiku 5.5 PRICE: USD 0.10 in / 0.50 out per Mtok up to a 100K-token prompt, USD 0.50 / 2.50 beyond (Anthropic price table, 3 Nov 2026).
-- model_rate has one price per model, so the row carries the up-to-100K price; a call with a longer prompt is under-priced in our ledger
-- and the Anthropic Console Cost page is the reconciliation. Several classes average more than 100K prompt tokens (10 Nov report).
--
-- Applied with: node scripts/apply_sql.mjs <this file> --apply --ddl, after the PR merges (apply_sql refuses text that is not on main).
-- prevented by: ai_gateway/anthropic_direct.test.ts (the provider), scripts/checks/every_model_class_is_on_the_founders_matrix.test.mjs (the groups)

-- 1. Haiku 5.5 becomes a live, approved model (it was registered 11 Nov 2026 as a candidate, not approved, not active)
update public.model_registry
   set approved = true, active = true,
       note = '1 Dec 2026, ledger 1748: approved and active as the primary of every class outside the chat, comparison and weekly-plan groups. Before: ' || coalesce(note, ''),
       updated_at = now()
 where model_id = 'anthropic/claude-haiku-5.5';

insert into public.model_rate (model, tier, in_aed_per_mtok, out_aed_per_mtok, usd_per_m_prompt, usd_per_m_output, cache_read_aed_per_mtok, cache_write_aed_per_mtok,
                               id_verified, source_url, verified_at, note)
values ('anthropic/claude-haiku-5.5', 'small', 0.36725, 1.83625, 0.10, 0.50, 0.036725, 0.4590625,
        true, 'https://platform.claude.com/docs/en/about-claude/models/overview', date '2026-12-01',
        'Converted at 3.6725 AED/USD. Up to a 100K-token prompt; beyond it USD 0.50 / 2.50, which this one row cannot carry. Cache read 0.01, write 0.125 USD per Mtok. Ledger 1748.')
on conflict (model) do update
   set tier = excluded.tier, in_aed_per_mtok = excluded.in_aed_per_mtok, out_aed_per_mtok = excluded.out_aed_per_mtok,
       usd_per_m_prompt = excluded.usd_per_m_prompt, usd_per_m_output = excluded.usd_per_m_output,
       cache_read_aed_per_mtok = excluded.cache_read_aed_per_mtok, cache_write_aed_per_mtok = excluded.cache_write_aed_per_mtok,
       id_verified = excluded.id_verified, source_url = excluded.source_url, verified_at = excluded.verified_at, note = excluded.note;

-- a model with no health row is "unmeasured", which the reviewer routing refuses; the row starts empty and the gateway fills it
insert into public.llm_route_health (model_id, consecutive_failures, failure_threshold, cooldown_seconds, total_attempts, total_ok)
values ('anthropic/claude-haiku-5.5', 0, 3, 300, 0, 0)
on conflict (model_id) do nothing;

-- 2. SONNET 5.5: every chat with a customer, a supplier or a homepage visitor, and the comparison report
update public.model_policy
   set model_primary = 'anthropic/claude-sonnet-5.5', model_fallback = 'anthropic/claude-opus-5.5',
       rationale = '1 Dec 2026, ledger 1748/1749: a chat a customer, supplier or visitor reads, or the comparison report, is Sonnet 5.5. Before: ' || coalesce(rationale, '')
 where task_class in ('conversation_reply', 'customer_communication', 'customer_portal_assistant', 'supplier_communication', 'support_ai',
                      'visitor_chat', 'wa_inbound', 'status_reply', 'voice_draft', 'inquiry_qualification_conversation', 'quote_comparison');

-- the two one-sentence chat classes cap at 300 tokens, and a route with Opus behind it must leave 4000 for thinking (the matrix probe),
-- so their plan B is Haiku 5.5, not Opus
update public.model_policy set model_fallback = 'anthropic/claude-haiku-5.5' where task_class in ('status_reply', 'voice_draft');

-- 3. OPUS 5.5: the CEO's weekly plan to achieve the target
update public.model_policy
   set model_primary = 'anthropic/claude-opus-5.5', model_fallback = 'anthropic/claude-sonnet-5.5',
       rationale = '1 Dec 2026, ledger 1748: the CEO weekly plan is the one Opus job. Before: ' || coalesce(rationale, '')
 where task_class = 'ceo_strategic_planning';

-- 4. HAIKU 5.5: every other active class that names a model
update public.model_policy
   set model_primary = 'anthropic/claude-haiku-5.5', model_fallback = 'anthropic/claude-sonnet-5.5',
       rationale = '1 Dec 2026, ledger 1748: the rest is Haiku 5.5. Before: ' || coalesce(rationale, '')
 where active and model_primary is not null and model_primary <> 'none'
   and task_class not in ('conversation_reply', 'customer_communication', 'customer_portal_assistant', 'supplier_communication', 'support_ai',
                          'visitor_chat', 'wa_inbound', 'status_reply', 'voice_draft', 'inquiry_qualification_conversation', 'quote_comparison',
                          'ceo_strategic_planning',
                          'speech_transcription', 'marketing_watch', 'marketing_image', 'marketing_geo_online', 'marketing_geo_search');

-- 5. THE SIX PER-SEAT CATCH-ALLS (model_policy_by_identity): a call from a seat that no model_policy class covers. All six named Luna Pro,
-- so with OpenRouter out of credit they would be the last routes still failing. They take the rest-group pair; the CEO and the sales
-- engineer keep Opus 5.5 as their escalation model.
update public.model_policy_by_identity
   set primary_model = 'anthropic/claude-haiku-5.5', fallback_model = 'anthropic/claude-sonnet-5.5',
       note = '1 Dec 2026, ledger 1748: the rest is Haiku 5.5, backed by Sonnet 5.5. Before: ' || coalesce(note, '')
 where primary_model = 'openai/gpt-6-luna-pro';

-- 5b. THE WHATSAPP CONVERSATION CHAIN (model_fallback_chain): Luna Pro > Sonnet > code becomes Sonnet > Opus > code. Rung 2 moves first so
-- that no two rungs hold the same model at any moment. The voice-note chain (Gemini) is untouched: voice is out of scope (ledger 1746).
update public.model_fallback_chain set model = 'anthropic/claude-opus-5.5',
       rationale = '1 Dec 2026, ledger 1748/1749: plan B of a chat is Opus 5.5. Before: ' || rationale
 where purpose = 'whatsapp_conversation' and rung = 2;
update public.model_fallback_chain set model = 'anthropic/claude-sonnet-5.5',
       rationale = '1 Dec 2026, ledger 1748/1749: a chat a customer or supplier reads is Sonnet 5.5. Before: ' || rationale
 where purpose = 'whatsapp_conversation' and rung = 1;

-- 6. THE REVIEWER FUNCTION IS CANCELLED (founder ledger 1755, 1 Dec 2026: "cancel the reviewer function totally"). Every author is on Claude and
-- OpenRouter is being cancelled, so no model of another vendor family exists. ai_gateway/handle.ts sets INDEPENDENT_REVIEW = false; this empties
-- the 11 classes that declared they review another class, so trg_ai_cost_log_review_family stops tagging REVIEW_WITHOUT_COUNTERPART, the independence
-- watch finds nothing, and the matrix probe's cross-family section has nothing to assert. The verification calls themselves still run on the class's
-- own model. fn_ai_route_review_for and review_pool stay in the database, unused.
update public.model_policy set reviews_class = '{}' where cardinality(coalesce(reviews_class, '{}')) > 0;

-- AFTER APPLYING, this must read 11 / 1 / 67 (production 1 Dec 2026, 101 rows):
--   select count(*) filter (where model_primary = 'anthropic/claude-sonnet-5.5') sonnet,
--          count(*) filter (where model_primary = 'anthropic/claude-opus-5.5')   opus,
--          count(*) filter (where model_primary = 'anthropic/claude-haiku-5.5')  haiku
--     from public.model_policy;
