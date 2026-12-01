-- THE FOUNDER FUNDING SETTING AND THE COMPLIANCE SOURCES ARE IN THE DAILY EXPORT. 1 Dec 2026.
-- Seat: it_engineer.
--
-- WHY. public.table_export_registry excluded both tables as 'no_writer' ("FROZEN: no routine, edge function or app code
-- writes it, so its content cannot drift", 29 Sep 2026). Two files applied on 17 Nov 2026, while GitHub Actions was off, gave
-- each a writer, so each now changes and was in no daily backup:
--   gl_settings          fn_accountant_founder_commitment_record upserts 'founder_committed_funding_aed_per_month' from the
--                        founder's ledger word (the_books_tell_the_ceo_what_a_request_costs_and_how_long_the_money_lasts.sql);
--   compliance_sources   fn_compliance_sources_record and fn_reason_apply_ceo__compliance_change update each source's monthly
--                        fetch and change state (every_compliance_source_is_fetched_monthly_and_a_change_reaches_the_seat_it_
--                        affects.sql).
-- Caught by scripts/checks/every_table_is_exported_or_explicitly_excluded.test.mjs ("a no_writer table still has no writer")
-- on the first CI run after Actions was switched on again (1 Dec 2026). Both tables have a primary key (gl_settings: key;
-- compliance_sources: id), so the export can page them. The frozen no_writer category shrinks from 244 by these two.
--
-- WHAT IT CHANGES: two registry rows, exported = true. No table, column, policy, grant or routine.

insert into public.table_export_registry (table_name, exported, category, reason, added_by) values
  ('gl_settings', true, 'accounting', 'Ledger settings; fn_accountant_founder_commitment_record writes the founder''s committed monthly funding from his ledger word since 17 Nov 2026 (no longer frozen).', 'it_engineer'),
  ('compliance_sources', true, 'legal', 'The UAE compliance sources fetched monthly; fn_compliance_sources_record and the CEO''s compliance-change decision update them since 17 Nov 2026 (no longer frozen).', 'it_engineer')
on conflict (table_name) do update set exported = excluded.exported, category = excluded.category,
  reason = excluded.reason, added_by = excluded.added_by;

select case
  when (select count(*) from public.table_export_registry where table_name in ('gl_settings', 'compliance_sources') and exported) = 2
  then 'PROBE OK'
  else 'PROBE FAILED: gl_settings and compliance_sources are not both exported'
end as verdict;
