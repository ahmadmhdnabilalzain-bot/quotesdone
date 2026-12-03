-- THE REGISTRY CONTACT LEAVES EVERY ROUTINE THAT WRITES COMPANY KNOWLEDGE (3 Dec 2026, owner's decision).
--
-- SEAT: ceo. The routines below print the registry e-mail and mobile into the company knowledge that AI seats read
-- (customer_support answers customers and suppliers). The lead session's audit: treat every such routine as
-- customer-reachable. The registry row (company_registration) stays as it is; only the text the routines write changes.
--
-- HOW: every public routine whose live definition holds the exact old fragment is rewritten (pg_get_functiondef,
-- exact replace, CREATE OR REPLACE keeps the ACL). The file then asserts that no public routine still holds the
-- fragment. Nothing is copied from production. Routines that do not hold the fragment are untouched.
-- STORED ROWS are NOT changed here: rows already written with the old line stay until the next sync. Their list is
-- the SELECTs in docs/brand/CONTACT_DETAILS_AUDIT_2026-12-03.md (section 10), to be run and answered before any row
-- is replaced by a separate script.

do $qd$
declare
  r record;
  v_old text := $o$'REGISTERED CONTACT: ' || reg.registered_email || ', ' || reg.registered_mobile || '; e-stores on the licence: '$o$;
  v_new text := $n$'Contact for customers, suppliers and the public: info@quotesdone.com, or the contact form on the website. The company publishes no phone number and no other e-mail address. E-stores on the licence: '$n$;
  v_def text;
  n int := 0;
begin
  for r in
    select p.oid from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
     where ns.nspname = 'public' and position(v_old in pg_get_functiondef(p.oid)) > 0
  loop
    v_def := pg_get_functiondef(r.oid);
    execute replace(v_def, v_old, v_new);
    n := n + 1;
  end loop;
  raise notice 'routines rewritten: %', n;
end
$qd$;

do $qd$
declare
  left_over int;
begin
  select count(*) into left_over from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and position('registered_email' in pg_get_functiondef(p.oid)) > 0
     and position('REGISTERED CONTACT' in pg_get_functiondef(p.oid)) > 0;
  if left_over <> 0 then raise exception 'PROBE FAILED: % public routine(s) still print the registry contact', left_over; end if;
end
$qd$;

select 'PROBE OK' as verdict;
