-- THE COMPANY KNOWS ITS OWN BRAND, IN INK AND PAPER (3 Dec 2026).
--
-- The owner decided the brand, and it is final: two colours, ink #10151C (the dark ground and the text) and
-- paper #F4F6F8 (the light ground, and the text on ink). No teal, no gold, no navy. The typeface is Montserrat
-- (the display face was Poppins). The logo is the word "QuotesDone" only: "Quotes" bold, "Done" light. No
-- symbol, no ring, no check mark, no Q monogram.
--
-- The website moved first, on claude/brand-ink-paper (src/app/globals.css). This file uses the same mapping so
-- the mail, the PDFs and the site agree: old navy -> ink, old teal -> paper (the one accent on ink; a primary
-- button is paper with ink text), old gold -> #DFE4EA (reveal and done states only), old greys -> #AAB2BC and
-- #8791A0 (text on ink only).
--
-- This file restates the company_brand rows and does not edit the old seed (scripts/sql/the_company_knows_its_own_brand.sql,
-- which stays as history). scripts/checks/every_pdf_we_issue_is_on_our_template.mjs reads BOTH files, the newest
-- value of each colour row wins, and fails when _shared/brand.ts disagrees with it.
--
-- What it does, all idempotent (an upsert and plain updates, safe to run twice):
--   1. colour.* rows to the new palette (same keys, same sort order as the old seed);
--   2. gradient.* rows retired: the brand is flat, no gradient;
--   3. type.display, type.caps and type.ui to Montserrat; type.email (Arial), type.arabic (Tajawal) and type.pdf
--      (Sora, still embedded by pdf_native) are unchanged on purpose;
--   4. logo.* description rows describe the word-only logo; their path rows (the note column) are not touched;
--   5. contrast.* and imagery.* rows state the pairs and the rules of the new palette;
--   5b. public.templates, email_customer and email_supplier: the retired hexes the live rows carry are replaced
--      case-insensitively, only where one is still present, and updated_by is 'ceo'. The repo holds no seed for these
--      two rows (only older scripts that edited them in place), so this script is their source from here;
--   6. assertions that the navy, teal and gold rows read the new values and that no wrapper carries a retired hex.
--
-- Not in this file, on purpose:
--   * public.agent_knowledge rows 10445 and 844: their text lists the retired hexes in running prose (a colour list,
--     a document-branding sentence). A hex swap would leave prose that reads wrong, so they need a rewrite. See the PR.
--   * public.app_secrets.email_logo_url: send_outbox only tests it for truthiness; the mail image is lockupImg().
--
-- Apply (the lead runs it; nothing here runs on its own):
--   node scripts/apply_sql.mjs scripts/sql/the_company_knows_its_own_brand_in_ink_and_paper.sql            -- dry run
--   node scripts/apply_sql.mjs scripts/sql/the_company_knows_its_own_brand_in_ink_and_paper.sql --apply --ddl
begin;

-- 1. the colours ----------------------------------------------------------------------------------------
insert into public.company_brand (key, "group", value, note, sort) values
  ('colour.teal', 'colour', '#F4F6F8', 'Paper, the one accent on ink (formerly teal #14B8A6). The primary button is paper with ink text (16.9:1). Active states and marks on ink. Never text on white (paper on white 1.1:1).', 10),
  ('colour.teal_light', 'colour', '#FFFFFF', 'White (formerly teal-light #6EE7D4). Links on ink: 18.3:1 AAA.', 11),
  ('colour.teal_deep', 'colour', '#C5CCD4', 'Grey hairline (formerly teal-deep #0B8276). Not text on white (1.6:1): on white, text is ink.', 12),
  ('colour.gold', 'colour', '#DFE4EA', 'Light grey, reserved for reveal and done states (formerly gold #E3C065). Never text on white (1.3:1). Ink on it is 14.3:1.', 13),
  ('colour.gold_light', 'colour', '#F4F6F8', 'Paper (formerly gold-light #F6DD8C).', 14),
  ('colour.gold_deep', 'colour', '#AAB2BC', 'Muted grey (formerly gold-deep #BD8E36). Text on ink only (8.6:1). Never on paper or white (2.1:1 on white).', 15),
  ('colour.gold_hairline', 'colour', 'retired', 'The gold hairline frame on the brand square is retired with the old mark (3 Dec 2026).', 16),
  ('colour.navy', 'colour', '#10151C', 'Ink, the dark ground of every screen, mail and PDF band (formerly navy #0C2330). Text on paper: 16.9:1 AAA. Paper on ink: 16.9:1 AAA.', 17),
  ('colour.navy_hi', 'colour', '#1C232D', 'Ink high: raised rules and hairlines on ink. Not a text colour.', 18),
  ('colour.navy_deep', 'colour', '#0A0E13', 'Ink deep: the deepest shade of the ink ground, used by the website gradient only.', 19),
  ('colour.ink', 'colour', '#10151C', 'Ink: the text colour on paper and white, and the one-colour logo (ink on light, paper on dark). Formerly #0A0A0A.', 20),
  ('colour.paper', 'colour', '#F4F6F8', 'Paper: the light ground, and the text on ink (16.9:1 AAA).', 21),
  ('colour.muted', 'colour', '#AAB2BC', 'Muted: secondary text on ink (8.6:1 AAA) and on surface (7.9:1). Never on paper or white.', 22),
  ('colour.surface', 'colour', '#171D26', 'Surface: raised cards on ink (formerly #123041). Paper on surface 15.6:1.', 24),
  ('colour.faint', 'colour', '#8791A0', 'Faint: tertiary text on ink only (5.7:1 AA). Never on paper or white (3.2:1 on white).', 26)
