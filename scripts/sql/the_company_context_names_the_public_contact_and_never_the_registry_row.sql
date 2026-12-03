-- THE COMPANY CONTEXT NAMES THE PUBLIC CONTACT, NEVER THE PRIVATE REGISTRY ROW (3 Dec 2026, owner's decision).
--
-- SEAT: ceo. Lead session's probe (read only, 3 Dec 2026): public.fn_company_context(integer, text) carries
--   'Registered contact: ' || registered_email || ' / ' || registered_mobile   in its shared core block, so EVERY
--   audience gets it, 'public' included. The site assistant and the WhatsApp model prompt hand the 'public' block to
--   strangers. The registry row (company_registration) stays as it is; only the text the routine prints changes.
--
-- HOW: the routine's live definition is read with pg_get_functiondef, the exact old lines are replaced by the new
-- lines, and the definition is executed again (CREATE OR REPLACE keeps the existing ACL). If the new lines are already
-- there, nothing is done. If neither is there, the file raises and rolls back. Ends with assertions on both audiences.
--
-- Values the lead must confirm against production before applying: none. The old lines are matched exactly; a
-- definition that differs raises and changes nothing.

do $qd$
declare
  v_def text;
  v_old text := $old$  || 'Registered contact: ' || coalesce(v_reg.registered_email, '-')
  || ' / ' || coalesce(v_reg.registered_mobile, '-') || '.' || E'\n'
$old$;
  v_new text := $new$  || 'Contact for customers, suppliers and the public: info@quotesdone.com, or the contact form on the website.'
  || ' The company publishes no phone number and no other e-mail address: never give one out.' || E'\n'
$new$;
begin
  v_def := pg_get_functiondef('public.fn_company_context(integer,text)'::regprocedure);
  if position(v_new in v_def) > 0 and position(v_old in v_def) = 0 then
    raise notice 'fn_company_context already names the public contact; nothing to do';
    return;
  end if;
  if position(v_old in v_def) = 0 then
    raise exception 'fn_company_context: neither the registry lines nor the public-contact lines are in the live definition; refusing to guess';
  end if;
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'fn_company_context: the registry lines occur more than once; refusing to guess';
  end if;
  execute replace(v_def, v_old, v_new);
end
$qd$;

-- ASSERTIONS: both audiences, and the result must name the public contact and no registry value.
do $qd$
declare
  t_pub text := public.fn_company_context(24000, 'public')::text;
  t_int text := public.fn_company_context(24000, 'internal')::text;
  t text;
begin
  foreach t in array array[t_pub, t_int] loop
    if position('Registered contact' in t) > 0 then raise exception 'PROBE FAILED: the registry contact is still printed'; end if;
    if t ~* 'management@' then raise exception 'PROBE FAILED: the management address is still printed'; end if;
    if t ~ '\+\d{3}-?\d{6,}' or t ~ '\+\d[\d ]{8,}' then raise exception 'PROBE FAILED: a phone-shaped string is printed'; end if;
    if position('info@quotesdone.com' in t) = 0 then raise exception 'PROBE FAILED: the public address is missing'; end if;
  end loop;
end
$qd$;

select 'PROBE OK' as verdict;
