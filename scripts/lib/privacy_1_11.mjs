// PRIVACY POLICY 1.11 (3 Dec 2026): THE AI PROCESSOR IS NAMED AS THE CODE USES IT, AND THE REVERSAL.
//
// Pre-launch audit, 3 Dec 2026. Section 6 named "OpenRouter and the model providers it routes to (such as Google and Anthropic)".
// Since 1 Dec 2026 (founder ledger 1745) every model call goes to api.anthropic.com from supabase/functions/ai_gateway
// (handle.ts, anthropic_direct.ts) and there is no second provider to fall back to, so section 6 names Anthropic only.
//
// 1.11 differs from 1.10 in exactly these pairs per language: the label, the change notice and the one service-provider line.
// Privacy is unsigned, so nothing is asked of anyone again (as for 1.10). Archived row: privacy-v1.10 (the SQL script).
// privacyAt110 undoes these pairs, so the older checks can still reconstruct 1.10, 1.9 and 1.8 from the current text.
// Used by: scripts/checks/the_founders_mobile_is_in_no_current_public_text_and_a_contact_only_version_asks_nobody_to_sign_again.test.mjs
//          scripts/checks/the_privacy_and_cookie_policies_name_what_the_code_does.test.mjs

// [text in 1.10, text in 1.11] per language, applied in order.
export const EDITS_1_11 = {
  en: [
    ['<div class="meta">QuotesDone Technologies · Version 1.10 · Last updated 3 December 2026</div>',
     '<div class="meta">QuotesDone Technologies · Version 1.11 · Last updated 3 December 2026</div>'],
    ['<div class="card"><p><strong>What changed in version 1.10 (3 December 2026):</strong> the contact details only (sections 1 and 11). The telephone and WhatsApp numbers are removed, and contact is through the contact form on our website or info@quotesdone.com. Nothing else in this policy has changed from version 1.9 (3 November 2026).</p></div>',
     '<div class="card"><p><strong>What changed in version 1.11 (3 December 2026):</strong> one line in the list of service providers (section 6). It now names Anthropic, whose language models our automated tools use, in place of OpenRouter and the model providers it routed to; we no longer use OpenRouter. Nothing else in this policy has changed from version 1.10 (3 December 2026).</p></div>'],
    ['<li>OpenRouter and the model providers it routes to (such as Google and Anthropic): the text of requests, documents, quotes and messages that our automated tools read.</li>',
     '<li>Anthropic (provider of the large language models our automated tools use): the text of requests, documents, quotes and messages that our automated tools read.</li>'],
  ],
  ar: [
    ['<div class="meta">QuotesDone Technologies · الإصدار 1.10 · آخر تحديث 3 ديسمبر 2026</div>',
     '<div class="meta">QuotesDone Technologies · الإصدار 1.11 · آخر تحديث 3 ديسمبر 2026</div>'],
    ['<div class="card"><p><strong>ما الذي تغيّر في الإصدار 1.10 (3 ديسمبر 2026):</strong> بيانات التواصل فقط (البندان 1 و11). أُزيلت أرقام الهاتف وواتساب، ويكون التواصل عبر نموذج التواصل على موقعنا الإلكتروني أو info@quotesdone.com. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.9 (3 نوفمبر 2026).</p></div>',
     '<div class="card"><p><strong>ما الذي تغيّر في الإصدار 1.11 (3 ديسمبر 2026):</strong> سطر واحد في قائمة مقدمي الخدمات (البند 6). صار يسمّي Anthropic، وهي مزوّد النماذج اللغوية الكبيرة التي تستخدمها أدواتنا الآلية، بدلًا من OpenRouter ومزوّدي النماذج الذين كان يوجّه إليهم، ولم نعد نستخدم OpenRouter. ولم يتغيّر أي شيء آخر في هذه السياسة عن الإصدار 1.10 (3 ديسمبر 2026).</p></div>'],
    ['<li>OpenRouter ومزوّدو النماذج الذين يوجّه إليهم (مثل Google وAnthropic): نصوص الطلبات والمستندات والعروض والرسائل التي تقرؤها أدواتنا الآلية.</li>',
     '<li>Anthropic (مزوّد النماذج اللغوية الكبيرة التي تستخدمها أدواتنا الآلية): نصوص الطلبات والمستندات والعروض والرسائل التي تقرؤها أدواتنا الآلية.</li>'],
  ],
};

const once = (t, from, to) => {
  const n = t.split(from).length - 1;
  if (n !== 1) throw new Error(`expected exactly one "${from.slice(0, 50)}", found ${n}`);
  return t.replace(from, () => to);
};
/** 1.10 -> 1.11: the 1.10 text with the 1.11 edits applied, in order. */
export const privacyAt111 = (html, lang) => EDITS_1_11[lang].reduce((t, [a, b]) => once(t, a, b), html);
/** 1.11 -> 1.10: the current text with the 1.11 edits undone, in reverse order. */
export const privacyAt110 = (html, lang) => [...EDITS_1_11[lang]].reverse().reduce((t, [a, b]) => once(t, b, a), html);
