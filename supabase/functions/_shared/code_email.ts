import { BRAND } from './brand.ts';
import { LEGACY_ORIGIN } from './site_origins.ts';

// THE ONE-TIME CODE EMAIL, in the person's registered language (14 Sep 2026, agent: customer_support).
// login_otp (sign-in) and kyc (email confirmation) each carried a near-identical copy of this; one
// builder now serves both, and code_email.test.ts proves the Arabic version carries no English.
// Our own domain, not the project's storage host (22 Sep 2026): a link whose host is a run of
// consonants scores URI_NOVOWEL in spam filters. quotesdone.com/m/brand serves the same bucket
// (send_outbox moves its template images the same way); this path answered 200 on 22 Sep.
// 3 Dec 2026 (ink and paper): the word-only logo. icon_192.png is an app tile, and at 44 px the word in it is
// unreadable, so the mail carries the trimmed on-light lockup at 26 px high. The path and the aspect come from
// _shared/brand.ts (BRAND.lockupLightTrimmed, BRAND.lockupTrimmedAspect), the same as lockupImg. The host stays
// quotesdone.com (the /m/brand proxy), not the storage host, for the reason above. This card is white, so the
// on-light artwork is the one that reads on it.
const LOGO_H = 26;
const LOGO = LEGACY_ORIGIN + '/m/brand/' + BRAND.lockupLightTrimmed;
const LOGO_W = Math.round(LOGO_H * BRAND.lockupTrimmedAspect);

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
  const html = `<div dir="${ar ? 'rtl' : 'ltr'}" lang="${ar ? 'ar' : 'en'}" style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:480px;margin:0 auto;color:#1f2937">`
    + `<div style="text-align:center;padding:18px 0"><img src="${LOGO}" width="${LOGO_W}" height="${LOGO_H}" alt="QuotesDone" style="display:inline-block;border:0;height:${LOGO_H}px;width:auto"></div>`
    + `<div style="background:#fff;border:1px solid #eef0f2;border-radius:14px;padding:26px;text-align:center">`
    + `<h1 style="font-size:19px;color:#111827;margin:0 0 8px">${c.title}</h1>`
    + `<p style="font-size:14px;color:#6b7280;margin:0 0 16px">${c.lead}</p>`
    // 22 Sep 2026 (DL-09): #0d9488 on #f0fdfa is the retired teal, in nothing else the company sends.
    // 3 Dec 2026: the code block is ink on paper (16.9:1, AA). The stack keeps Arial first (Segoe UI renders
    // Arabic digits and letters unevenly in Outlook) and names Montserrat only as the brand face, which a
    // mail client without it ignores.
    + `<div dir="ltr" style="font-family:Arial,Tahoma,Helvetica,sans-serif;font-size:34px;font-weight:800;letter-spacing:8px;color:#10151C;background:#F4F6F8;border-radius:12px;padding:14px 0">${code}</div>`
    // 3 Dec 2026: #9aa1ab on white was 2.6:1; #6b7280 (4.8:1) is the grey this card already uses for its text.
    + (c.ignore ? `<p style="font-size:12px;color:#6b7280;margin-top:16px">${c.ignore}</p>` : '')
    + `</div>`
    + (c.foot ? `<p style="text-align:center;font-size:11px;color:#6b7280;margin-top:14px">${c.foot}</p>` : '')
    + `</div>`;
  const text = [c.title, '', c.lead, '', code, ...(c.ignore ? ['', c.ignore] : []), ...(c.foot ? ['', c.foot] : [])].join('\n');
  return { subject: c.subject, html, text };
}
