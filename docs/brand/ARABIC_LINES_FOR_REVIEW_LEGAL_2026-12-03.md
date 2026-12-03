# Arabic wording to review: legal texts and supplier portal, 3 December 2026

For: the owner. Scope: Arabic whose wording changed against the last published version (commit b87d989). Arabic that was only moved, re-wrapped or copied into code without a wording change is listed separately at the end, and does not need reading.

How to read this: each pattern is one kind of change. Read the pattern once. The "places" line lists every document and line where the same change occurs. Phone numbers appear as [phone] and the old management address as [management e-mail]. The new address everywhere is info@quotesdone.com.

Two items are not final:
- **Spelling correction pending.** In the Terms v12 change note, one word is still written with the alif before the fathatan. The corrected spelling is shown below. The fix is waiting for owner approval and is not yet in the repository.
- **Two chat lines are already approved by the owner** (ledger #141). They are marked in pattern 14.

---

## Pattern 1: version and date line (7 places)

Each legal document has a line under its title with the version and the date it was last updated.

| Document | Before | After |
|---|---|---|
| Terms | الإصدار v11 · آخر تحديث 19 أكتوبر 2026 | الإصدار v12 · آخر تحديث 3 ديسمبر 2026 |
| Privacy | الإصدار 1.9 · آخر تحديث 3 نوفمبر 2026 | الإصدار 1.10 · آخر تحديث 3 ديسمبر 2026 |
| Cookie policy | الإصدار 1.5 · آخر تحديث 2 نوفمبر 2026 | الإصدار 1.6 · آخر تحديث 3 ديسمبر 2026 |
| Refund policy | الإصدار 1.9 · آخر تحديث 19 أكتوبر 2026 | الإصدار 1.10 · آخر تحديث 3 ديسمبر 2026 |
| Supplier agreement | الإصدار v18 · آخر تحديث 15 نوفمبر 2026 | الإصدار v19 · آخر تحديث 3 ديسمبر 2026 |
| Acceptable use | الإصدار 1.4 · آخر تحديث 23 سبتمبر 2026 | الإصدار 1.5 · آخر تحديث 3 ديسمبر 2026 |
| Complaints | الإصدار 1.4 · آخر تحديث 23 سبتمبر 2026 | الإصدار 1.5 · آخر تحديث 3 ديسمبر 2026 |

**Meaning:** "Version X · last updated [date]." Only the version and date change.

**Places (7):** each document's header line, in src/content/legal.json and in the copies in the SQL scripts.

---

## Pattern 2: the customer terms version sentence (1 place)

**Before:** تشكل هذه الأحكام جزءًا من شروط العميل (الإصدار 11، سارية من 19 أكتوبر 2026) ويتم قبولها عند التسجيل.

**After:** تشكل هذه الأحكام جزءًا من شروط العميل (الإصدار 12، سارية من 3 ديسمبر 2026) ويتم قبولها عند التسجيل.

**Meaning:** "These provisions form part of the customer terms (version 12, in force from 3 December 2026) and are accepted at registration."

**Places (1):** Terms, the closing sentence of the terms (src/content/legal.json).

---

## Pattern 3: change notes (4 places)

Each new version has a short note at the top saying what changed. Each note below is the complete new text. Only the contact details changed, and the notes say so.

**Terms v12 (replaces the v11 note):**

ما الذي تغيّر في الإصدار 12 (3 ديسمبر 2026): بيانات التواصل فقط. صار عنوان الشكاوى والإشعارات هو نموذج التواصل على موقعنا الإلكتروني أو info@quotesdone.com، ولم يعد يُذكر أي رقم هاتف. ولم يتغيّر أي شيء آخر في هذه الشروط عن الإصدار 11 (19 أكتوبر 2026). ولا يُطلب من العملاء الحاليين قبول الإصدار 12 مرة أخرى: يبقى قبولهم للإصدار 11 **ساريًا**.

*Spelling correction pending:* the last word of this sentence is shown here with the corrected spelling. The repository still has the uncorrected form until the owner approves the fix.

**Meaning:** "What changed in version 12 (3 December 2026): contact details only. The complaints and notices address is now our website's contact form or info@quotesdone.com, and no phone number is listed. Nothing else in these terms changed from version 11 (19 October 2026). Existing customers are not asked to accept version 12 again: their acceptance of version 11 stands."

**Privacy 1.10:**

ما الذي تغيّر في الإصدار 1.10 (3 ديسمبر 2026): بيانات التواصل فقط (البندان 1 و11). أُزيلت أرقام الهاتف وواتساب، ويكون التواصل عبر نموذج التواصل على موقعنا الإلكتروني أو info@quotesdone.com. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.9 (3 نوفمبر 2026).

**Meaning:** "What changed in privacy 1.10 (3 December 2026): contact details only (sections 1 and 11). Phone and WhatsApp numbers are removed; contact is through the website's contact form or info@quotesdone.com. Nothing else in this policy changed from 1.9."

**Cookie policy 1.6:**

ما الذي تغيّر في الإصدار 1.6 (3 ديسمبر 2026): بيانات التواصل فقط (البند 6). أُزيلت أرقام الهاتف وواتساب، ويكون التواصل عبر نموذج التواصل على موقعنا الإلكتروني أو info@quotesdone.com. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.5 (2 نوفمبر 2026).

**Meaning:** "What changed in cookie policy 1.6 (3 December 2026): contact details only (section 6). Phone and WhatsApp numbers are removed; contact is through the contact form or info@quotesdone.com. Nothing else changed from 1.5."

**Supplier agreement v19:**

ما الذي تغيّر في الإصدار v19 (3 ديسمبر 2026): بيانات التواصل فقط. أُزيلت أرقام الهاتف وواتساب من سطر التواصل ومن بند الإشعارات، ويكون التواصل عبر نموذج التواصل على موقعنا الإلكتروني أو info@quotesdone.com. ولم يتغيّر أي بند أو رسم آخر عن الإصدار v18 (15 نوفمبر 2026)، فلا يُطلب من المورّد الذي قبل الإصدار v18 أن يقبله مرة أخرى.

**Meaning:** "What changed in supplier agreement v19 (3 December 2026): contact details only. Phone and WhatsApp numbers are removed from the contact line and the notices clause; contact is through the contact form or info@quotesdone.com. No other clause or fee changed from v18, so a supplier who accepted v18 is not asked to accept it again."

**Places (4):** Terms (block 2), Privacy (block 8), Cookie policy (block 15), Supplier agreement (block 22), in src/content/legal.json and in the SQL scripts.

*Note: the refund policy, acceptable-use policy and complaints policy have no Arabic change note in this version. Only their headers and contact sentences changed.*

---

## Pattern 4: "or on …" complaint address (4 places)

The management address in a sentence about objecting to automated decisions, or about complaints, becomes info@quotesdone.com.

**Before:** … أو على [management e-mail]، فيتولاه فريق دعم العملاء في QuotesDone …

**After:** … أو على info@quotesdone.com، فيتولاه فريق دعم العملاء في QuotesDone …

**Meaning:** "… or at info@quotesdone.com, handled by the QuotesDone customer support team …"

**Places (4):** Terms, section 3 (automated decisions); Privacy, section 10 (automated decisions); Refund policy, section 19 (decision objections); Supplier agreement, section 24 (automated decisions).

---

## Pattern 5: "send an e-mail to …" (4 places)

**Before:** … إرسال بريد إلكتروني إلى [management e-mail] …

**After:** … إرسال بريد إلكتروني إلى info@quotesdone.com …

**Meaning:** "… send an e-mail to info@quotesdone.com …"

**Places (4):**
- Privacy, section 12 (marketing opt-out by e-mail).
- Refund policy, section 20 (reporting a non-responding supplier).
- Complaints policy, section 29 (complaints by e-mail).
- Complaints policy, section 30 (escalation by e-mail).

---

## Pattern 6: "contact us on …" (2 places)

**Before:** … اتصل بنا على [management e-mail] …

**After:** … اتصل بنا على info@quotesdone.com …

**Meaning:** "… contact us at info@quotesdone.com …"

**Places (2):**
- Privacy, section 11 (exercising data rights).
- Cookie policy, section 16 (help with managing cookies).

---

## Pattern 7: the contact footer (3 places)

A short line listing the contact details.

**Before:** البريد الإلكتروني: [management e-mail] الهاتف: [phone] واتساب: [phone]

**After:** البريد الإلكتروني: info@quotesdone.com نموذج التواصل: على موقعنا

**Meaning:** "E-mail: info@quotesdone.com. Contact form: on our website."

**Places (3):** Privacy section 9 (the list of contact details, with semicolons between items), Privacy section 13, and Cookie policy section 17.

---

## Pattern 8: the supplier agreement footer (1 place)

**Before:** … · [management e-mail] · [phone] · واتساب [phone]

**After:** … · info@quotesdone.com · نموذج التواصل على موقعنا

**Meaning:** "… · info@quotesdone.com · contact form on our website."

**Places (1):** Supplier agreement, the closing identity line.

---

## Pattern 9: terms, questions sentence (1 place)

**Before:** يمكن إرسال الأسئلة حول هذه الشروط إلى info@quotesdone.com أو [management e-mail].

**After:** يمكن إرسال الأسئلة حول هذه الشروط إلى info@quotesdone.com أو عبر نموذج التواصل على موقعنا.

**Meaning:** "Questions about these terms can be sent to info@quotesdone.com or through the contact form on our website."

**Places (1):** Terms, section 5 (the operator paragraph).

---

## Pattern 10: terms, complaints first contact (1 place)

**Before:** … يرجى الاتصال بـ QuotesDone أولًا على [management e-mail] أو من خلال المنصة.

**After:** … يرجى الاتصال بـ QuotesDone أولًا على info@quotesdone.com أو من خلال المنصة.

**Meaning:** "… please contact QuotesDone first at info@quotesdone.com or through the platform."

**Places (1):** Terms, section 4 (complaints).

---

## Pattern 11: supplier notices address (1 place)

**Before:** … وتُرسل الإشعارات إلى QuotesDone على العنوان [management e-mail].

**After:** … وتُرسل الإشعارات إلى QuotesDone على العنوان info@quotesdone.com.

**Meaning:** "Notices to QuotesDone are sent to the address info@quotesdone.com."

**Places (1):** Supplier agreement, section 23 (notices). The rest of this clause is unchanged.

---

## Pattern 12: acceptable use, reporting (1 place)

**Before:** … يرجى الإبلاغ عنه لنا على [management e-mail] أو من خلال خاصية الإبلاغ في المنصة.

**After:** … يرجى الإبلاغ عنه لنا على info@quotesdone.com أو من خلال خاصية الإبلاغ في المنصة.

**Meaning:** "… please report it to us at info@quotesdone.com or through the report feature on the platform."

**Places (1):** Acceptable-use policy, section 27.

---

## Pattern 13: portal and server wording (5 places)

These lines are shown to suppliers in the supplier portal and in server messages.

**a) Supplier portal, contact-line note (Agreement.tsx, line 109).** Before: the note gave the phone number and the WhatsApp number. After:

يذكر سطر التواصل (البند 35) الآن info@quotesdone.com ونموذج التواصل على موقعنا. لا تغيير في أي بند أو رسم أو مبلغ.

*Meaning:* "The contact line (clause 35) now gives info@quotesdone.com and our contact form. No clause, fee or amount changes."

**b) Supplier portal, change summary (Agreement.tsx, line 120).** New line; there was no earlier wording. After:

أصبح سطر التواصل وبند الإشعارات يذكران info@quotesdone.com ونموذج التواصل على موقعنا، وأُزيلت أرقام الهاتف وواتساب. لا تغيير في أي بند أو رسم أو مبلغ، فلا يُطلب منكم القبول مرة أخرى.

*Meaning:* "The contact line and the notices clause now give info@quotesdone.com and our contact form, and the phone and WhatsApp numbers are removed. No clause, fee or amount changes, so you are not asked to accept again."

**c) Supplier sign-up page (Login.tsx, line 29).** Before: "… أو مراسلتنا على [management e-mail]." After:

… أو مراسلتنا على info@quotesdone.com.

*Meaning:* "… or write to us at info@quotesdone.com."

**d) Company already registered (serverCopy.ts, line 636).** Before: "… أو مراسلتنا على [management e-mail]." After:

… إن كانت شركتكم فيُرجى تسجيل الدخول بالبريد الإلكتروني المستخدم في تسجيلها، أو مراسلتنا على info@quotesdone.com.

