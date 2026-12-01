-- BOTH fn_ceo_plan_measure OVERLOADS IN ONE FILE. Seat: it_engineer. 1 Dec 2026. Manifest hygiene, no behaviour change.
--
-- MEASURED (read-only, production htdblwldjkcgjvmqkbeh, 1 Dec 2026): canonical_routine_manifest.mjs reported
--   fn_ceo_plan_measure  DRIFTED - 0 canonical body(ies) not deployed, 1 deployed body(ies) not in the canonical file
--   (2 live overload(s), 1 canonical). The check resolves a routine by NAME to the latest MANIFEST file that defines it and
--   expects every live overload's body there. Production holds two unrelated routines that share the name, both security
--   definer, both in use:
--     fn_ceo_plan_measure(text, timestamptz, timestamptz)  returns numeric, 3,811 chars: the one measure the CEO uses, per key
--         and window. Earliest definition in scripts/sql: the_ceo_plans_every_day_and_directs_the_seats.sql (MANIFEST 1567). Called by
--         fn_ambition_measure, fn_ceo_daily_run, fn_ceo_plan_followup, fn_ceo_plan_funnel, fn_ceo_plan_review,
--         fn_founder_whatsapp_figures, fn_marketing_report_figures and fn_seat_takes_ceo_directive.
--     fn_ceo_plan_measure(timestamptz)  returns jsonb, 1,937 chars: the daily read of the filed bets. Added by
--         the_ceo_thinks_plans_and_orders_every_week.sql (MANIFEST 2378), which therefore won the name with only this
--         one. Called by fn_ceo_plan_due(timestamptz, boolean).
--   Neither is extra: the later file did not restate the earlier overload, the same shape
--   fn_agent_context_both_overloads_are_canonical.sql resolved on 6 Sep 2026.
-- Both bodies below are the repository's own text of each overload, unchanged; the md5 of each body text equals md5(pg_proc.prosrc) on
-- production (read 1 Dec 2026), and the check read 0 drift for the name with this file in the MANIFEST (1 Dec 2026). Re-applying is a
-- no-op: CREATE OR REPLACE of identical bodies takes no table lock, and the ACL is as on production (SELECT 1 Dec 2026:
-- postgres and service_role only).
--
--   node scripts/apply_sql.mjs scripts/sql/fn_ceo_plan_measure_is_two_overloads_and_one_file_holds_both.sql --apply --ddl
-- prevented by: scripts/checks/canonical_routine_manifest.mjs (the parity job fails when the winning file holds fewer overloads than production)

-- fn_ceo_plan_measure(text, timestamptz, timestamptz): every number the CEO uses, defined once.
create or replace function public.fn_ceo_plan_measure(p_key text, p_from timestamptz, p_to timestamptz)
returns numeric language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $fn$
declare v numeric; v_sent numeric; v_bounced numeric;
begin
  case p_key
  when 'invitations_delivered' then
    select count(*) into v from public.notifications n left join public.leads l on l.id = n.lead_id
     where n.type = 'supplier_invite' and n.provider_message_id is not null
       and n.sent_at >= p_from and n.sent_at < p_to
       and coalesce(n.to_email,'') not ilike '%@example.invalid'
       and not (coalesce(l.is_demo,false) or coalesce(l.company_name,'') ilike 'ZZ DEMO%' or coalesce(l.email,'') ilike '%@example.invalid');
  when 'registrations_submitted', 'registrations_verified' then
    select count(*) into v from public.leads l
     where case when p_key = 'registrations_submitted' then l.registration_submitted_at else l.approved_at end >= p_from
       and case when p_key = 'registrations_submitted' then l.registration_submitted_at else l.approved_at end <  p_to
       and not (coalesce(l.is_demo,false) or coalesce(l.company_name,'') ilike 'ZZ DEMO%' or coalesce(l.email,'') ilike '%@example.invalid');
  when 'stranded_submissions' then
    select count(*) into v from public.leads l
     where l.registration_submitted_at < p_to - interval '24 hours' and l.approved_at is null and l.rejection_reason is null
       and not (coalesce(l.is_demo,false) or coalesce(l.company_name,'') ilike 'ZZ DEMO%' or coalesce(l.email,'') ilike '%@example.invalid');
  when 'inquiries_posted', 'quote_coverage_pct' then
    with i as (
      select i.id from public.inquiries i join public.customers c on c.id = i.customer_id
       where i.parent_inquiry_id is null and i.created_at >= p_from
         and i.created_at < case when p_key = 'quote_coverage_pct' then p_to - interval '3 days' else p_to end
         and coalesce(i.provenance->>'source','') not in ('demo_factory','e2e')
         and not (coalesce(c.is_demo,false) or coalesce(c.full_name,'') ilike 'ZZ DEMO%'
                  or coalesce(c.email,'') ilike '%@example.invalid' or coalesce(c.phone,'') like '+9715000000%'))
    select case when p_key = 'inquiries_posted' then count(*)
                when count(*) = 0 then null     -- no request old enough to judge: not measurable, not zero
                else round(100.0 * count(*) filter (where (select count(*) from public.quotes q where q.inquiry_id = i.id) >= 3) / count(*), 1) end
      into v from i;
  when 'reveals_paid', 'fee_aed' then
    select case when p_key = 'reveals_paid' then count(*) else coalesce(sum(coalesce(t.reveal_fee, t.app_fee, 0)), 0) end into v
      from public.transactions t join public.customers c on c.id = t.customer_id
     where t.payment_ref ~ '^(pi|ch|py)_' and t.revealed_at >= p_from and t.revealed_at < p_to
       and not (coalesce(c.is_demo,false) or coalesce(c.full_name,'') ilike 'ZZ DEMO%' or coalesce(c.email,'') ilike '%@example.invalid');
  when 'bounce_pct_7d' then
    -- the same reading as the channel_volume rule in fn_ceo_decisions_evaluate
    select count(*) into v_sent from public.notifications
     where channel = 'email' and status = 'sent' and sent_at > p_to - interval '7 days' and sent_at <= p_to;
    select count(*) into v_bounced from public.email_suppressions
     where reason ilike '%bounce%' and created_at > p_to - interval '7 days' and created_at <= p_to;
    v := case when v_sent >= 20 then round(100.0 * v_bounced / v_sent, 2) end;   -- under 20 sends is not a rate
  when 'contactable_leads' then
    select count(*) into v from public.leads l
     where l.email is not null and l.invited_at is null and coalesce(l.invite_status,'') <> 'bounced'
       and not (coalesce(l.is_demo,false) or coalesce(l.company_name,'') ilike 'ZZ DEMO%' or coalesce(l.email,'') ilike '%@example.invalid');
  else
    raise exception 'fn_ceo_plan_measure: unknown measure %', p_key;
  end case;
  return v;
