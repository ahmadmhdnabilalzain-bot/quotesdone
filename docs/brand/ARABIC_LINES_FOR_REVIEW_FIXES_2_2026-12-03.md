# Arabic lines added or changed by the pre-launch fixes, batch 2 (3 December 2026)

Branch `claude/launch-fixes-2`. Nobody has read these lines yet and nothing here records a review: `scripts/checks/arabic_reviewed_strings.json` and `scripts/checks/nothing_a_supplier_reads_can_be_arabic.gated.json` are untouched. Arabic is Modern Standard; buttons and labels are verbal nouns; Latin names and numbers are isolated; where the repo already had a matching phrase it was reused (`نموذج التواصل`, `سياسة الخصوصية`, `يُرجى مراسلتنا على info@quotesdone.com`, `وضع علامة`, `أوافق على`).

The check `every_arabic_message_is_written_not_translated.test.mjs` ("every customer- or supplier-facing Arabic line has been reviewed") is red on this branch for **16 lines**, all in section A below. The supplier check `nothing_a_supplier_reads_can_be_arabic.test.mjs` is green (166 pass, 0 fail). Sections B to E are Arabic that the check does not see (HTML inside `marketing.json` and `legal.json`) but that a reader should still read.

## A. Lines the check flags (16)

| # | File:line | Arabic as it ships | English meaning | New or copied |
|---|---|---|---|---|
| 1 | `messages/ar.json:149` (`footer.accessibility`) | `إمكانية الوصول` | "Accessibility" (footer link) | New |
| 2 | `messages/ar.json:173` (`langSwitchLabel`) | `English: تبديل لغة الموقع إلى الإنجليزية` | "English: switch the site's language to English": the visible word is now inside the label (WCAG 2.5.3) | Changed (was the same text without the bracket) |
| 3 | `supabase/functions/contact_submit/index.ts:40` (`error_ar`) | `يُرجى وضع علامة في خانة الموافقة على استخدام بياناتك، ثم أعد الإرسال.` | "Please tick the box agreeing to the use of your details, then send again." (shown when the consent box was not ticked) | New |
| 4 to 16 | `scripts/sql/a_null_customer_no_longer_skips_the_ownership_check_on_cancel_and_edit.sql` lines 46, 55, 90, 93, 94, 200, 201, 202, 203, 268, 270, 271, 272 | The customer-facing Arabic of `fn_cancel_inquiry` and `fn_edit_inquiry` | Request cancelled / request updated messages and e-mail text | **Copied unchanged** from the latest published bodies (`a_closed_request_is_not_cancelled_...sql`, `a_change_to_a_sent_request_is_a_revision_...sql`). The script re-creates both routines with one new line (a NULL customer now raises), so the check sees the existing Arabic as new lines of a new file. No wording changed. |

## B. Contact page (`src/content/marketing.json`, `contact.ar.html`)

| Arabic as it ships | English meaning |
|---|---|
| `أوافق على استخدام QuotesDone لهذه البيانات للرد على رسالتي، كما هو موضح في <a href="/ar/privacy/">سياسة الخصوصية</a>.` (label of the required consent box) | "I agree to QuotesDone using these details to answer my message, as described in the Privacy Policy." |
| `تقنية JavaScript معطّلة في متصفحك، ولذلك لا يمكن لهذا النموذج إرسال رسالتك. يُرجى تفعيلها، أو مراسلتنا على info@quotesdone.com.` (`<noscript>` line) | "JavaScript is off in your browser, so this form cannot send your message. Please turn it on, or write to us at info@quotesdone.com." |

## C. `/ar/accessibility` (`src/content/marketing.json`, `accessibility.ar`)

Title (57 characters): `بيان إمكانية الوصول — الهدف والإبلاغ عن عائق | QuotesDone` = "Accessibility statement: the aim and reporting a barrier".

