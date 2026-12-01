-- BOTH fn_agent_may_act OVERLOADS IN ONE FILE. Seat: it_engineer. 1 Dec 2026. Manifest hygiene, no behaviour change.
--
-- MEASURED (read-only, production htdblwldjkcgjvmqkbeh, 1 Dec 2026): canonical_routine_manifest.mjs reported
--   fn_agent_may_act  DRIFTED - 0 canonical body(ies) not deployed, 1 deployed body(ies) not in the canonical file
--   (2 live overload(s), 1 canonical). The check resolves a routine by NAME to the latest MANIFEST file that defines it and
--   expects every live overload's body there. Production holds two overloads, both in use:
--     fn_agent_may_act(text, text, numeric)              STABLE, not security definer, 1,004 chars. Earliest definition in scripts/sql:
--         the_company_gets_a_third_seat_and_it_is_a_sales_engineer.sql, last restated by
--         the_company_limits_bind_every_seat_and_the_ceo_changes_one_only_after_a_day.sql (MANIFEST 2375). Called by
--         fn_support_may_act(text, numeric), fn_ceo_refund_approval_checks_the_process(),
--         fn_reason_apply_accountant__payment_exception(bigint, jsonb), and the it_engineer, accountant and sales_engineer
--         edge functions (supabase/functions/it_engineer/index.ts, accountant/actions/refunds.ts and seat.ts,
--         sales_engineer/actions/operator.ts), which name three parameters and so reach only this overload.
--     fn_agent_may_act(text, text, numeric, text, jsonb)  security definer, 8,421 chars. Added by
--         every_seat_reads_one_pool_and_every_hand_over_comes_back.sql (MANIFEST 2376), which therefore won the name with only
--         this one. Called by supabase/functions/sales_engineer/lib/match_authority.ts (it names p_subject and p_ask) and by no
--         routine on production (prosrc search, 1 Dec 2026).
--   Neither is extra: the later file simply did not restate the earlier overload, the same shape
--   fn_agent_context_both_overloads_are_canonical.sql resolved on 6 Sep 2026 and the_three_arg_overload_was_public.sql on 15 Aug.
-- Both bodies below are the repository's own text of each overload, unchanged; the md5 of each body text equals md5(pg_proc.prosrc) on
-- production (read 1 Dec 2026), and the check read 0 drift for the name with this file in the MANIFEST (1 Dec 2026). Re-applying is a
-- no-op: CREATE OR REPLACE of identical bodies takes no table lock, and the ACL is as on production (SELECT 1 Dec 2026:
-- postgres and service_role only).
--
--   node scripts/apply_sql.mjs scripts/sql/fn_agent_may_act_is_two_overloads_and_one_file_holds_both.sql --apply --ddl
-- prevented by: scripts/checks/canonical_routine_manifest.mjs (the parity job fails when the winning file holds fewer overloads than production)

-- fn_agent_may_act(text, text, numeric): the standing-grant answer; a money action is refused here, only the subject-aware form commits money.
create or replace function public.fn_agent_may_act(p_grantee_role_id text, p_action_class text, p_amount_aed numeric default null)
returns jsonb language plpgsql stable set search_path to 'public', 'pg_temp' as $fn$
declare v jsonb := public.fn_agent_standing_grant(p_grantee_role_id, p_action_class, p_amount_aed);
begin
  -- REVIEW_ceoplan item 6 (LOCAL): ('marketing', 'ad_boost', null) and ('marketing', 'ad_boost', 0) returned may_act true. A
  -- money action is refused here with ANY amount, none and zero included: only the subject-aware form commits money.
  if public.fn_action_is_money(p_action_class) and lower(coalesce(p_action_class, '')) !~ 'refund'
     and coalesce((v->>'may_act')::boolean, false) then
    return jsonb_build_object('may_act', false, 'route', 'hard_limit', 'grant', v->>'grant',
      'reason', format('Money (%s, %s) is allowed only through the subject-aware authority check, fn_agent_may_act(seat, action, amount, subject, ask), which names the amount and commits it against the company limits (founder ledger 1696).',
                       p_action_class, case when coalesce(p_amount_aed, 0) > 0 then 'AED ' || p_amount_aed else 'no amount named' end));
  end if;
  return v;
end $fn$;
revoke execute on function public.fn_agent_may_act(text, text, numeric) from public, anon, authenticated;   -- as on production (SELECT 15 Nov)
grant execute on function public.fn_agent_may_act(text, text, numeric) to service_role;

