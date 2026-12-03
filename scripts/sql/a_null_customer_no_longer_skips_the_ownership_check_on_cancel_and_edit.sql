-- A NULL CUSTOMER NO LONGER SKIPS THE OWNERSHIP CHECK (pre-launch audit, 3 Dec 2026).
-- Seat: ceo. Assigned: ceo.
--
-- fn_cancel_inquiry and fn_edit_inquiry check that a request belongs to the caller only when p_customer is not NULL
-- (`if p_customer is not null and v.customer_id is distinct from p_customer`). Both are security definer, so a caller that
-- passed NULL could cancel or edit any customer's request. Every code path passes the customer (customer_api,
-- fn_wa_customer_request_answer, the sales engineer's revision through fn_reason_apply_sales_engineer__request_revision) and
-- execute is revoked from public, anon and authenticated; this closes the door for the next caller that forgets.
--
-- WHAT THIS CHANGES: a NULL p_customer raises an exception in both routines. Nothing else changes.
--
-- HOW: the one test line is replaced inside the routine's CURRENT definition, read back with pg_get_functiondef and run
-- again with create or replace, so everything else stays exactly as production has it, owner and privileges included. This
-- is deliberately not a copy of the two bodies: they carry Arabic customer messages, and a copy would put those lines into a new file
-- that scripts/checks/every_arabic_message_is_written_not_translated.test.mjs would hold for review. If the live definition does
-- not contain the expected line the script RAISES and changes nothing. Idempotent: a routine already patched is skipped.
-- Follow-up for whoever next edits these routines in the repository (fn_cancel_inquiry:
-- a_closed_request_is_not_cancelled_edited_or_completed_again_and_a_revealed_one_says_what_to_do.sql; fn_edit_inquiry:
-- a_change_to_a_sent_request_is_a_revision_every_quote_names_and_every_supplier_is_told.sql): carry the same raise into
-- the canonical body when that file is next touched, with its Arabic lines reviewed.
--
-- Rollback: apply the two definitions named above again (create or replace).
--
-- Apply (the lead runs it; nothing here runs on its own):
--   node scripts/apply_sql.mjs scripts/sql/a_null_customer_no_longer_skips_the_ownership_check_on_cancel_and_edit.sql            -- dry run
--   node scripts/apply_sql.mjs scripts/sql/a_null_customer_no_longer_skips_the_ownership_check_on_cancel_and_edit.sql --apply --ddl

do $patch$
declare
  v_old constant text := E'  if p_customer is not null and v.customer_id is distinct from p_customer then';
  v_new constant text := E'  if p_customer is null then raise exception ''p_customer is required''; end if;\n  if v.customer_id is distinct from p_customer then';
  v_sig text;
  v_def text;
begin
  foreach v_sig in array array['public.fn_cancel_inquiry(uuid, uuid, text)', 'public.fn_edit_inquiry(uuid, uuid, jsonb)'] loop
    v_def := pg_get_functiondef(v_sig::regprocedure);
    if position('p_customer is required' in v_def) > 0 then continue; end if;
    if position(v_old in v_def) = 0 then
      raise exception '% does not contain the expected ownership line; nothing changed', v_sig;
    end if;
    execute replace(v_def, v_old, v_new);
  end loop;
end
$patch$;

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
