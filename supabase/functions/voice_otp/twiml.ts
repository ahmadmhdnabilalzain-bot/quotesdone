// What a caller hears, and in which domain. Separated from index.ts so it can be tested without
// starting a server (importing a module that calls Deno.serve binds a port in the test run).
//
// WHICH DOMAIN. Always quotesdone.ae. Owner decision, 3 Dec 2026: quotesdone.ae is the ONE web
// address, so the spoken name no longer depends on where the caller is (before, a UAE caller was told
// .ae and everyone else .com, by Twilio's FromCountry). It is the same name the printed documents
// carry (_shared/doc_template.ts) and the one every link in mail and WhatsApp now uses.
import { CANONICAL_ORIGIN } from '../_shared/site_origins.ts';

const host = (origin: string) => origin.replace(/^https?:\/\//, '');

const sayEn = (web: string) =>
  'Thank you for calling QuotesDone. We answer in writing, so nobody picks up on this line. '
  + 'Send a WhatsApp message to this same number and we will reply. '
  + `Or use the contact page on ${web}; every message there is answered.`;
const sayAr = (web: string) =>
  'شكرًا لاتصالكم بـ QuotesDone. نردّ كتابيًا، لذلك لا يجيب أحد على هذا الخط. '
  + 'أرسلوا رسالة واتساب إلى هذا الرقم نفسه وسنرد عليكم. '
  + `أو استخدموا صفحة التواصل في موقعنا ${web}، وكل رسالة تصلنا هناك يُرَد عليها.`;

// & < > would break the TwiML; the sentences are ours, but a domain is interpolated, so it is escaped.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Polly.Hala is Twilio's Gulf Arabic neural voice; ar-AE is the locale the founder's market speaks.
export function twiml(): string {
  // Escaped once, by esc() on the whole sentence below. Escaping the domain here as well was a
  // double-escape: harmless on a hostname with no &<> in it, and wrong the day one has.
  const web = host(CANONICAL_ORIGIN);
  return '<?xml version="1.0" encoding="UTF-8"?>'
    + '<Response>'
    + `<Say language="en-US" loop="2">${esc(sayEn(web))}</Say>`
    + `<Say language="ar-AE" voice="Polly.Hala" loop="2">${esc(sayAr(web))}</Say>`
    + '<Hangup/>'
    + '</Response>';
}
