-- A NULL CUSTOMER NO LONGER SKIPS THE OWNERSHIP CHECK (pre-launch audit, 3 Dec 2026).
-- Seat: ceo. Assigned: ceo.
--
-- fn_cancel_inquiry and fn_edit_inquiry check that a request belongs to the caller only when p_customer is not NULL
-- (`if p_customer is not null and v.customer_id is distinct from p_customer`). Both are security definer, so a caller that
-- passed NULL could cancel or edit any customer's request. Every code path passes the customer (customer_api,
-- fn_wa_customer_request_answer, the sales engineer's revision through fn_reason_apply_sales_engineer__request_revision) and
-- execute is revoked from public, anon and authenticated; this closes the door for the next caller that forgets.
--
-- WHAT THIS CHANGES: a NULL p_customer raises 'p_customer is required' in both routines. Nothing else changes.
--
-- HOW: a plain script, two `create or replace function` statements (no DO block, no dynamic SQL, because the production
-- runner scripts/ci/rehearse_sql.mjs refuses dynamic SQL). Each body is the CURRENT canonical one, byte for byte, with the
-- single ownership line replaced:
--   fn_cancel_inquiry  <- scripts/sql/a_closed_request_is_not_cancelled_edited_or_completed_again_and_a_revealed_one_says_what_to_do.sql
--   fn_edit_inquiry    <- scripts/sql/a_change_to_a_sent_request_is_a_revision_every_quote_names_and_every_supplier_is_told.sql
-- (the latest definitions of each in scripts/sql/MANIFEST.txt order). Signature, security definer, search_path and language
-- are unchanged, so owner and privileges stay as production has them. The Arabic customer messages inside the bodies are
-- unchanged copies of those two files.
--
-- Rollback: apply the two older files named above again (create or replace).
--
-- Apply (the lead runs it; nothing here runs on its own):
--   node scripts/apply_sql.mjs scripts/sql/a_null_customer_no_longer_skips_the_ownership_check_on_cancel_and_edit.sql            -- dry run
--   node scripts/apply_sql.mjs scripts/sql/a_null_customer_no_longer_skips_the_ownership_check_on_cancel_and_edit.sql --apply --ddl

