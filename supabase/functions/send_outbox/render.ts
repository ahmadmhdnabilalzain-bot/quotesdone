// The HTML frame every customer/supplier/internal email is rendered into. Moved out of index.ts on
// 21 Sep 2026 (customer_support) so the frame can be rendered and tested without starting the
// server: render.test.ts renders the real supplier invitation and asserts the unsubscribe link,
// the clickable portal link and the Arabic frame are all present.
import { BRAND, wordmarkHtml } from '../_shared/brand.ts';
import { UNSUBSCRIBE_MAILBOX } from '../_shared/unsubscribe_mailbox.ts';
export function esc(s: string) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
// BRAND (3 Dec 2026, owner's order): ink #10151C on paper #F4F6F8, nothing else. The retired navy/teal/gold frame is gone.
// Links are ink and underlined (colour alone must not carry a link). The greys below are tints of ink for hairlines
// and secondary text, not brand colours. Web fonts rarely load in mail, so the stack is Montserrat then a system sans.
const INK_C = BRAND.ink, PAPER_C = BRAND.paper, TINT_MUTED = '#5A616A', TINT_RULE = '#CDD1D6';
const DARK_LINK = INK_C, DARK_INK = INK_C;
const FONT = BRAND.fontStack;
// Outlook's Word engine drops white-space:pre-wrap, so a body relying on it arrived in Outlook as ONE
// paragraph (seen 24 Sep 2026 in the Junk-foldered supplier invitation). Line breaks are explicit.
export function brLines(s: string) { return s.split(String.fromCharCode(13)).join("").split(String.fromCharCode(10)).join("<br>"); }
export function linkify(s: string) { return s.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:' + DARK_LINK + ';text-decoration:underline">$1</a>'); }

// Turn a plain-text agent body into structured HTML: ALL-CAPS short lines -> headings, -/• lines -> bullets, URLs -> links.
export function renderBody(raw: string) {
  const lines = String(raw || '').split('\n'); let html = ''; let inList = false;
  const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };
  for (const line of lines) {
    const t = line.replace(/\s+$/, '');
    if (!t) { closeList(); html += '<div style="height:8px"></div>'; continue; }
    if (/^[=\-_]{3,}$/.test(t)) { continue; }
    if (/^\s*[-•*]\s+/.test(t)) { if (!inList) { html += '<ul style="margin:6px 0 6px 18px;padding:0">'; inList = true; } html += '<li style="margin:3px 0;font-size:15px;line-height:1.55;color:' + DARK_INK + '">' + linkify(esc(t.replace(/^\s*[-•*]\s+/, ''))) + '</li>'; continue; }
    closeList();
    if (t === t.toUpperCase() && /[A-Z]/.test(t) && t.length <= 64) { html += '<h3 style="margin:18px 0 6px;font-size:13px;font-weight:800;color:' + DARK_LINK + ';text-transform:uppercase;letter-spacing:.04em">' + esc(t) + '</h3>'; continue; }
    html += '<p style="margin:0 0 9px;font-size:15px;line-height:1.6;color:' + DARK_INK + '">' + linkify(esc(t)) + '</p>';
  }
  closeList();
  return html;
}
// THE PREHEADER (24 Sep 2026, marketing, ledger 993). The line an inbox shows beside the subject. With
// none, Gmail and Outlook fill it with the first words of the body ("Dear <company>,"), which says
// nothing. Hidden in the rendered mail and placed first inside <body>, where clients read it; the run
// of &zwnj;&nbsp; stops the client pulling body text in after it.
export function preheaderHtml(text: string): string {
  const t = String(text || '').trim();
  if (!t) return '';
  return `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F4F6F8;opacity:0">${esc(t)}${'&zwnj;&nbsp;'.repeat(40)}</div>`;
}
type FrameOpts = { body: string; logo: string; name: string; title: string; channelEmail: string; unsub: string; wrapper?: string; internal?: boolean; subject?: string };
export function tmpl(opts: FrameOpts & { preheader?: string }) {
  const html = frame(opts);
  const pre = preheaderHtml(opts.preheader || '');
  return pre ? html.replace(/(<body[^>]*>)/i, `$1${pre}`) : html;
}
function frame(opts: FrameOpts) {
  const { body, logo, name, title, channelEmail, unsub, wrapper, internal, subject } = opts;
  // 3 Dec 2026: the logo is the word QuotesDone ('Quotes' bold, 'Done' light) set as text on paper, in ink. It is not an
  // image, so a client that blocks images on first open still shows the company's name, and there is no asset to host.
  const logoTag = logo ? wordmarkHtml({ color: INK_C, size: 24 }) : '';
  // The second way out names a mailbox that code reads (_shared/unsubscribe_mailbox.ts). Until 21 Sep 2026
  // it said "reply to this email", and replies went to a Microsoft 365 inbox nothing read.
  const unsubLine = unsub ? `<br><a href="${unsub}" style="color:${TINT_MUTED};text-decoration:underline">Unsubscribe</a> &middot; or email ${UNSUBSCRIBE_MAILBOX} to be removed.` : '';
  if (wrapper && wrapper.indexOf('{{BODY}}') >= 0) {
    return wrapper.split('{{LOGO}}').join(logoTag).split('{{BODY}}').join(brLines(linkify(esc(body)))).split('{{NAME}}').join(esc(name)).split('{{TITLE}}').join(esc(title)).split('{{REPLY}}').join(esc(channelEmail)).split('{{UNSUB}}').join(unsubLine);
  }
  // v19 (3 Dec 2026): paper ground, ink text, table-based (Outlook's Word engine ignores display:flex). The dark-mode block below
  // swaps the same two colours for clients that read it; clients that auto-invert do so from the inline paper and ink.
  const INK = INK_C, MUTED = TINT_MUTED, SURFACE = PAPER_C, GROUND = PAPER_C, RULE = TINT_RULE, DLINK = INK_C;
  const header = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="vertical-align:middle">${logoTag}</td>${internal ? `<td align="right" style="vertical-align:middle;font-family:${FONT};font-size:11px;font-weight:700;color:${MUTED};letter-spacing:.06em">INTERNAL</td>` : ''}</tr></table>`;
  const titleBlock = (internal && subject) ? `<h2 style="margin:18px 0 12px;font-size:19px;line-height:1.3;color:${INK};font-family:${FONT}">${esc(subject)}</h2>` : '';
  const content = internal ? renderBody(body) : `<div dir="auto" style="font-size:15px;line-height:1.65;white-space:pre-wrap;color:${INK};text-align:start;unicode-bidi:plaintext">${brLines(esc(body))}</div>`;
  const sig = `<div style="margin-top:26px;padding-top:18px;border-top:1px solid ${RULE};font-size:13px;color:${MUTED};line-height:1.6"><div style="font-weight:700;color:${INK}">${esc(name)}</div><div style="color:${INK}">${esc(title)}, QuotesDone</div><div style="margin-top:3px">${esc(channelEmail)} &middot; <a href="https://quotesdone.com" style="color:${DLINK};text-decoration:underline">quotesdone.com</a></div></div>`;
  const footer = internal
    ? `<div style="text-align:center;color:${MUTED};font-size:12px;margin-top:16px;line-height:1.55">QuotesDone OS &middot; internal operations report &middot; Dubai, UAE<br>You're receiving this because you're an administrator of QuotesDone.</div>`
    : `<div style="text-align:center;color:${MUTED};font-size:12px;margin-top:16px;line-height:1.55">QuotesDone &middot; Al Furjan, Dubai, UAE<br>You're receiving this because your business is publicly listed and may match clients sourcing on QuotesDone.${unsubLine}</div>`;
  // bgcolor AND inline background on every coloured cell: different clients read different ones,
  // and Outlook is unreliable about background-color on a div.
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><style>@media (prefers-color-scheme:dark){.qd-bg{background:#10151C !important}.qd-ink,.qd-ink *{color:#F4F6F8 !important}.qd-ink a{color:#F4F6F8 !important}}</style></head><body class="qd-bg" style="margin:0;padding:0;background:${GROUND};font-family:${FONT};color:${INK}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${GROUND}" class="qd-bg qd-ink" style="background:${GROUND};padding:28px 12px"><tr><td align="center"><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${SURFACE}" class="qd-bg" style="max-width:600px;width:100%;background:${SURFACE};border:1px solid ${RULE};border-radius:14px"><tr><td style="padding:30px">${header}${titleBlock}${content}${sig}</td></tr></table><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%"><tr><td>${footer}</td></tr></table></td></tr></table></body></html>`;
}