end $fn$;
revoke execute on function public.fn_ceo_plan_measure(text, timestamptz, timestamptz) from public, anon, authenticated;

-- fn_ceo_plan_measure(timestamptz): measure the bets and learn.
create or replace function public.fn_ceo_plan_measure(p_at timestamptz default now())
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $fn$
declare b public.ceo_plan_bet; v_r jsonb; n_met int := 0; n_missed int := 0; n_closed int := 0; v_met boolean;
begin
  for b in select x.* from public.ceo_plan_bet x join public.ceo_plan_week w on w.id = x.plan_id
            where x.status = 'filed' and w.world = public.fn_ceo_plan_world() order by x.id loop
    v_r := public.fn_ceo_plan_bet_reading(b.id);
    v_met := coalesce((v_r->>'met')::boolean, false);
    if b.handoff_id is not null then
      update public.agent_actions set detail = detail || jsonb_build_object('reading_now', v_r) where id = b.handoff_id and status = 'pending';
    end if;
    if v_met then
      update public.ceo_plan_bet set status = 'met', actual = (v_r->>'value')::numeric, met_at = coalesce(met_at, p_at), scored_at = p_at where id = b.id;
      n_met := n_met + 1;
    elsif b.due_at is not null and b.due_at < p_at then
      update public.ceo_plan_bet set status = 'missed', actual = (v_r->>'value')::numeric, scored_at = p_at where id = b.id;
      n_missed := n_missed + 1;
    end if;
  end loop;
  -- a met bet whose order the seat has not reported for 20 hours is closed by its measure
  for b in select x.* from public.ceo_plan_bet x join public.agent_actions a on a.id = x.handoff_id join public.ceo_plan_week w on w.id = x.plan_id
            where x.status = 'met' and a.status = 'pending' and x.met_at < p_at - interval '20 hours' and w.world = public.fn_ceo_plan_world() loop
    perform public.fn_seat_handoff_complete(b.handoff_id, jsonb_build_object('outcome', 'met', 'reply',
      'Met, measured by the CEO: ' || coalesce(b.actual::text, '?') || ' against ' || coalesce(b.target::text, '?') || ' (' || b.measure || '); the seat did not report it',
      'not_cited', jsonb_build_object('reason', 'closed by its measure', 'by', 'ceo')));
    n_closed := n_closed + 1;
  end loop;
  return jsonb_build_object('met', n_met, 'missed', n_missed, 'closed_by_measure', n_closed);
end $fn$;
revoke execute on function public.fn_ceo_plan_measure(timestamptz) from public, anon, authenticated;

-- VERDICT: both overloads are present and closed to anon and authenticated, and nothing else was written.
select case
  when to_regprocedure('public.fn_ceo_plan_measure(text,timestamptz,timestamptz)') is null
    or to_regprocedure('public.fn_ceo_plan_measure(timestamptz)') is null
    then 'PROBE FAILED: an fn_ceo_plan_measure overload is missing'
  when has_function_privilege('anon', 'public.fn_ceo_plan_measure(text,timestamptz,timestamptz)', 'execute')
    or has_function_privilege('authenticated', 'public.fn_ceo_plan_measure(text,timestamptz,timestamptz)', 'execute')
    or has_function_privilege('anon', 'public.fn_ceo_plan_measure(timestamptz)', 'execute')
    or has_function_privilege('authenticated', 'public.fn_ceo_plan_measure(timestamptz)', 'execute')
    then 'PROBE FAILED: an fn_ceo_plan_measure overload is executable by anon or authenticated'
  else 'PROBE OK: fn_ceo_plan_measure has its two overloads, closed to anon and authenticated'
end as verdict;
