# Arabic lines awaiting the owner's review, 3 December 2026

**Status, 3 December 2026:** the lead session reports that the owner read these 14 lines and answered "arabic fine" (ledger #141). That is a relayed report, not something this branch could check. The two lists have **not** been re-recorded: the `--write` step is blocked for agents and is run by a person, with the commands at the end of this file. No Arabic text in `src/` changed between a323295 (the commit the owner's answer refers to) and the head of this branch.

Branch `claude/all-pages-paper`. The two lists that record "a person has read this Arabic" (`scripts/checks/arabic_reviewed_strings.json` and `scripts/checks/nothing_a_supplier_reads_can_be_arabic.gated.json`) are back to their state on `claude/home-redesign`. No agent and no session has recorded anything in them. Because of that, two checks are red on this branch, **awaiting the owner's Arabic review**:

- `every_arabic_message_is_written_not_translated.test.mjs`, test "every customer- or supplier-facing Arabic line has been reviewed": 14 lines below.
- `nothing_a_supplier_reads_can_be_arabic.test.mjs`, test for `RfqParts.tsx`: lines 153 and 166 below (the same two lines).

Wording was changed on purpose in three rows (1, 11 and 14), and one glyph was removed in row 7. Every other line is flagged because the markup around identical Arabic changed (a colour token instead of a hard-coded colour, a removed emoji, a class); the Arabic text on those lines is the same as on `claude/home-redesign`. The English renderings are mine; the owner reads the Arabic.

Why the markup could not be moved off these lines: in every case the class or colour sits on the same line as the text, so changing it changes the line. Once the owner says yes, the lists are re-recorded with `node scripts/checks/every_arabic_message_is_written_not_translated.test.mjs --write` and the gated check's own `--write`.

| # | File:line | Arabic as it ships | English rendering | What changed versus `claude/home-redesign` |
|---|---|---|---|---|
| 1 | `src/app/[locale]/brand/page.tsx:39` (public `/ar/brand`) | `هوية QuotesDone` (the cover label); the same line also holds `كل عرض يصل مختومًا. ولا يُفتح إلا العرض الذي تختاره.` / `بيانات نموذجية` / `الأرقام في هذه الصفحة بيانات نموذجية لنظام التصميم، وليست قياسات.` | "QuotesDone identity" (cover label); "Every quote arrives sealed. Only the one you choose is ever opened."; "Sample data"; "Figures on this page are sample data for the design system, not measurements." | **Wording changed**, cover label only. Before: `نظام الهوية · الاتجاه أ` ("Identity system · Direction A"). Changed because "Direction A" is an internal label that visitors should not see. The three other strings are unchanged. |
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