*Meaning:* "… If it is yours, please sign in with the e-mail address used to register it, or write to us at info@quotesdone.com."

**e) Registration failed (serverCopy.ts, line 641).** Before: "… أو مراسلتنا على [management e-mail]." After:

تعذّر تسجيل شركتكم. يُرجى المحاولة مرة أخرى، أو مراسلتنا على info@quotesdone.com.

*Meaning:* "We could not register your company. Please try again, or write to us at info@quotesdone.com."

**Places (5):** Agreement.tsx lines 109 and 120; Login.tsx line 29; serverCopy.ts lines 636 and 641.

---

## Pattern 14: chat assistant fallback lines (2 places, already approved)

**Already approved by the owner (ledger #141).** These are the replies the chat assistant gives when it cannot answer.

**a) Rate-limit reply (site_assistant/index.ts, line 85).** Before, the contact part was the phone number, the WhatsApp hours and the management address. After:

أو حاول مجددًا بعد قليل، أو تواصل معنا مباشرة:
info@quotesdone.com، أو نموذج التواصل على موقعنا: quotesdone.com/contact

*Meaning:* "Or try again shortly, or contact us directly: info@quotesdone.com, or the contact form on our website."

**b) Busy reply (site_assistant/visitor_scope.ts, line 57).** Before, the contact part listed the phone, the WhatsApp hours and the management address. After:

للتواصل معنا:
info@quotesdone.com، أو نموذج التواصل على موقعنا: quotesdone.com/contact

*Meaning:* "To contact us: info@quotesdone.com, or the contact form on our website."

**Places (2):** site_assistant/index.ts line 85 and site_assistant/visitor_scope.ts line 57.

---

## The count

Distinct Arabic sentences whose wording changed: **35**.
- 28 from the legal texts (the 30 changed blocks, where the three contact footers in Pattern 7 are one sentence and so count once).
- 5 from the supplier portal and server wording (Pattern 13).
- 2 chat fallback lines (Pattern 14), already approved by the owner.

**So 33 sentences need the owner's reading, and 2 are already approved.** The seven version headers in Pattern 1 differ only in version and date, and each is counted as its own sentence.

---

## Arabic that was not changed (no reading needed)

These lines are flagged by the Arabic check, but their Arabic wording is the same as the last published version. They were moved into the SQL scripts, or are code around the text.

- **supabase/functions/_shared/supplier_agreement.ts, line 6.** The English constant. Its only Arabic is the licensed trade name, which is unchanged. The line is flagged because the English text in it changed.
- **Legal SQL script, lines 89 to 104 (16 lines), 106 to 110 (5 lines), 112 to 118 (7 lines), 120 (1 line), 121 (1 line).** Each is a clause of the supplier agreement, moved into the SQL script with its wording unchanged. Line 121 holds the closing tag.

Not yet classified in this list: legal SQL script lines 53, 54 and 88. These are the wrapper lines that carry the whole customer and supplier documents. Line 53 contains the Terms v12 change note in Pattern 3, so it changes with that note. Line 54 is an assignment wrapper and needs checking before the owner relies on this list.