on conflict (key) do update set "group" = excluded."group", value = excluded.value, note = excluded.note, sort = excluded.sort, updated_at = now();

-- 2. the gradients are retired: flat ink and paper ------------------------------------------------------
update public.company_brand
   set value = 'retired 3 Dec 2026: flat ink and paper, no gradient', updated_at = now()
 where key in ('gradient.teal', 'gradient.gold', 'gradient.navy');

-- 3. the typefaces --------------------------------------------------------------------------------------
update public.company_brand
   set value = 'Montserrat Bold (700)', updated_at = now(),
       note = 'The wordmark and every headline in brand artwork and social images. "QuotesDone" is one word, camel-cased, never spaced or hyphenated in running text. Replaces Poppins (3 Dec 2026).'
 where key = 'type.display';
update public.company_brand
   set value = 'Montserrat SemiBold (600), UPPERCASE, +0.30 em tracking', updated_at = now(),
       note = 'Tagline and eyebrow caps. Replaces Poppins Medium caps (3 Dec 2026).'
 where key = 'type.caps';
update public.company_brand
   set value = 'Montserrat 400-800 (body and headings), on the website and in the OS (3 Dec 2026). Arabic: Tajawal, as below.', updated_at = now(),
       note = 'Replaces Plus Jakarta Sans and Space Grotesk. The site was checked against this in claude/brand-ink-paper (globals.css --font-body and --font-head). The figures face is not restated here.'
 where key = 'type.ui';

-- 4. the logo: the word only. The path rows (note) are not touched. ---------------------------------
update public.company_brand set value = 'Retired 3 Dec 2026. No symbol, ring, check mark or Q monogram is part of any QuotesDone artwork.', updated_at = now() where key = 'logo.mark';
update public.company_brand set value = 'The word "QuotesDone" only, set in Montserrat: "Quotes" bold, "Done" light. On a light ground the word is ink; on a dark ground it is paper. Replaces the mark-and-wordmark lockup (3 Dec 2026).', updated_at = now() where key = 'logo.lockup';
update public.company_brand set value = 'Retired 3 Dec 2026. The brand square carried the old mark and is no longer used for any new artwork.', updated_at = now() where key = 'logo.square';
update public.company_brand set value = 'Superseded 3 Dec 2026 by the word-only logo (the owner''s decision). The old master is kept for the record only.', updated_at = now() where key = 'logo.master';
update public.company_brand set value = 'At least the height of the capital Q of the word, clear on every side.', updated_at = now() where key = 'logo.clear_space';
update public.company_brand set value = 'The word never below 120 px wide / 30 mm.', updated_at = now() where key = 'logo.min_size';
update public.company_brand set value = 'word only: ink on a light ground (default); paper on a dark ground; one colour only for print, in ink.', updated_at = now() where key = 'logo.variants';
update public.company_brand set value = 'Never recolour outside ink and paper, stretch, rotate, outline, add drop shadows or glows, place on busy photographs, or set the word in another face.', updated_at = now() where key = 'logo.dont';
update public.company_brand set value = 'Retired with the old lockup. The logo is the word QuotesDone only, so no tagline is part of it.', updated_at = now() where key = 'logo.tagline';

