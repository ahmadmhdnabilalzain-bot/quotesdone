// COOKIE POLICY 1.7 (3 Dec 2026): THE LANGUAGE COOKIE IS LISTED, AND THE REVERSAL.
//
// Pre-launch audit, 3 Dec 2026. The platform sets a NEXT_LOCALE cookie that the policy did not list. Read from the code:
//   - next-intl (src/i18n/routing.ts, localeCookie left at its default; node_modules/next-intl .../routing/config.js and
//     middleware/syncCookie.js): name NEXT_LOCALE, SameSite=Lax, no max-age, so it lasts for the browser session. It is set by the
//     language switch (src/components/LangSwitch.tsx) and when a page is opened in a language other than the browser's.
//   - src/lib/documentLocale.ts adoptLocale(): at sign-in the account's registered language is written to the same cookie with
//     max-age=31536000 (one year), path=/, SameSite=Lax, so /me and /portal open in that language (src/middleware.ts reads it).
//   It holds only 'en' or 'ar'. It is listed as an essential cookie: it only carries the language the person asked for.
//
// 1.7 differs from 1.6 in exactly these pairs per language: the label, the change notice and one added list item.
// Cookie Policy is unsigned, so nothing is asked of anyone again. Archived row: cookie-policy-v1.6 (the SQL script).
// cookieAt16 undoes these pairs, so the older checks can still reconstruct 1.6, 1.5 and 1.4 from the current text.
// Used by: scripts/checks/the_founders_mobile_is_in_no_current_public_text_and_a_contact_only_version_asks_nobody_to_sign_again.test.mjs
//          scripts/checks/the_privacy_and_cookie_policies_name_what_the_code_does.test.mjs

const FIRST_TOUCH_EN = '<li>First-visit link tags (local storage, not a cookie; key qd-first-touch)';
const FIRST_TOUCH_AR = '<li>وسوم رابط الزيارة الأولى (في التخزين المحلي، وليست ملف تعريف ارتباط؛ المفتاح qd-first-touch)';
const LANG_EN = '<li>Language cookie (an essential cookie named NEXT_LOCALE): remembers the language you chose, English or Arabic, so that pages open in it. It is set when you switch language, when you sign in, or when you open a page in a language other than your browser&#x27;s. It holds only that choice, no identifier and nothing about you, and lasts for the browser session or, when it is set at sign-in, for one year.</li>';
const LANG_AR = '<li>ملف تعريف ارتباط اللغة (ملف أساسي باسم NEXT_LOCALE): يتذكّر اللغة التي اخترتها، العربية أو الإنجليزية، لتُفتح الصفحات بها. يُعيَّن عند تبديل اللغة أو عند تسجيل الدخول أو عند فتح صفحة بلغة غير لغة متصفحك. ولا يحمل إلا هذا الاختيار، دون أي معرّف ولا أي معلومة عنك، ويبقى طوال جلسة المتصفح، أو سنة كاملة إذا عُيّن عند تسجيل الدخول.</li>';

// [text in 1.6, text in 1.7] per language, applied in order.
export const EDITS_1_7 = {
  en: [
    ['<div class="meta">QuotesDone Technologies · Version 1.6 · Last updated 3 December 2026</div>',
     '<div class="meta">QuotesDone Technologies · Version 1.7 · Last updated 3 December 2026</div>'],
    ['<div class="card"><p><strong>What changed in version 1.6 (3 December 2026):</strong> the contact details only (section 6). The telephone and WhatsApp numbers are removed, and contact is through the contact form on our website or info@quotesdone.com. Nothing else in this policy has changed from version 1.5 (2 November 2026).</p></div>',
     '<div class="card"><p><strong>What changed in version 1.7 (3 December 2026):</strong> one list item in section 2. It now lists the language cookie (NEXT_LOCALE), which the platform already set. Nothing else in this policy has changed from version 1.6 (3 December 2026).</p></div>'],
    [FIRST_TOUCH_EN, LANG_EN + FIRST_TOUCH_EN],
  ],
  ar: [
    ['<div class="meta">QuotesDone Technologies · الإصدار 1.6 · آخر تحديث 3 ديسمبر 2026</div>',
     '<div class="meta">QuotesDone Technologies · الإصدار 1.7 · آخر تحديث 3 ديسمبر 2026</div>'],
    ['<div class="card"><p><strong>ما الذي تغيّر في الإصدار 1.6 (3 ديسمبر 2026):</strong> بيانات التواصل فقط (البند 6). أُزيلت أرقام الهاتف وواتساب، ويكون التواصل عبر نموذج التواصل على موقعنا الإلكتروني أو info@quotesdone.com. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.5 (2 نوفمبر 2026).</p></div>',
     '<div class="card"><p><strong>ما الذي تغيّر في الإصدار 1.7 (3 ديسمبر 2026):</strong> بند واحد في القائمة الواردة في البند 2. صار يذكر ملف تعريف ارتباط اللغة (NEXT_LOCALE)، وهو ملف تعيّنه المنصة أصلًا. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.6 (3 ديسمبر 2026).</p></div>'],
    [FIRST_TOUCH_AR, LANG_AR + FIRST_TOUCH_AR],
  ],
};

const once = (t, from, to) => {
  const n = t.split(from).length - 1;
  if (n !== 1) throw new Error(`expected exactly one "${from.slice(0, 50)}", found ${n}`);
  return t.replace(from, () => to);
};
/** 1.6 -> 1.7: the 1.6 text with the 1.7 edits applied, in order. */
export const cookieAt17 = (html, lang) => EDITS_1_7[lang].reduce((t, [a, b]) => once(t, a, b), html);
/** 1.7 -> 1.6: the current text with the 1.7 edits undone, in reverse order. */
export const cookieAt16 = (html, lang) => [...EDITS_1_7[lang]].reverse().reduce((t, [a, b]) => once(t, b, a), html);