create or replace function public.fn_cancel_inquiry(p_inquiry uuid, p_customer uuid, p_reason text DEFAULT NULL::text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp'
as $function$
declare v inquiries%rowtype; v_paid boolean; v_cnt int; v_warned boolean:=false; v_email text; v_locale text;
        l record; v_told int := 0; v_failed int := 0; v_cust_told boolean := false; v_ar boolean; v_d jsonb;
        v_close int := public.fn_seat_clock_policy('request_revealed_close_days', 60)::int;
begin
  -- review of #1844: locked, so a concurrent reveal or a second cancel cannot interleave with the checks below
  select * into v from inquiries where id=p_inquiry for update;
  if not found then return jsonb_build_object('error','inquiry_not_found'); end if;
  if p_customer is null then raise exception 'p_customer is required'; end if;
  if v.customer_id is distinct from p_customer then
    return jsonb_build_object('error','not_your_inquiry'); end if;
  if v.status='cancelled' or v.pipeline_stage='cancelled' then
    return jsonb_build_object('ok',true,'already_cancelled',true); end if;
  -- 10 Nov 2026 (sales_engineer): a request the platform already ended (expired, lost, closed) is not cancelled on top:
  -- that wrote 'cancelled' over the real end and told its suppliers "the customer cancelled". One list with
  -- _shared/request_closed.ts (scripts/checks/one_list_says_a_request_is_closed.test.mjs reads this one).
  if v.status in ('closed','expired','lost') then
    return jsonb_build_object('error','inquiry_closed','message','This request is already closed.','message_ar','هذا الطلب مغلق.'); end if;
  -- A split request's parts are the requests suppliers quote: a reveal on any part is a reveal on the request.
  select exists(select 1 from transactions t join inquiries u on u.id = t.inquiry_id where u.id = p_inquiry or u.parent_inquiry_id = p_inquiry) into v_paid;
  if v_paid or v.status in ('revealed','completed') or v.pipeline_stage in ('revealed','won')
     or exists (select 1 from inquiries u where u.parent_inquiry_id = p_inquiry and u.status in ('revealed','completed')) then
    -- 10 Nov 2026: it pointed the customer at a close action, and no customer close action exists. What there is: Hire,
    -- and the automatic close of a revealed request with no hire (fn_sales_engineer_request_outcomes, C).
    return jsonb_build_object('error','already_revealed',
      'message','This request has a revealed supplier, so it cannot be cancelled. When the work is agreed, press "I hired this supplier" on their quote; if no hire is recorded, we close the request ' || v_close || ' days after the reveal.',
      'message_ar','لهذا الطلب مورّد كشفتَ بياناته، ولذلك لا يمكن إلغاؤه. وعند الاتفاق على العمل اضغط "تعاقدتُ مع هذا المورّد" على عرضه، وإن لم يُسجَّل أي تعاقد أغلقنا الطلب بعد ' || public.fn_ar_days(v_close) || ' من الكشف.'); end if;

  -- 10 Nov 2026: a split request is cancelled with its parts, which carried on as 'sent' while the parent read cancelled.
  update inquiries set status='cancelled', pipeline_stage='cancelled', outcome='cancelled',
      lost_reason=coalesce(p_reason,'customer_cancelled'), completed_at=now(), stage_changed_at=now()
    where id=p_inquiry or parent_inquiry_id=p_inquiry;
  insert into inquiry_cancellations(inquiry_id,customer_id,reason) values (p_inquiry, v.customer_id, p_reason);

  -- 3 Nov 2026: NOTHING IS ONE-WAY. Every supplier invited to quote is told the job is off (suppliers are written in
  -- English), through customer_support's door, once per request and supplier.
  -- 10 Nov 2026: the suppliers of every part (a split's suppliers are matched to its parts, never to the parent), each
  -- told about the part they were invited to, keyed per part and supplier (a single request keeps its old key).
  for l in select le.id, coalesce(nullif(btrim(le.claimed_by), ''), le.email) as to_email, u.id as unit, u.category, u.emirate, u.rfq_no
             from inquiry_matches x join leads le on le.id = x.supplier_id join inquiries u on u.id = x.inquiry_id
            where (u.id = p_inquiry or u.parent_inquiry_id = p_inquiry) and not coalesce(le.banned, false)
              and coalesce(nullif(btrim(le.claimed_by), ''), le.email, '') like '%@%' loop
    v_d := public.fn_customer_support_takes_delivery(jsonb_build_array(jsonb_build_object(
      'type', 'rfq_cancelled', 'requested_by', 'customer_support', 'channel', 'email', 'to_email', l.to_email,
      'to_role', 'supplier', 'lead_id', l.id, 'inquiry_id', l.unit, 'lang', 'en',
      'subject', 'A request you were invited to quote was cancelled',
      'body', 'The customer cancelled the ' || coalesce(l.category, '') || coalesce(' job in ' || nullif(l.emirate, ''), ' job')
              || ' (request ' || coalesce(l.rfq_no::text, '') || ') you were invited to quote. No quote is needed for it any more, '
              || 'and a quote you already sent will not be used. Thank you for your time.',
      'dedupe_key', 'rfq_cancelled:' || l.unit || ':' || l.id)));
    -- counted as told only when the delivery took it (re-review of #1844)
    if coalesce(v_d->0->>'status', '') in ('done', 'demo_captured') then v_told := v_told + 1; else v_failed := v_failed + 1; end if;
  end loop;

  select email, locale into v_email, v_locale from customers where id=v.customer_id;
  -- ...and the customer gets the confirmation in the request's own language (founder, 28 Sep 2026).
  if v_email is not null and position('@' in v_email)>1 then
    v_ar := coalesce(v.lang, v_locale) = 'ar';
    v_d := public.fn_customer_support_takes_delivery(jsonb_build_array(jsonb_build_object(
      'type', 'inquiry_cancelled', 'requested_by', 'customer_support', 'channel', 'email', 'to_email', v_email,
      'to_role', 'customer', 'inquiry_id', p_inquiry, 'lang', case when v_ar then 'ar' else 'en' end,
      'subject', case when v_ar then 'أُلغي طلبكم رقم ' || coalesce(v.rfq_no::text, '')
                      else 'Your request ' || coalesce(v.rfq_no::text, '') || ' is cancelled' end,
      'body', case when v_ar
        then 'أُلغي طلبكم رقم ' || coalesce(v.rfq_no::text, '') || ' بناءً على رغبتكم، وأبلغنا بذلك المورّدين الذين دعوناهم إلى تقديم عروضهم. '
             || 'وإن كان الإلغاء عن طريق الخطأ، فبإمكانكم نشر الطلب من جديد على https://quotesdone.com'
        else 'Your request ' || coalesce(v.rfq_no::text, '') || ' is cancelled, as you asked, and the suppliers invited to quote have been told. '
             || 'If this was a mistake, you can post the request again at https://quotesdone.com' end,
      'dedupe_key', 'inquiry_cancelled:' || p_inquiry)));
    v_cust_told := coalesce(v_d->0->>'status', '') in ('done', 'demo_captured');
  end if;

  select count(*) into v_cnt from inquiry_cancellations where customer_id=v.customer_id and created_at > now()-interval '30 days';
  if v.customer_id is not null and v_cnt >= 3 then
    if v_email is not null and position('@' in v_email)>1
       and not exists (select 1 from notifications where type='cancel_warning' and to_email=v_email and created_at > now()-interval '30 days') then
      insert into notifications(type,to_email,to_role,inquiry_id,subject,body,channel,status)
      values('cancel_warning', v_email, 'customer', p_inquiry,
        'A quick note about cancelled requests',
        'We noticed a few of your recent requests were cancelled. That is completely fine — but every request you post is prepared and quoted by suppliers who set aside real time for it. To keep things fair for them, we kindly ask that you post requests you intend to proceed with. If you would like help scoping a job before posting, our team is glad to assist.',
        'email','queued');
      v_warned:=true;
    end if;
  end if;
  return jsonb_build_object('ok',true,'cancelled',true,'cancellations_30d',v_cnt,'warned',v_warned,
                            'suppliers_told',v_told,'suppliers_not_reached',v_failed,'customer_told',v_cust_told);
end $function$;

create or replace function public.fn_edit_inquiry(p_inquiry uuid, p_customer uuid, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  v inquiries%rowtype; v_paid boolean;
  v_material boolean := false; v_reason text; v_stale int := 0; v_notified int := 0; v_told int := 0;
  v_cust_email text; v_cust_locale text; v_ar boolean;
  v_req date; v_changes jsonb := '{}'::jsonb; v_rev int; v_lines text := ''; v_lines_ar text := '';
  v_source text := case when p_patch->>'_source' = 'sales_engineer' then 'sales_engineer' else 'portal_edit' end;
  v_change_en text := nullif(btrim(left(coalesce(p_patch->>'_change_en', ''), 600)), '');
  sp record; v_d jsonb; v_cust_told boolean := false; v_body text;
begin
  select * into v from inquiries where id=p_inquiry for update;
  if not found then return jsonb_build_object('error','inquiry_not_found'); end if;
  if p_customer is null then raise exception 'p_customer is required'; end if;
  if v.customer_id is distinct from p_customer then
    return jsonb_build_object('error','not_your_inquiry'); end if;
  select exists(select 1 from transactions where inquiry_id=p_inquiry) into v_paid;
  -- 10 Nov 2026: expired and lost are ends too (one list with _shared/request_closed.ts)
  if v_paid or v.status in ('revealed','completed','cancelled','closed','expired','lost') or v.pipeline_stage in ('revealed','won','cancelled') then
    return jsonb_build_object('error','not_editable','status',v.status,
      'message','This request can no longer be edited.'); end if;
  -- 16 Nov 2026: NO ONE-HOUR CLOCK. A request is revised until it is revealed, paid or closed (the list above).

  if p_patch ? 'required_by' and nullif(btrim(coalesce(p_patch->>'required_by', '')), '') is not null then
    if (p_patch->>'required_by') !~ '^\d{4}-\d{2}-\d{2}$' then
      return jsonb_build_object('error','date_invalid','message','Choose the date the work is needed by.'); end if;
    begin v_req := (p_patch->>'required_by')::date;
    exception when others then return jsonb_build_object('error','date_invalid','message','Choose the date the work is needed by.'); end;
    if v_req < (now() at time zone 'Asia/Dubai')::date then
      return jsonb_build_object('error','date_in_past','message','The date the work is needed by cannot be in the past.'); end if;
  end if;

  -- WHAT CHANGED, field by field, while the old row is still in hand (old -> new). Only a real difference counts.
  if p_patch ? 'summary' and btrim(coalesce(p_patch->>'summary', '')) <> '' and btrim(p_patch->>'summary') is distinct from btrim(coalesce(v.summary, '')) then
    v_changes := v_changes || jsonb_build_object('summary', jsonb_build_object('from', v.summary, 'to', p_patch->>'summary')); end if;
  if p_patch ? 'budget' and (p_patch->>'budget') is distinct from v.budget and coalesce(p_patch->>'budget', '') <> '' then
    v_changes := v_changes || jsonb_build_object('budget', jsonb_build_object('from', v.budget, 'to', p_patch->>'budget')); end if;
  if p_patch ? 'emirate' and coalesce(p_patch->>'emirate', '') <> '' and (p_patch->>'emirate') is distinct from v.emirate then
    v_changes := v_changes || jsonb_build_object('emirate', jsonb_build_object('from', v.emirate, 'to', p_patch->>'emirate')); end if;
  if v_req is not null and v_req is distinct from v.required_by then
    v_changes := v_changes || jsonb_build_object('required_by', jsonb_build_object('from', v.required_by, 'to', v_req)); end if;
  if p_patch ? 'scope_type' and (p_patch->>'scope_type') is distinct from v.scope_type then
    v_changes := v_changes || jsonb_build_object('scope_type', jsonb_build_object('from', v.scope_type, 'to', p_patch->>'scope_type')); end if;
  if p_patch ? 'spec' and (p_patch->'spec') is distinct from v.spec then
    v_changes := v_changes || jsonb_build_object('spec', jsonb_build_object('changed', true)); end if;
  if p_patch ? 'boq' and (p_patch->'boq') is distinct from v.boq then
    v_changes := v_changes || jsonb_build_object('boq', jsonb_build_object('changed', true)); end if;
  if p_patch ? 'trades' and array(select jsonb_array_elements_text(p_patch->'trades')) is distinct from v.trades then
    v_changes := v_changes || jsonb_build_object('trades', jsonb_build_object('from', to_jsonb(v.trades), 'to', p_patch->'trades')); end if;

  if v_changes = '{}'::jsonb then
    return jsonb_build_object('ok', true, 'edited', false, 'revision', v.revision, 'material_change', false,
                              'quotes_staled', 0, 'suppliers_notified', 0, 'editable_until', null);
  end if;

  -- Material: the fields a price is computed from (11 Aug 2026), and since 16 Nov the date it is needed by. The description
  -- alone is not: a typo fixed must not send three quotes back; the quoting suppliers are asked to confirm instead.
  v_material := v_changes ?| array['spec', 'boq', 'budget', 'scope_type', 'emirate', 'trades', 'required_by'];
  v_rev := coalesce(v.revision, 1) + 1;

  update inquiries set
    summary   = coalesce(nullif(btrim(coalesce(p_patch->>'summary', '')), ''), summary),
    raw_input = coalesce(p_patch->>'raw_input', raw_input),
    budget    = coalesce(nullif(p_patch->>'budget', ''), budget),
    emirate   = coalesce(nullif(p_patch->>'emirate', ''), emirate),
    required_by = coalesce(v_req, required_by),
    scope_type= coalesce(p_patch->>'scope_type', scope_type),
    spec      = case when p_patch ? 'spec' then p_patch->'spec' else spec end,
    boq       = case when p_patch ? 'boq' then p_patch->'boq' else boq end,
    trades    = case when p_patch ? 'trades' then array(select jsonb_array_elements_text(p_patch->'trades')) else trades end,
    keywords  = case when p_patch ? 'keywords' then array(select jsonb_array_elements_text(p_patch->'keywords')) else keywords end,
    revision  = v_rev
    where id=p_inquiry;

  -- The change in words a supplier reads (English; suppliers see the budget, the emirate and the date, never the customer).
  v_lines := concat_ws(chr(10),
    -- the budget is his free text and this line reaches suppliers by e-mail, outside the supplier gate: his contacts and name come out
    case when v_changes ? 'budget' then '- Budget: ' || coalesce(public.fn_scrub_customer_identity(v_changes->'budget'->>'from', v.customer_id), 'not stated') || ' -> ' || public.fn_scrub_customer_identity(v_changes->'budget'->>'to', v.customer_id) end,
    case when v_changes ? 'required_by' then '- Needed by: ' || coalesce(to_char((v_changes->'required_by'->>'from')::date, 'DD Mon YYYY'), 'not stated') || ' -> ' || to_char((v_changes->'required_by'->>'to')::date, 'DD Mon YYYY') end,
    case when v_changes ? 'emirate' then '- Emirate: ' || coalesce(v_changes->'emirate'->>'from', 'not stated') || ' -> ' || (v_changes->'emirate'->>'to') end,
    case when v_changes ? 'summary' then '- The description of the work was updated (open the request to read it).' end,
    case when v_changes ?| array['spec', 'boq', 'trades', 'scope_type'] then '- The specification or items changed (open the request to read them).' end);
  v_lines_ar := concat_ws(chr(10),
    case when v_changes ? 'budget' then '- الميزانية: ' || public.fn_scrub_customer_identity(v_changes->'budget'->>'to', v.customer_id) end,
    case when v_changes ? 'required_by' then '- التاريخ المطلوب: ' || to_char((v_changes->'required_by'->>'to')::date, 'YYYY-MM-DD') end,
    case when v_changes ? 'emirate' then '- الإمارة: ' || (v_changes->'emirate'->>'to') end,
    case when v_changes ? 'summary' then '- وصف العمل' end);
  v_reason := 'The customer changed this request on ' || to_char(now() at time zone 'Asia/Dubai','DD Mon YYYY HH24:MI')
           || ' (Dubai), after this quote was submitted. It is now revision ' || v_rev || ' of the request.' || chr(10) || v_lines;

  if v_material then
    -- Stale the live quotes and tell each supplier what changed, in one statement so a quote can never be reverted
    -- without its supplier being told (11 Aug 2026). The quote keeps the revision it priced (priced_revision).
    with staled as (
      update quotes q
         set stale_at = now(), stale_reason = v_reason, status = 'draft'
       where q.inquiry_id = p_inquiry
         and q.stale_at is null
         and coalesce(q.status,'') in ('submitted','draft')
      returning q.id, q.supplier_id
    ),
    told as (
      insert into notifications(type, to_email, to_role, lead_id, inquiry_id, quote_id, channel, subject, body, status)
      select 'quote_requirements_changed',
             coalesce(l.claimed_by, l.email), 'supplier', s.supplier_id, p_inquiry, s.id, 'email',
             'The customer changed this request (revision ' || v_rev || ') — please re-quote',
             'Hello ' || coalesce(l.company_name,'') || ',' || chr(10) || chr(10) ||
             'A customer has changed the requirements of a request you had already quoted, so your quote has been set back to draft and is no longer being shown to them.' || chr(10) || chr(10) ||
             'What changed (revision ' || v_rev || ' of request ' || coalesce(v.rfq_no::text, '') || '):' || chr(10) || v_lines || chr(10) ||
             coalesce(chr(10) || 'In the sales engineer''s words: ' || v_change_en || chr(10), '') || chr(10) ||
             'Please open the request in your supplier portal, review what changed, and submit an updated quote. Your original figures are still there — nothing has been deleted.' || chr(10) || chr(10) ||
             'QuotesDone',
             'queued'
        from staled s join leads l on l.id = s.supplier_id
       where coalesce(l.claimed_by, l.email) is not null
      returning 1
    )
    select (select count(*) from staled), (select count(*) from told) into v_stale, v_notified;
  end if;

  -- Every other invited supplier is told too: one who quoted (description only) confirms his quote still stands; one who has
  -- not quoted quotes the revised request. Through customer_support's door, once per revision and supplier.
  for sp in select le.id, coalesce(nullif(btrim(le.claimed_by), ''), le.email) as to_email,
                  exists (select 1 from quotes q where q.inquiry_id = p_inquiry and q.supplier_id = le.id
                           and coalesce(q.status, '') = 'submitted' and q.stale_at is null) as quoted
             from inquiry_matches x join leads le on le.id = x.supplier_id
            where x.inquiry_id = p_inquiry and not coalesce(le.banned, false)
              and coalesce(nullif(btrim(le.claimed_by), ''), le.email, '') like '%@%'
              and not exists (select 1 from quotes q2 where q2.inquiry_id = p_inquiry and q2.supplier_id = le.id and q2.stale_at >= now() - interval '1 minute') loop
    v_body := 'The customer changed the ' || coalesce(v.category, '') || coalesce(' job in ' || nullif(coalesce(nullif(p_patch->>'emirate', ''), v.emirate), ''), ' job')
           || ' (request ' || coalesce(v.rfq_no::text, '') || '). It is now revision ' || v_rev || '.' || chr(10) || chr(10)
           || 'What changed:' || chr(10) || v_lines || chr(10)
           || coalesce(chr(10) || 'In the sales engineer''s words: ' || v_change_en || chr(10), '') || chr(10)
           || case when sp.quoted then 'You have already quoted: please confirm your quote still stands for revision ' || v_rev || ', or revise it, in your QuotesDone supplier portal.'
                   else 'Please quote the revised request in your QuotesDone supplier portal.' end;
    v_d := public.fn_customer_support_takes_delivery(jsonb_build_array(jsonb_build_object(
      'type', 'rfq_addendum', 'requested_by', 'sales_engineer', 'channel', 'email', 'to_email', sp.to_email,
      'to_role', 'supplier', 'lead_id', sp.id, 'inquiry_id', p_inquiry, 'lang', 'en',
      'subject', 'The customer changed a request you were invited to quote (revision ' || v_rev || ')', 'body', v_body,
      'dedupe_key', 'request_revision:' || p_inquiry || ':' || v_rev || ':' || sp.id)));
    if coalesce(v_d->0->>'status', '') in ('done', 'demo_captured', 'pending', 'needs_review') then v_told := v_told + 1; end if;
  end loop;

  select email, locale into v_cust_email, v_cust_locale from customers where id = v.customer_id;
  v_ar := coalesce(v.lang, v_cust_locale) = 'ar';
  if v_cust_email is not null and position('@' in v_cust_email) > 1 and (v_stale > 0 or v_source = 'sales_engineer') then
    -- The customer knows what his change did: his quotes went back for fresh prices, and (a change sent by message, which he
    -- did not see recorded on a form) what the record now says. In the request's language.
    v_d := public.fn_customer_support_takes_delivery(jsonb_build_array(jsonb_build_object(
      'type', 'inquiry_edit_staled_quotes', 'requested_by', 'sales_engineer', 'channel', 'email', 'to_email', v_cust_email,
      'to_role', 'customer', 'inquiry_id', p_inquiry, 'lang', case when v_ar then 'ar' else 'en' end,
      'subject', case when v_ar then 'حدّثنا طلبكم رقم ' || coalesce(v.rfq_no::text, '') else 'Your request ' || coalesce(v.rfq_no::text, '') || ' is updated' end,
      'body', case when v_ar
        then 'حدّثنا طلبكم رقم ' || coalesce(v.rfq_no::text, '') || ' بالتغيير الذي أرسلتموه، وهو الآن النسخة ' || v_rev || ':' || chr(10) || v_lines_ar || chr(10) || chr(10)
             || case when v_stale > 0 then 'أعدنا ' || v_stale || ' من العروض المقدَّمة إلى أصحابها ليسعّروا الطلب المعدَّل، وستظهر الأسعار الجديدة عند وصولها.'
                     else 'وأبلغنا المورّدين المدعوّين بالتغيير.' end
             || chr(10) || chr(10) || 'QuotesDone'
        else 'We have updated your request ' || coalesce(v.rfq_no::text, '') || ' with your change. It is now revision ' || v_rev || ':' || chr(10) || v_lines || chr(10) || chr(10)
             || case when v_stale > 0 then 'The ' || v_stale || ' quote(s) already submitted no longer match it, so we have asked those suppliers to re-quote. The new prices will appear as they arrive; you do not need to do anything.'
                     else 'The invited suppliers have been told.' end
             || chr(10) || chr(10) || 'QuotesDone' end,
      'dedupe_key', 'request_revision_customer:' || p_inquiry || ':' || v_rev)));
    v_cust_told := coalesce(v_d->0->>'status', '') in ('done', 'demo_captured', 'pending', 'needs_review');
  end if;

  if v_stale > 0 then
    -- THE SALES ENGINEER OWNS AN RFQ WHOSE QUOTES WENT BACK (CP-04).
    insert into agent_actions(agent, kind, status, risk, title, recommendation, detail, target_table, target_id)
    values ('sales_engineer','requote_required','needs_review','medium',
            'Requirements changed after ' || v_stale || ' quote(s) were submitted (revision ' || v_rev || ')',
            'Watch that the invited suppliers actually re-quote. If they do not, the customer is left with a request that had prices and now has none.',
            jsonb_build_object('inquiry_id', p_inquiry, 'quotes_staled', v_stale, 'revision', v_rev, 'changes', v_changes,
                               'suppliers_notified', v_notified, 'changed_at', now()),
            'inquiries', p_inquiry::text);
  end if;

  insert into inquiry_revision (inquiry_id, revision, changes, change_en, source, note_id, held_id, quotes_staled, suppliers_told, customer_told)
  values (p_inquiry, v_rev, v_changes, v_change_en, v_source,
          case when (p_patch->>'_note_id') ~ '^\d+$' then (p_patch->>'_note_id')::bigint end,
          case when (p_patch->>'_held_id') ~ '^\d+$' then (p_patch->>'_held_id')::bigint end,
          v_stale, v_notified + v_told, v_cust_told);

  return jsonb_build_object('ok',true,'edited',true,'editable_until',null, 'revision', v_rev, 'changes', v_changes,
                            'material_change', v_material,
                            'quotes_staled', v_stale,
                            'suppliers_notified', v_notified + v_told,
                            'customer_told', v_cust_told);
end $function$;

-- The verdict the runner reads (a plain SELECT, last).
select case
  when position('p_customer is required' in pg_get_functiondef('public.fn_cancel_inquiry(uuid, uuid, text)'::regprocedure)) = 0
    then 'PROBE FAILED: fn_cancel_inquiry still accepts a NULL customer'
  when position('p_customer is required' in pg_get_functiondef('public.fn_edit_inquiry(uuid, uuid, jsonb)'::regprocedure)) = 0
    then 'PROBE FAILED: fn_edit_inquiry still accepts a NULL customer'
  when position('p_customer is not null and' in pg_get_functiondef('public.fn_cancel_inquiry(uuid, uuid, text)'::regprocedure)
                                           || pg_get_functiondef('public.fn_edit_inquiry(uuid, uuid, jsonb)'::regprocedure)) > 0
    then 'PROBE FAILED: an ownership check still has its NULL exemption'
  else 'PROBE OK: a NULL customer raises in fn_cancel_inquiry and fn_edit_inquiry' end as verdict;