-- 5. the contrast pairs and the imagery rules -----------------------------------------------------------
update public.company_brand set value = 'ink #10151C 18.3:1 AAA on white · text on white is ink only · paper #F4F6F8 1.1:1 (never text on white) · muted #AAB2BC 2.1:1 and faint #8791A0 3.2:1 (never text on white) · gold #DFE4EA 1.3:1 (decorative only)', updated_at = now() where key = 'contrast.on_white';
update public.company_brand set value = 'paper #F4F6F8 16.9:1 AAA · white #FFFFFF 18.3:1 AAA · muted #AAB2BC 8.6:1 AAA · faint #8791A0 5.7:1 AA · gold #DFE4EA 14.3:1 AAA · on surface #171D26: paper 15.6:1, muted 7.9:1 (measured 3 Dec 2026)', updated_at = now() where key = 'contrast.on_navy';
update public.company_brand set value = 'Primary: paper #F4F6F8 fill with ink #10151C label (16.9:1); on a light ground, ink fill with paper label (16.9:1). Focus: 2 px white ring on ink. Disabled: 40% opacity. Secondary: transparent, 1 px paper hairline, paper label (16.9:1 on ink). Destructive buttons carry the red status colour with a white label; no brand colour is used for them (contrast not restated here).', updated_at = now() where key = 'contrast.buttons';
update public.company_brand set value = 'On white: ink #10151C, underline on hover. On ink: white #FFFFFF. Never paper, muted or faint as link text on white.', updated_at = now() where key = 'contrast.links';
update public.company_brand set value = 'Ink grounds, lit from the top-left; paper and white are the only accents; generous space around the wordmark. Real UAE trade contexts and product screens; no stock handshakes, no corporate blue clip art, no gradients.', updated_at = now() where key = 'imagery.style';
update public.company_brand set value = 'In-house cards from marketing_image: 1080x1080, ink ground, paper Montserrat Bold headline, the word QuotesDone and the quotesdone.com footer. No symbol.', updated_at = now() where key = 'imagery.social';
update public.company_brand set value = 'Every PDF is drawn by pdf_native with the doc_template.ts letterhead: an ink cover band or letterhead band with the on-dark wordmark sized by height, ink section markers and rules. Fonts: Sora and the brand Arabic faces, embedded and subset (the font files are unchanged on 3 Dec 2026).', updated_at = now() where key = 'imagery.documents';

-- 5b. the two mail wrappers (public.templates) -----------------------------------------------------------
-- The live rows carry these retired hexes (read 3 Dec 2026): #06121B #123041 #173A4B #6EE7D4 #9DB2B2 #EAF4F2 and no
-- others. Case-insensitive, and only the rows that still contain one, so a second run changes nothing. The dark
-- ground maps to the ink #10151C that the mail frame in send_outbox/render.ts draws on, not to the website's
-- navy-deep #0A0E13 (that is only the end of its gradient). The repo holds no seed for these two rows, only the
-- older scripts that edited them in place, so this is their only source of truth from here.
update public.templates
   set content = regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(content,
         '#06121B', '#10151C', 'gi'),
         '#123041', '#171D26', 'gi'),
         '#173A4B', '#1C232D', 'gi'),
         '#6EE7D4', '#FFFFFF', 'gi'),
         '#9DB2B2', '#AAB2BC', 'gi'),
         '#EAF4F2', '#F4F6F8', 'gi'),
       updated_at = now(),
       updated_by = 'ceo'
 where name in ('email_customer', 'email_supplier')
   and content ~* '#(06121B|123041|173A4B|6EE7D4|9DB2B2|EAF4F2)';

-- 6. the record must read the new palette, or the script did not run -----------------------------------
do $$
begin
  if (select value from public.company_brand where key = 'colour.navy') <> '#10151C'
     or (select value from public.company_brand where key = 'colour.teal') <> '#F4F6F8'
     or (select value from public.company_brand where key = 'colour.gold') <> '#DFE4EA' then
    raise exception 'company_brand does not read the ink and paper palette after this script';
  end if;
  if exists (select 1 from public.templates
              where name in ('email_customer', 'email_supplier')
                and content ~* '#(06121B|123041|173A4B|6EE7D4|9DB2B2|EAF4F2)') then
    raise exception 'a mail wrapper still carries a retired brand hex';
  end if;
end $$;

commit;
