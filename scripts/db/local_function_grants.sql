-- local_function_grants.sql — WHO MAY EXECUTE WHICH ROUTINE, as production has it (it_engineer, 1 Dec 2026).
-- Applied by scripts/db/local_pg16.mjs after the schema and the seeds.
--
-- The schema mirror carries routine bodies but no grants, so a routine built on a plain Postgres keeps the default EXECUTE for PUBLIC and the
-- local database answered "callable by anon/authenticated" for every routine. The rolled-back rehearsal of
-- scripts/sql/complaints_quotes_reveals_and_support_replies_each_run_on_a_clock_probe.sql asserts the opposite for eleven clock routines, so
-- it could not pass on the local database, where every rehearsal runs since 13 Nov. Measured on production 1 Dec 2026: of 2,773 routines in public,
-- 110 of the application's own are executable by anon or authenticated (a = anon, u = authenticated); every other one is closed to both.
-- (The 145 routines of pgvector and pg_trgm that are also open are the extensions' own and do not exist locally.)
-- This closes every routine, then opens exactly those 110 (a routine that does not exist locally is skipped).
-- Regenerate the list from production with: select p.oid::regprocedure::text || '|' || ... (the query in docs/runbooks/local-database.md).
-- prevented by: scripts/checks/every_duty_has_an_owner_and_a_clock.test.mjs (its probe asserts the closed state of eleven routines)
revoke execute on all functions in schema public from public, anon, authenticated;
do $grants$
declare
  v text; sig text; flags text; oid_ regprocedure;
begin
  foreach v in array array[
    '_rfq_answered(text)|au',
    '_rfq_concept(text)|au',
    'a00_llm_attempt_immutable()|au',
    'fn_accountant_knowledge_search_vector()|au',
    'fn_action_holder(text,text)|au',
    'fn_ad_decision_mark_executed(bigint,text,jsonb)|au',
    'fn_ad_spend_ceiling_guard()|au',
    'fn_ad_spend_daily_ceiling()|au',
    'fn_add_working_days(timestamp with time zone,integer)|au',
    'fn_ads_manage(boolean,text)|au',
    'fn_agent_action_hand_to_owner(bigint,text,text)|au',
    'fn_alert_severe(text)|au',
    'fn_ar_norm(text)|au',
    'fn_artifact_review_valid()|au',
    'fn_authority_rank(text)|au',
    'fn_budget_available(text)|au',
    'fn_ceo_approval_append_only()|au',
    'fn_ceo_binding_constraint(jsonb)|au',
    'fn_ceo_command_state_guard()|au',
    'fn_ceo_knowledge_search_vector()|au',
    'fn_company_registration_name_key(text)|au',
    'fn_customer_document_refs()|-u',
    'fn_customer_documents(text,text,integer,text[])|-u',
    'fn_customer_spec_guide(text)|-u',
    'fn_decision_trace_immutable()|au',
    'fn_dept_module_scope(text)|au',
    'fn_derive_supplier_registration_state()|au',
    'fn_emit_campaign_published_from_content()|au',
    'fn_emit_customer_complaint_from_review()|au',
    'fn_emit_refund_requested_from_transaction()|au',
    'fn_expense_document_coverage()|au',
    'fn_expense_document(bigint)|au',
    'fn_founder_instruction_needs_evidence()|au',
    'fn_gate_state_satisfies(gate_state)|au',
    'fn_internal_credential_audit_immutable()|au',
    'fn_is_demo_email(text)|au',
    'fn_is_demo_phone(text)|au',
    'fn_is_matchable(boolean,boolean,boolean,text,boolean,integer)|au',
    'fn_is_working_day(date)|au',
    'fn_it_engineer_knowledge_search_vector()|au',
    'fn_jsonb_text_array(jsonb)|au',
    'fn_knowledge_provenance_stamp()|au',
    'fn_knowledge_staleness_tag(date,text)|au',
    'fn_marketplace_analytics()|au',
    'fn_matching_strike_limit()|au',
    'fn_notification_attachment_policy()|au',
    'fn_ops_knowledge_embedding_status()|au',
    'fn_ops_metrics()|au',
    'fn_org_task_close_needs_an_act()|au',
    'fn_org_task_done_needs_a_determination()|au',
    'fn_org_task_root_cause_guard()|au',
    'fn_os_fresh_start_at()|au',
    'fn_pdpl_actor()|au',
    'fn_phase1_rollback_log_immutable()|au',
    'fn_priority_backlog_reorder()|au',
    'fn_refund_amount_aed(numeric,timestamp with time zone,timestamp with time zone)|-u',
    'fn_refund_ceo_approval_only()|au',
    'fn_refund_document_coverage()|au',
    'fn_refund_document(bigint)|au',
    'fn_refund_execution_requires_ceo_approval()|au',
    'fn_refunds_settled_at()|au',
    'fn_rehearsal_window_covers(timestamp with time zone)|au',
    'fn_reveal_refund_window_ends(timestamp with time zone)|-u',
    'fn_revenue_document_coverage()|au',
    'fn_revenue_document(uuid)|au',
    'fn_rfq_score(inquiries)|au',
    'fn_sales_knowledge_search_vector()|au',
    'fn_screening_normalise(text)|au',
    'fn_screening_tokens(text)|au',
    'fn_seat_for_surface(boolean,text)|au',
    'fn_security_audit_immutable()|au',
    'fn_seniority_rank(text)|au',
    'fn_strategy_metrics()|au',
    'fn_supplier_exception_days()|au',
    'fn_support_knowledge_search_vector()|au',
    'fn_support_may_act(text,numeric)|au',
    'fn_support_open_reports()|au',
    'fn_trade_licence_key(text)|au',
    'fn_ui_label(text,text)|au',
    'fn_usd_to_aed()|au',
    'fn_wa_model_brief()|au',
    'fn_wa_off_topic_reply()|au',
    'fn_wa_unmatched_reply()|au',
    'fn_working_days_between(timestamp with time zone,timestamp with time zone)|au',
    'kb_match(vector,integer,text)|au',
    'kb_sync()|au',
    'margin_rate(numeric)|au',
    'mask_contacts_jsonb(jsonb)|au',
    'mask_contacts(text)|au',
    'mask_name(text,text)|au',
    'pdpl_cancel_me(uuid)|-u',
    'pdpl_confirm_me(uuid,text)|-u',
    'pdpl_request_me(text)|-u',
    'pdpl_status_me()|-u',
    'reveal_fee(numeric,timestamp with time zone)|au',
    'trg_declog_immutable()|au',
    'trg_inquiry_answer_value_immutable()|au',
    'trg_mask_quote_contact()|au',
    'trg_org_role_no_cycle()|au',
    'trg_org_role_touch()|au',
    'trg_p2c1_append_only()|au',
    'trg_pages_dirty()|au',
    'trg_quote_committed_hash()|au',
    'trg_refunds_touch()|au',
    'trg_reg_gov_fn()|au',
    'trg_rfq_complete()|au',
    'trg_scenario_expected_needs_ledger()|au',
    'trg_screening_entry_normalise()|au',
    'trg_step_run_actor_is_a_real_employee()|au',
    'trg_supplier_brief_immutable()|au'
  ] loop
    sig := split_part(v, '|', 1); flags := split_part(v, '|', 2);
    oid_ := to_regprocedure('public.' || sig);
    if oid_ is null then continue; end if;
    if substr(flags, 1, 1) = 'a' then execute format('grant execute on function %s to anon', oid_); end if;
    if substr(flags, 2, 1) = 'u' then execute format('grant execute on function %s to authenticated', oid_); end if;
  end loop;
end
$grants$;