-- fn_agent_may_act(text, text, numeric, text, jsonb): the subject-aware authority check that commits money against the company limits.
create or replace function public.fn_agent_may_act(p_grantee_role_id text, p_action_class text, p_amount_aed numeric, p_subject text, p_ask jsonb default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $fn$
declare v jsonb := public.fn_agent_standing_grant(p_grantee_role_id, p_action_class, p_amount_aed);   -- the grant as read; money is committed below
        v_subject text := nullif(btrim(coalesce(p_subject, '')), ''); g public.ceo_grant_once; v_h bigint; h public.agent_actions;
        a jsonb := case when jsonb_typeof(p_ask) = 'object' then p_ask else '{}'::jsonb end; v_guard text[]; v_c jsonb;
        v_money boolean := public.fn_action_is_money(p_action_class) or coalesce(p_amount_aed, 0) > 0; v_key text; v_gates jsonb;
begin
  -- never through this check, whoever asks (round 4, R2)
  if public.fn_action_is_destructive_production_change(p_action_class) then
    return jsonb_build_object('may_act', false, 'route', 'release_path', 'asked', false,
      'reason', 'A destructive production change (' || p_action_class || ') keeps its release path; the authority check never decides it (founder ledger 1696 as settled 15 Nov 2026).');
  end if;
  if public.fn_action_weakens_a_message_gate(p_action_class, a) then
    return jsonb_build_object('may_act', false, 'route', 'hard_limit', 'asked', false,
      'reason', 'No seat and no CEO decision messages a person outside the consent, suppression, opt-out and inbox-placement gates, or weakens one.');
  end if;
  if v_money and (p_amount_aed is null or p_amount_aed <= 0) then
    return jsonb_build_object('may_act', false, 'route', 'hard_limit', 'asked', false,
      'reason', 'A money action names its amount in AED (' || p_action_class || '); nothing is asked or allowed without one.');
  end if;
  -- every recipient the action would reach passes the existing gates, before any path answers (review 4, item 4)
  v_gates := public.fn_authority_message_gates(p_action_class, v_subject, a);
  if (v_gates->>'message')::boolean and (v_gates->>'recipients')::int = 0 then
    return jsonb_build_object('may_act', false, 'route', 'hard_limit', 'asked', false, 'gates', v_gates,
      'reason', 'A message action (' || p_action_class || ') names its recipients (subject lead:N or email:x, or ask.email / ask.lead_id / ask.recipients), so every one of them is read against the consent, suppression, opt-out and inbox-placement gates first.');
  end if;
  if jsonb_array_length(v_gates->'refusals') > 0 then
    return jsonb_build_object('may_act', false, 'route', 'hard_limit', 'asked', false, 'gates', v_gates, 'guarded', v_gates->'refusals',
      'reason', 'No grant, standing or single-use, and no CEO decision reaches a person the gates refuse: ' || left(array_to_string(array(select jsonb_array_elements_text(v_gates->'refusals')), '; '), 600));
  end if;
  -- the standing rule permits it: money still fits the company limits, and is committed now
  if coalesce((v->>'may_act')::boolean, false) then
    if not v_money then return v; end if;
    v_c := public.fn_company_spend_commit(p_grantee_role_id, p_action_class, coalesce(v_subject, '-'), p_amount_aed, 'standing_grant', null);
    if not (v_c->>'committed')::boolean then
      return jsonb_build_object('may_act', false, 'route', 'hard_limit', 'asked', false, 'limits', v_c,
        'reason', 'The standing grant allows it; the company limit does not: ' || (v_c->>'why'));
    end if;
    return v || jsonb_build_object('committed', v_c);
  end if;
  if v->>'route' is distinct from 'ceo_case_decision' then return v; end if;
  if v_subject is null then
    return v || jsonb_build_object('asked', false, 'not_asked_because', 'no subject: a single decision is about one exact subject');
  end if;
  -- a single-use grant: this seat, action and subject; no amount with no amount, else an amount within the grant's (review 3,
  -- item 1: "o.amount_aed is null or" made a grant with no amount unlimited money)
  select o.* into g from public.ceo_grant_once o
   where o.seat = p_grantee_role_id and o.action_class = p_action_class and o.subject = v_subject
     and o.used_at is null and o.expires_at > now()
     and ((o.amount_aed is null and p_amount_aed is null)
          or (o.amount_aed is not null and p_amount_aed is not null and p_amount_aed <= o.amount_aed))
   order by o.id limit 1 for update skip locked;
  if found then
    if v_money then
      v_c := public.fn_company_spend_commit(p_grantee_role_id, p_action_class, v_subject, p_amount_aed, 'ceo_allow_once', g.id);
      if not (v_c->>'committed')::boolean then   -- the grant stays unused: today's limit came first
        return jsonb_build_object('may_act', false, 'route', 'hard_limit', 'asked', false, 'grant_once', g.id, 'limits', v_c,
          'reason', 'The CEO allowed it once; the company limit does not, today: ' || (v_c->>'why'));
      end if;
    end if;
    update public.ceo_grant_once set used_at = now() where id = g.id returning * into g;
    return jsonb_build_object('may_act', true, 'route', 'ceo_allow_once', 'grant_once', g.id, 'handoff_id', g.handoff_id,
      'reason', 'The CEO allowed this once for ' || v_subject || ': ' || g.reason, 'used_at', g.used_at, 'committed', v_c,
      'gates', 'every message still passes the consent, suppression, opt-out and inbox-placement gates at send time');
  end if;
  v_guard := public.fn_ceo_authority_guard(p_grantee_role_id, p_action_class, p_amount_aed, a);
  if cardinality(v_guard) > 0 then   -- a hard limit refuses it; asking the CEO could only end in a refusal
    return v || jsonb_build_object('may_act', false, 'route', 'hard_limit', 'asked', false, 'guarded', to_jsonb(v_guard),
      'not_asked_because', 'a company limit refuses it: ' || array_to_string(v_guard, '; '));
  end if;
  -- THE CEO HIMSELF (ledger 1696): his own authority, inside the same limits, with his reason on the record
  if p_grantee_role_id = 'ceo' then
    if length(btrim(coalesce(a->>'why', ''))) < 12 then
      return v || jsonb_build_object('may_act', false, 'route', 'ceo_own_authority', 'asked', false, 'not_asked_because', 'the CEO decides his own action with a reason (why, 12 characters or more)');
    end if;
    insert into public.ceo_grant_once (seat, action_class, subject, amount_aed, reason, expires_at, used_at)
    values ('ceo', p_action_class, v_subject, p_amount_aed, left(btrim(a->>'why'), 600), now() + interval '1 minute', now()) returning * into g;
    if v_money then
      v_c := public.fn_company_spend_commit('ceo', p_action_class, v_subject, p_amount_aed, 'ceo_own_authority', g.id);
      if not (v_c->>'committed')::boolean then
        raise exception 'fn_agent_may_act: the company limit refused the CEO''s own commitment: %', v_c->>'why';
      end if;
    end if;
    return jsonb_build_object('may_act', true, 'route', 'ceo_own_authority', 'grant_once', g.id, 'committed', v_c,
      'reason', 'The CEO decided it on his own authority (founder ledger 1696): ' || g.reason);
  end if;
  if not exists (select 1 from public.org_role r where r.role_id = p_grantee_role_id and r.status = 'active') then
    return v || jsonb_build_object('asked', false, 'not_asked_because', 'only a seat of the company asks the CEO');
  end if;
  v_key := p_action_class || ':' || v_subject || ':' || to_char(now() at time zone 'Asia/Dubai', 'YYYY-MM-DD');
  begin
    v_h := public.fn_seat_handoff(p_grantee_role_id, 'ceo', 'ceo.authority', 'ceo_grant_once', v_key,
             jsonb_build_object('action_class', p_action_class, 'subject', v_subject, 'amount_aed', p_amount_aed,
               'what', left(coalesce(nullif(a->>'what', ''), p_action_class || ' on ' || v_subject), 300),
               'why', left(coalesce(a->>'why', 'not given'), 600), 'facts', coalesce(a->'facts', '{}'::jsonb),
               'ask', a - 'what' - 'why' - 'facts', 'refusal', v->>'reason', 'asked_by', p_grantee_role_id));
  exception when unique_violation then
    -- review 3, item 7: a second refusal in the same instant hit agent_actions_dedupe and aborted its caller's transaction;
    -- the hand-over the first one filed is the answer for both
    select id into v_h from public.agent_actions
     where kind = 'handoff' and agent = 'ceo' and target_id = 'ceo.authority:' || v_key and status <> 'failed' order by id limit 1;
  end;
  select * into h from public.agent_actions where id = v_h;
  return v || jsonb_build_object('asked', v_h is not null, 'handoff_id', v_h, 'status', h.status,
    'answer', case when h.evidence ? 'ceo_decision' then h.evidence->>'reply' end,
    'answer_lands', 'the hand-over''s reply and your pool block (ANSWERED FOR YOU)');
end $fn$;
revoke execute on function public.fn_agent_may_act(text, text, numeric, text, jsonb) from public, anon, authenticated;
grant execute on function public.fn_agent_may_act(text, text, numeric, text, jsonb) to service_role;

-- VERDICT: both overloads are present with the ACL production has, and nothing else was written.
select case
  when to_regprocedure('public.fn_agent_may_act(text,text,numeric)') is null
    or to_regprocedure('public.fn_agent_may_act(text,text,numeric,text,jsonb)') is null
    then 'PROBE FAILED: an fn_agent_may_act overload is missing'
  when has_function_privilege('anon', 'public.fn_agent_may_act(text,text,numeric)', 'execute')
    or has_function_privilege('authenticated', 'public.fn_agent_may_act(text,text,numeric)', 'execute')
    or has_function_privilege('anon', 'public.fn_agent_may_act(text,text,numeric,text,jsonb)', 'execute')
    or has_function_privilege('authenticated', 'public.fn_agent_may_act(text,text,numeric,text,jsonb)', 'execute')
    then 'PROBE FAILED: an fn_agent_may_act overload is executable by anon or authenticated'
  else 'PROBE OK: fn_agent_may_act has its two overloads, closed to anon and authenticated'
end as verdict;
