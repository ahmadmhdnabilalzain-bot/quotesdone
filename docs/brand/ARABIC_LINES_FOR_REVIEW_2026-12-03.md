# Arabic lines awaiting the owner's review, 3 December 2026

**Status, 3 December 2026:** the owner read the wording changes among these 14 lines in chat with the lead session and answered "arabic fine" (ledger #141). The lead session then recorded the two lists with the commands at the end of this file; both Arabic checks pass (174 tests, 0 fail). No Arabic text in `src/` changed between a323295 and the recording.

Branch `claude/all-pages-paper`. The two lists that record "a person has read this Arabic" (`scripts/checks/arabic_reviewed_strings.json` and `scripts/checks/nothing_a_supplier_reads_can_be_arabic.gated.json`) are back to their state on `claude/home-redesign`. No agent and no session has recorded anything in them. Because of that, two checks are red on this branch, **awaiting the owner's Arabic review**:

- `every_arabic_message_is_written_not_translated.test.mjs`, test "every customer- or supplier-facing Arabic line has been reviewed": 14 lines below.
- `nothing_a_supplier_reads_can_be_arabic.test.mjs`, test for `RfqParts.tsx`: lines 153 and 166 below (the same two lines).

Wording was changed on purpose in three rows (1, 11 and 14), and one glyph was removed in row 7. Every other line is flagged because the markup around identical Arabic changed (a colour token instead of a hard-coded colour, a removed emoji, a class); the Arabic text on those lines is the same as on `claude/home-redesign`. The English renderings are mine; the owner reads the Arabic.

Why the markup could not be moved off these lines: in every case the class or colour sits on the same line as the text, so changing it changes the line. Once the owner says yes, the lists are re-recorded with `node scripts/checks/every_arabic_message_is_written_not_translated.test.mjs --write` and the gated check's own `--write`.

| # | File:line | Arabic as it ships | English rendering | What changed versus `claude/home-redesign` |
|---|---|---|---|---|
| 1 | `src/app/[locale]/brand/page.tsx:20` (public `/ar/brand`; the line was 39 before the page was rewritten in round 4) | `هوية QuotesDone` (the cover label); the same line also holds `كل عرض يصل مختومًا. ولا يُفتح إلا العرض الذي تختاره.` / `بيانات نموذجية` / `الأرقام في هذه الصفحة بيانات نموذجية لنظام التصميم، وليست قياسات.` | "QuotesDone identity" (cover label); "Every quote arrives sealed. Only the one you choose is ever opened."; "Sample data"; "Figures on this page are sample data for the design system, not measurements." | **Wording changed**, cover label only. Before: `نظام الهوية · الاتجاه أ` ("Identity system · Direction A"). Changed because "Direction A" is an internal label that visitors should not see. The three other strings are unchanged. |
| 2 | `src/components/ContactInner.tsx:48` | `جارٍ الإرسال…` | "Sending…" | Markup only: the status colour is the token `var(--muted)` instead of the hard-coded `var(--mut,#9DB2B2)`. |
| 3 | `src/components/ContactInner.tsx:68` | `تعذّر الإرسال. يُرجى مراسلتنا على info@quotesdone.com.` | "Could not send. Please email info@quotesdone.com." | Markup only: the error colour is the token `hsl(var(--danger-fg))` instead of `#ff9a9a`. |
| 4 | `src/components/ContactInner.tsx:69` | `تعذّر الإرسال. يُرجى مراسلتنا على info@quotesdone.com.` | "Could not send. Please email info@quotesdone.com." | Markup only: same colour token. |
| 5 | `src/components/me/Clarifications.tsx:85` | label word `المورّد` (inside `cl_you_asked`) | "the supplier" | Markup only: the label is now plain `text-[12.5px] font-semibold text-foreground` instead of a mono uppercase caps label. |
| 6 | `src/components/me/Clarifications.tsx:95` | label word `المورّد` (inside `cl_asked`) | "the supplier" | Markup only: same. |
| 7 | `src/components/me/portalText.ts:128` | `تحقّق من جوالك` / `تحقّق من بريدك` / `تم التحقق` / `أرسل الرمز برسالة نصية` / `تحقّق` | "Verify your mobile" / "Verify your e-mail" / "Verified" / "Send the code by text message" / "Verify" | **One character removed**: `verified` was `✓ تم التحقق` ("✓ Verified"), now `تم التحقق` (the check-mark glyph is gone with the other decorations). The other four strings are unchanged. |
| 8 | `src/components/me/requests/DetailFacts.tsx:29` | `المخطط الذي رفعته` | "The drawing you uploaded" | Markup only: the 📐 emoji before the text is removed. |
| 9 | `src/components/me/requests/InquiryCard.tsx:31` | `مشروع متعدد التخصصات` / `طلبان منفصلان` / `طلبات منفصلة` / `طلبًا منفصلًا` / `إلى موردين متخصصين` | "Multi-trade project" / "two separate requests" / "separate requests" / "separate requests" (the count-agreement form) / "to specialist suppliers" | Markup only: colour tokens and border strength on the combined-project card (`primary` becomes `foreground` / `secondary`). |
| 10 | `src/components/me/requests/QuoteDocs.tsx:23` | `عرض السعر` | "Quotation" | Markup only: the 📄 emoji before the text is removed; the button gets a minimum height and an underline on hover. |
| 11 | `src/components/portal/supplier/core/copy.ts:93` (supplier-facing, gated) | `مطلوب` / `اختياري` / `يُرجى إدخال رقم جوال إماراتي: عشرة أرقام تبدأ بـ 05، أو ‎+971 ثم تسعة أرقام تبدأ بـ 5.` / `استخدام رقم آخر` | "Required" / "Optional" / "Please enter a UAE mobile number: ten digits starting with 05, or +971 followed by nine digits starting with 5." / "Use a different number" | **Wording changed**, `mobile_format` only. Before: `يُرجى إدخال رقم جوال إماراتي، مثل 050 123 4567 أو ‎+971 50 123 4567.` ("… such as 050 123 4567 or +971 50 123 4567."). Changed so the hint states the format in words and prints no example phone number. |
| 12 | `src/components/portal/supplier/RfqParts.tsx:153` (supplier-facing, gated) | `أُزيلت بيانات العميل والمشروع من المخطط. تنتهي صلاحية الرابط بعد ساعة — أعيدوا فتح التبويب لتحديثه.` | "Client and project details were removed from this drawing. The link expires after an hour — reopen the tab to refresh it." | Markup only: `text-white/60` became `text-muted-foreground`. |
| 13 | `src/components/portal/supplier/RfqParts.tsx:166` (supplier-facing, gated) | `منخفضة` | "low" | Markup only: the badge classes moved from white tints to `bg-secondary/70` and `border-border`. |
| 14 | `src/components/portal/whatsappChoiceText.ts:114` (supplier-facing) | `مع رمز الدولة` | "Include the country code" | **Wording changed**: this is the `other_ph` placeholder. Before it was the sample number `+971 50 123 4567`; the number is gone and the placeholder is words. |

Rows 11, 12, 13 and 14 sit in the supplier portal, which is English-only by founder ruling 1008; the gated check keeps these Arabic strings behind their gates and rows 12 and 13 are the two lines the gated check flags.

## To record the owner's yes

Run these two from the repository root (they write the lists, so the diff of the two JSON files is the evidence):

```
node scripts/checks/every_arabic_message_is_written_not_translated.test.mjs --write
node scripts/checks/nothing_a_supplier_reads_can_be_arabic.test.mjs --write
```

Then check that the diff of `scripts/checks/arabic_reviewed_strings.json` adds exactly the 14 lines above and that `nothing_a_supplier_reads_can_be_arabic.gated.json` changes only for `RfqParts.tsx` lines 153 and 166.

---

# Round 3: lines for the independent Arabic review (arranged by the lead)

The 14 lines above were reviewed and recorded by the lead on the owner's relayed answer. The third review round changed more code around Arabic, with the wording below. These lines are **not** in the two lists; `every_arabic_message_is_written_not_translated.test.mjs` flags exactly the nine lines in the table until a reviewer has read them. The owner does not review Arabic. Nobody on this branch records them: after the independent review, the two `--write` commands at the end of this file record them.

| # | File:line | Arabic as it ships | English rendering | What changed versus the version before this round |
|---|---|---|---|---|
| 15 | `src/app/[locale]/supplier/page.tsx:34` | `أبوظبي` / `دبي` / `الشارقة` / `عجمان` / `أم القيوين` / `رأس الخيمة` / `الفجيرة` | Abu Dhabi / Dubai / Sharjah / Ajman / Umm Al Quwain / Ras Al Khaimah / Fujairah | **New visible list** of the seven emirates under the Coverage map (the map's own labels are tiny and hidden from screen readers). The same names already ship on the map in `src/components/visual/posters.tsx`. |
| 16 | `src/components/me/requests/Comparison.tsx:204` | `التقرير بالعربية (PDF)` | "Report in Arabic (PDF)" | Markup only: the button is now an outlined 44 px button. Text unchanged. |
| 17 | `src/components/me/requests/QuoteDocs.tsx:27` | `عرض السعر (PDF)` | "Quotation (PDF)" | Markup only: one underlined 44 px link style for all PDF actions. |
| 18 | `src/components/me/requests/QuoteDocs.tsx:28` | `النسخة العربية` | "Arabic version" | Markup only: same. |
| 19 | `src/components/me/requests/QuoteDocs.tsx:47` | `الفاتورة بالعربية` | "Invoice in Arabic" | Markup only: same. |
| 20 | `src/components/me/requests/QuoteDocs.tsx:48` | `الإيصال بالعربية` | "Receipt in Arabic" | Markup only: same. |
| 21 | `src/components/visual/AnonymityDiagram.tsx:13` | `العميل` / `QuotesDone` / `المورّد` / `الهوية مخفية` / `الاسم · الرخصة · التواصل` / `يُرسل الطلب وتبقى هويتك مخفية` / `تعود العروض وتبقى هوية المورّدين مخفية` / `تكشف عرضًا واحدًا مقابل 3%، فيتعرّف الطرفان أحدهما على الآخر` | Customer / QuotesDone / Supplier / identity hidden / name · licence · contact / "Brief goes out, you stay anonymous" / "Quotes come back, suppliers stay anonymous" / "You reveal one, for 3%, and both sides get to know each other" | **Moved, not changed**: the diagram moved from `AnonymityFlow.tsx` into a shared `AnonymityDiagram.tsx` so its still frame shows before the scene loads. Every string is byte for byte what it was. |
| 22 | `src/components/visual/AnonymityDiagram.tsx:14` | `مخطط: يمرّ طلب العميل عبر QuotesDone إلى عدة مورّدين دون هوية العميل، وتعود العروض عبر QuotesDone دون هوية المورّدين. ولا يتعرّف العميل والمورّد أحدهما على الآخر إلا بعد دفع رسوم الكشف البالغة 3% لعرض واحد.` | "Diagram: the customer's brief passes through QuotesDone to several suppliers without the customer's identity. Quotes return through QuotesDone without the suppliers' identities. The customer and that supplier get to know each other only after the customer pays the 3% reveal fee for one quote. (Sentence break after "suppliers' identities" is a full stop in the shipped Arabic.)" | **Moved, not changed**: the text alternative of the diagram, same move. |
| 23 | `src/components/visual/AnonymityDiagram.tsx:92` | `الكشف · 3%` | "Reveal · 3%" | **Moved, not changed**: the label on the diagram's reveal arrow, same move. |

Wording changes **versus `main`** that this table must list (they were made earlier in the stack, in commit `af4919b` of PR #2099 "ink and paper", so they do not show in a diff against `claude/home-redesign`; the check does not flag them because they are in `marketing.json` html, not in a scanned source line):

| # | Where | Arabic as it ships | English rendering | Before (on `main`) |
|---|---|---|---|---|
| 24 | `src/content/marketing.json`, About, Arabic: the closing call to action | `أرسل رسالة` | "Send a message" | `✉ راسلنا عبر البريد الإلكتروني` ("✉ Write to us by e-mail"). The envelope glyph and the e-mail wording are gone with the other decorations. **Reviewer note:** `أرسل` is a masculine imperative; a verbal noun would be `إرسال رسالة`. |
| 25 | `src/content/marketing.json`, Contact, Arabic: the lead sentence | `لديك أسئلة حول نشر طلب، الانضمام كمورّد، أو أي شيء آخر؟ أرسل رسالة وسنرد عبر البريد الإلكتروني.` | "Have questions about posting a request, joining as a supplier, or anything else? Send a message and we will reply by e-mail." | The same sentence ended `… وسنرد عبر البريد الإلكتروني، أو تواصل معنا مباشرة.` ("… reply by e-mail, or contact us directly."), and a separate line `تواصل معنا مباشرة` ("Contact us directly") sat below it. Both are removed: the page no longer offers a direct e-mail or telephone line (owner's rule: contact happens through the form). |

Also changed in this round, **not flagged** by the check but part of the Arabic a reader can meet:

- `src/content/marketing.json` (About, Arabic): the tag `تأشيرة ذهبية للإمارات` ("UAE Golden Visa") on the founder card is **removed** (owner's ruling via the lead; removal only). The six emoji in "The advantages" list became inline icons; no wording changed.
- `src/components/home/ProductShowcase.tsx`: sealed offers 2 and 3 now carry an accessible name (not visible text), joined from two existing keys: `المورّد · مختوم عند الوصول` ("Supplier · Sealed on arrival").
- Four Arabic strings were **removed** from supplier-facing code, because the supplier portal is English only (founder ruling 1008): `اسم العميل` ("Customer name"), `هوية العميل محجوبة` ("customer identity withheld"), `— لا تُكشف الهوية إلا إذا اختاركم` ("— identity shared only if they choose you") and the `sealPlaceholder` `اسم العميل`.
- `src/components/portal/intelligence/SpendingIntelligence.tsx`: one Arabic line (`gap_total`, the total printed a second time under the quote-spread chart) was **removed** with the duplicated caption.

Seen on `main` and left alone, for the reviewer's information: the buttons "Request again" (`اطلب مرة أخرى`) and the drop-zone `أرفق` are masculine imperatives in `portalText.ts`; the server-written alert prints the raw category code and the English emirate (`supabase/functions/customer_portal/index.ts:82-86`); chart captions join with English commas (`SpendingIntelligence.tsx`).

---

# Round 4: additions for the independent Arabic review

Same rules as round 3: nothing here is recorded in the two lists; the owner does not review Arabic.

**About page, founder paragraph (owner's decision of 3 December, ledger #176: the two unevidenced figures go, the sentences stay).** `src/content/marketing.json`, About, Arabic. Both lines are inside one `html` string, so the check does not flag them:

| # | Arabic as it ships | English rendering | Before |
|---|---|---|---|
| 26 | `مرارًا وتكرارًا، خفض تكاليف المشاريع باستخدام رافعة واحدة: المنافسة الحقيقية.` | "Time and again, he cut project costs with one lever: real competition." | `… خفض تكاليف المشاريع بنسبة 12-20% باستخدام رافعة واحدة — المنافسة الحقيقية.` ("… by 12-20% with one lever — real competition."). The figure is removed and the dash becomes a colon, as in the English. |
| 27 | `… موجهًا فرقًا كبيرة وميزانيات متعددة الأطراف.` | "… directing large teams and multi-stakeholder budgets." | `… موجهًا فرقًا من أكثر من 100 شخص وميزانيات متعددة الأطراف.` ("… directing teams of more than 100 people and …"). **Reviewer note:** the wording is the lead's exact text; `فرقًا كبيرة` pairs a tanwin noun with a feminine plural adjective, which a reviewer may want to write as `فرقًا كبيرةً`. |

The English changes are in the same strings: "…he cut project costs with one lever: real competition." and "…directing large teams and multi-stakeholder budgets". A search of `src` and `messages` found no other place that repeats "12–20%" or "100+" about the founder.

**`/brand` and `/ar/brand`: Arabic strings removed** with the design-system blocks (`src/app/[locale]/brand/page.tsx`, line numbers are those before the rewrite). Removal only; no new Arabic was written. `/ar/brand` now shows the plain English usage rules inside `lang="en" dir="ltr"`, which a reviewer may want to replace with Arabic.

| Arabic removed | English meaning |
|---|---|
| `كل عرض يصل مختومًا. ولا يُفتح إلا العرض الذي تختاره.` | "Every quote arrives sealed. Only the one you choose is ever opened." |
| `بيانات نموذجية` | "Sample data" |
| `الأرقام في هذه الصفحة بيانات نموذجية لنظام التصميم، وليست قياسات.` | "Figures on this page are sample data for the design system, not measurements." |
| `عرض كبير` / `عرض` / `عنوان 2` / `عنوان 3` / `مقدمة` / `نص` | type-scale specimen names: "Display" / "Offer" / "Heading 2" / "Heading 3" / "Intro" / "Text" |
| `العربية · Readex Pro` | "Arabic · Readex Pro" |
| `كل عرض مختوم.` | "Every quote is sealed." |
| `صِف عملك مرة واحدة، ويقدّم الموردون المرخّصون عروضهم دون أن يعرفوا هويتك.` | "Describe your job once, and licensed suppliers quote without knowing who you are." |

The one Arabic string the page keeps is the cover label `هوية QuotesDone` ("QuotesDone identity"), row 1 above.

**Customer portal charts (round 4, `src/components/portal/intelligence/SpendingIntelligence.tsx`).** No new sentence; the shipped text of four captions changes through punctuation and isolation. These lines are flagged or will be flagged by the check:

| # | Where | Arabic as it ships now | English rendering | What changed |
|---|---|---|---|---|
| 28 | new copy entry `list_sep`, line 132 | `، ` | the separator between list items | **New entry.** The three chart captions joined their lists with a Latin `", "`; they now use the Arabic comma. |
| 29 | `trend_alt`, line 107 | `… التوزيع الشهري: يناير 26: 0، فبراير 26: 1، …` | "Month by month: Jan 26: 0, Feb 26: 1, …" | Separator `،` instead of `,`, and a colon between the month and its count (it read as one number: `يناير 26 0`). |
| 30 | `cat_alt`, line 117 | `الطلبات حسب الفئة: التكييف والتهوية 2، النجارة وأعمال الخشب 1، …` | "Requests by category: HVAC 2, Joinery 1, …" | Arabic comma instead of `, `. |
| 31 | `gap_alt`, line 125 | the same sentence with `،` between items, each `AED …` amount wrapped in left-to-right isolation marks | "Gap between the highest and lowest offer by category: HVAC AED 8,300, …" | Arabic comma, and the amounts are isolated so the figure keeps its order. Wording unchanged. |

The chart tooltip now prints the Arabic month label (`مايو 26`) where it printed the English `May 26`; that is the existing label function, not new wording. The lead's report that the chart axes showed English months does not reproduce: the axes already read `يناير 26 … ديسمبر 26` in the production capture (`docs/brand/review/2026-12-03/me/dashboard-ar-1440-full.png`).

**Supplier portal (round 4).** One Arabic string removed because the supplier portal is English only (ruling 1008): `SupplierEntryHero.tsx` `sealNote`, `يصلكم كل طلب محجوب الهوية، ولا يُكشف اسم العميل إلا إذا اختار عرض سعركم.` ("Every request reaches you with identity hidden; the customer's name is revealed only if they choose your quote."). The English sentence it translated stays.

**Tracker (round 4).** `src/components/me/requestTracker.ts`: an expired request now shows the existing closed message `هذا الطلب مغلق.` ("This request is closed.") instead of the "next: suppliers send their quotes" line. The Arabic string already existed; only the condition changed.

**Flagged only because the code around identical Arabic moved (round 4), for completeness:**

| # | File:line | Arabic as it ships | English rendering | What changed |
|---|---|---|---|---|
| 32 | `src/components/visual/posters.tsx:72` to `:78` (the coverage map on `/supplier`) | `أبوظبي` / `دبي` / `الشارقة` / `عجمان` / `أم القيوين` / `رأس الخيمة` / `الفجيرة` | Abu Dhabi / Dubai / Sharjah / Ajman / Umm Al Quwain / Ras Al Khaimah / Fujairah | **Wording unchanged.** Each emirate entry gained its own label offset and anchor so no label overlaps another or a marker; the Arabic names are the same strings as before. |
| 33 | `src/app/[locale]/brand/page.tsx:20` | `هوية QuotesDone` | "QuotesDone identity" | **Wording unchanged since round 3** (row 1). The line moved when the page was rewritten to its logo, colour, typeface and usage sections. |

With these, the review check flags 18 lines in total: rows 15 to 23, 28 and 32 to 33 above, plus the lines it flagged before in `QuoteDocs.tsx` and `Comparison.tsx` (rows 16 to 20). The other rows in this file (24 to 27, 29 to 31) are changes the check cannot see because they sit inside a larger string.

---

**Independent Arabic review of the 18 flagged lines (reported by the lead, 3 December 2026):** 17 fine, no fixes requested. One optional consistency note (use `مخفية` consistently in `AnonymityDiagram.tsx`) was declined by the lead: the shipped wording stays. `أرسل رسالة` stays (it matches the repository's other buttons). The flagged lines are still not recorded in the two lists; recording them is the lead's step.
