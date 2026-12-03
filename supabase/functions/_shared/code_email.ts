// THE ONE-TIME CODE EMAIL, in the person's registered language (14 Sep 2026, agent: customer_support).
// login_otp (sign-in) and kyc (email confirmation) each carried a near-identical copy of this; one
// builder now serves both, and code_email.test.ts proves the Arabic version carries no English.
import { BRAND, wordmarkHtml } from './brand.ts';

const COPY = {
  signin: {
    en: { subject: 'Your QuotesDone sign-in code', title: 'Your sign-in code', lead: 'Enter this code to sign in to QuotesDone. It expires in 10 minutes.', ignore: "If you didn't request this, you can ignore this email.", foot: 'QuotesDone Technologies · Dubai, UAE' },
    ar: { subject: 'رمز تسجيل الدخول إلى QuotesDone', title: 'رمز تسجيل الدخول', lead: 'يُرجى إدخال هذا الرمز لتسجيل الدخول إلى QuotesDone، علمًا بأن صلاحيته تنتهي خلال 10 دقائق.', ignore: 'إن لم تطلبوا هذا الرمز، يُرجى تجاهل هذه الرسالة.', foot: 'QuotesDone · دبي، الإمارات العربية المتحدة' },
  },
  confirm: {
    en: { subject: 'Confirm your QuotesDone email', title: 'Confirm your email', lead: 'Enter this code to confirm your email on QuotesDone. It expires in 10 minutes.', ignore: '', foot: '' },
    ar: { subject: 'تأكيد بريدكم الإلكتروني لدى QuotesDone', title: 'تأكيد البريد الإلكتروني', lead: 'يُرجى إدخال هذا الرمز لتأكيد بريدكم الإلكتروني لدى QuotesDone، علمًا بأن صلاحيته تنتهي خلال 10 دقائق.', ignore: '', foot: '' },
  },
} as const;

// 15 Nov 2026 (customer_support, founder ledger 1699: "whatever GlockApps found that we can fix, consider it
// seriously"): the message also carries a plain-text part. An HTML-only message is a spam signal on its own
// (SpamAssassin MIME_HTML_ONLY; Microsoft's filter weighs a missing text part), and GlockApps placed our mail
// at Microsoft 0/21 inbox on 10 Nov. The text part says the same as the HTML, with no link and no image.
export function codeEmail(purpose: 'signin' | 'confirm', code: string, ar: boolean): { subject: string; html: string; text: string } {
  const c = COPY[purpose][ar ? 'ar' : 'en'];
  // 3 Dec 2026 (owner's order): ink on paper only, the logo is the word QuotesDone as text (no image to block or host), and the
  // font stack names Montserrat then a system sans. The code sits in an ink-bordered box; Arial leads its own stack because
  // Segoe UI renders Arabic digits unevenly in Outlook. Greys are tints of ink.
  const FONT = BRAND.fontStack, INK = BRAND.ink, PAPER = BRAND.paper, MUTED = '#5A616A';
  const html = `<div dir="${ar ? 'rtl' : 'ltr'}" lang="${ar ? 'ar' : 'en'}" style="font-family:${FONT};max-width:480px;margin:0 auto;color:${INK};background:${PAPER}">`
    + `<div style="text-align:center;padding:18px 0">${wordmarkHtml({ color: INK, size: 24 })}</div>`
    + `<div style="border:1px solid #CDD1D6;border-radius:14px;padding:26px;text-align:center">`
    + `<h1 style="font-size:19px;color:${INK};margin:0 0 8px">${c.title}</h1>`
    + `<p style="font-size:14px;color:${MUTED};margin:0 0 16px">${c.lead}</p>`
    + `<div dir="ltr" style="font-family:Arial,Tahoma,Helvetica,sans-serif;font-size:34px;font-weight:800;letter-spacing:8px;color:${INK};background:${PAPER};border:2px solid ${INK};border-radius:12px;padding:14px 0">${code}</div>`
    + (c.ignore ? `<p style="font-size:12px;color:${MUTED};margin-top:16px">${c.ignore}</p>` : '')
    + `</div>`
    + (c.foot ? `<p style="text-align:center;font-size:11px;color:${MUTED};margin-top:14px">${c.foot}</p>` : '')
    + `</div>`;
  const text = [c.title, '', c.lead, '', code, ...(c.ignore ? ['', c.ignore] : []), ...(c.foot ? ['', c.foot] : [])].join('\n');
  return { subject: c.subject, html, text };
}