| Section | Arabic as it ships | English meaning |
|---|---|---|
| Heading, crumb | `بيان إمكانية الوصول` / `الرئيسية · إمكانية الوصول` | "Accessibility statement" / "Home · Accessibility" |
| Lead | `نريد أن يتمكّن الجميع من استخدام QuotesDone، ومنهم مستخدمو قارئ الشاشة ولوحة المفاتيح والمكبّر. هذا ما نسعى إليه، وهذه طريقة إبلاغنا حين نقصّر.` | "We want everyone to be able to use QuotesDone, including people who use a screen reader, a keyboard or a magnifier. This is where we stand, and how to tell us when we fall short." |
| 1. هدفنا | `نسعى إلى أن يلبّي الموقع والبوابات التي يُسجَّل الدخول إليها إرشادات إمكانية الوصول إلى محتوى الويب WCAG 2.2 عند المستوى AA، بالعربية والإنجليزية.` | "We aim for the website and the signed-in portals to meet the Web Content Accessibility Guidelines WCAG 2.2 at level AA, in Arabic and English." |
| | `لا ندّعي أن QuotesDone مطابق لهذه الإرشادات، ولا يحمل أي شهادة في إمكانية الوصول. وقد لا تحقق بعض الصفحات أو الميزات هذا الهدف بعد.` | "We do not claim that QuotesDone conforms to these guidelines, and it holds no accessibility certification. Some pages or features may not meet the aim yet." |
| 2. أجزاء قد تقصّر عن الهدف | `المستندات التي تصدرها المنصة بصيغة PDF، مثل عروض الأسعار والفواتير` / `الصفحات التي يديرها مزوّد الدفع لدينا، ولا نتحكّم بها` / `الملفات التي يرفعها الموردون، مثل الصور والرخص` | "Documents the platform issues as PDF, such as quotations and invoices" / "Pages run by our payment provider, which we do not control" / "Files that suppliers upload, such as photos and licences" |
| 3. الإبلاغ عن عائق | `إذا كان شيء في QuotesDone صعب الاستخدام أو متعذّرًا، فأخبرنا عبر <a href="/ar/contact/">نموذج التواصل</a> أو راسلنا على info@quotesdone.com. اذكر الصفحة، وما كنت تحاول فعله، والمتصفح أو الجهاز أو التقنية المساعدة التي تستخدمها.` | "If something on QuotesDone is hard or impossible to use, tell us through the contact form or write to info@quotesdone.com. Say which page, what you were trying to do, and the browser, device or assistive technology you use." |
| | `سنردّ عليك لنبيّن ما يمكننا فعله. وإذا تعذّر عليك استخدام مستند، فأخبرنا، وسنحاول أن نوفّر لك محتواه بصيغة تستطيع استخدامها.` | "We will reply to say what we can do. If you cannot use a document, tell us, and we will try to give you its content in a form you can use." |
| 4. هذا البيان | `آخر تحديث 3 ديسمبر 2026.` | "Last updated 3 December 2026." |

## D. Privacy Policy 1.11 (`src/content/legal.json`, `privacy.ar`)

| Where | Arabic as it ships | English meaning |
|---|---|---|
| Version line | `الإصدار 1.11 · آخر تحديث 3 ديسمبر 2026` | "Version 1.11 · Last updated 3 December 2026" |
| Change card | `ما الذي تغيّر في الإصدار 1.11 (3 ديسمبر 2026): سطر واحد في قائمة مقدمي الخدمات (البند 6). صار يسمّي Anthropic، وهي مزوّد النماذج اللغوية الكبيرة التي تستخدمها أدواتنا الآلية، بدلًا من OpenRouter ومزوّدي النماذج الذين كان يوجّه إليهم، ولم نعد نستخدم OpenRouter. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.10 (3 ديسمبر 2026).` | "What changed in version 1.11: one line in the list of service providers (section 6). It now names Anthropic, the provider of the large language models our automated tools use, instead of OpenRouter and the model providers it routed to; we no longer use OpenRouter. Nothing else changed from 1.10." |
| Provider line (section 6) | `Anthropic (مزوّد النماذج اللغوية الكبيرة التي تستخدمها أدواتنا الآلية): نصوص الطلبات والمستندات والعروض والرسائل التي تقرؤها أدواتنا الآلية.` | "Anthropic (provider of the large language models our automated tools use): the text of requests, documents, quotations and messages our automated tools read." |

## E. Cookie Policy 1.7 (`src/content/legal.json`, `cookie-policy.ar`)

| Where | Arabic as it ships | English meaning |
|---|---|---|
| Version line | `الإصدار 1.7 · آخر تحديث 3 ديسمبر 2026` | "Version 1.7 · Last updated 3 December 2026" |
| Change card | `ما الذي تغيّر في الإصدار 1.7 (3 ديسمبر 2026): بند واحد في القائمة الواردة في البند 2. صار يذكر ملف تعريف ارتباط اللغة (NEXT_LOCALE)، وهو ملف تعيّنه المنصة أصلًا. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.6 (3 ديسمبر 2026).` | "What changed in version 1.7: one item in the list in section 2. It now mentions the language cookie (NEXT_LOCALE), which the platform already sets. Nothing else changed from 1.6." |
| New list item | `ملف تعريف ارتباط اللغة (ملف أساسي باسم NEXT_LOCALE): يتذكّر اللغة التي اخترتها، العربية أو الإنجليزية، لتُفتح الصفحات بها. يُعيَّن عند تبديل اللغة أو عند تسجيل الدخول أو عند فتح صفحة بلغة غير لغة متصفحك. ولا يحمل إلا هذا الاختيار، دون أي معرّف ولا أي معلومة عنك، ويبقى طوال جلسة المتصفح، أو سنة كاملة إذا عُيّن عند تسجيل الدخول.` | "Language cookie (an essential cookie called NEXT_LOCALE): remembers the language you chose, Arabic or English, so pages open in it. It is set when you switch language, when you sign in, or when you open a page in a language other than your browser's. It holds only that choice, with no identifier and nothing about you, and lasts for the browser session, or a full year if set at sign-in." |

## F. Points for the reader

- "Essential" is the repo's judgement for a cookie that remembers the language (the brief said "strictly necessary / functional"); a legal reader may prefer another label.
- The `<noscript>` and consent lines address the visitor in the singular, as the existing contact-page Arabic does.
- The 13 SQL lines of section A (rows 4 to 16) carry no wording change; they need a reader only because the check works by line and file.
