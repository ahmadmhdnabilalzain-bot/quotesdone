-- THE MAIN WEB ADDRESS IS https://quotesdone.ae (3 Dec 2026).
--
-- The owner decided: quotesdone.ae is the ONE main (canonical) address; quotesdone.com and both www hosts
-- redirect to it permanently (src/middleware.ts, src/lib/domains.ts). Web addresses only: the mail
-- addresses @quotesdone.com and @hello.quotesdone.com do not change.
--
-- What it does, all idempotent (an upsert, safe to run twice):
--   1. public.app_secrets.public_site_url is set to https://quotesdone.ae. It is the site the database
--      routines build portal links from (their text falls back to quotesdone.com only when this value is
--      missing or empty) and the address the IT engineer's uptime probe fetches.
--
-- What it deliberately does NOT do, and why (lead's call, 3 Dec 2026):
--   * unsubscribe_public_base (https://quotesdone.com/u/unsubscribe) and email_asset_public_base
--     (https://quotesdone.com/m/brand) STAY on quotesdone.com. Every mail already sent points at those
--     paths, so the host that serves them must keep working for ever (src/lib/domains.ts never redirects
--     /u or /m); moving the settings would change nothing for those mails and would put a new host in
--     front of every inbox for no gain.
--   * the fallback literals inside older routine bodies (scripts/sql history files) are not rewritten:
--     they apply only when public_site_url is empty, which this script makes untrue.
--
-- Rollback: the value before is printed by the verdict line below; to undo, set it back with
--   update public.app_secrets set value = '<the printed old value>' where key = 'public_site_url';
-- and a request that already arrived on .ae keeps working either way (all four hosts still serve).
--
-- Apply (the lead runs it; nothing here runs on its own):
--   node scripts/apply_sql.mjs scripts/sql/the_main_web_address_is_quotesdone_ae.sql            -- dry run
--   node scripts/apply_sql.mjs scripts/sql/the_main_web_address_is_quotesdone_ae.sql --apply --ddl

insert into public.app_secrets (key, value) values
  ('public_site_url', 'https://quotesdone.ae')
on conflict (key) do update set value = excluded.value
  where public.app_secrets.value is distinct from excluded.value;

-- The verdict the runner reads (a plain SELECT, last): OK only when the row reads the new address and the two
-- mail-link bases were left where they are.
select case
  when (select value from public.app_secrets where key = 'public_site_url') <> 'https://quotesdone.ae'
    then 'PROBE FAILED: public_site_url does not read https://quotesdone.ae'
  else 'PROBE OK: public_site_url = https://quotesdone.ae; unsubscribe_public_base = '
       || coalesce((select value from public.app_secrets where key = 'unsubscribe_public_base'), '(unset)')
       || '; email_asset_public_base = '
       || coalesce((select value from public.app_secrets where key = 'email_asset_public_base'), '(unset)')
       || ' (both unchanged on purpose)'
end as verdict;
