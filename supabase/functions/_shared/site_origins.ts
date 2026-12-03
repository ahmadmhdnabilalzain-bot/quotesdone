// The origins that serve the website, and the one way an edge function builds a URL that sends a
// browser back to it. Keep in step with src/lib/domains.ts (the Next app's copy of the same list);
// scripts/checks/the_two_origin_files_agree.test.mjs fails if the two differ.
//
// OWNER, 3 Dec 2026: https://quotesdone.ae is the ONE main address. quotesdone.com and both www hosts
// redirect to it (src/middleware.ts). Every web link an edge function shows or sends to a person is
// built from CANONICAL_ORIGIN. Mail ADDRESSES (on the company mail domain and its hello. subdomain) are not web
// addresses and do not change.
//
// Two kinds of link stay on the old host on purpose, because a link already sent must keep working
// for ever and the proxies behind them are served there (src/lib/domains.ts NEVER_REDIRECT):
//   /u/*  unsubscribe and open tracking   (public.setting unsubscribe_public_base)
//   /m/*  brand and PDF assets            (public.setting email_asset_public_base)
//
// CORS: since 6 Oct 2026 the endpoints that return personal data answer only these origins (siteCors
// below); everything else still answers '*'. All four hosts stay in the list, so none is ever refused.

/** The one main site. */
export const CANONICAL_ORIGIN = 'https://quotesdone.ae';

/** The earlier main site: still answers, only to redirect. Used where a link must stay on it (/u, /m). */
export const LEGACY_ORIGIN = 'https://quotesdone.com';

export const SITE_ORIGINS: readonly string[] = [
  'https://quotesdone.ae',
  'https://www.quotesdone.ae',
  'https://quotesdone.com',
  'https://www.quotesdone.com',
];

/**
 * The portal deep link a document prints: /me?request=<id>&quote=<id> (/ar/me for Arabic), on the
 * canonical origin. Ids only — never a supplier name. Same format as src/lib/portalLink.ts.
 */
export function portalLink(lang: string, requestId?: string, quoteId?: string): string {
  const base = CANONICAL_ORIGIN + (lang === 'ar' ? '/ar/me' : '/me');
  if (!requestId) return base;
  const qs = new URLSearchParams({ request: String(requestId) });
  if (quoteId) qs.set('quote', String(quoteId));
  return base + '?' + qs.toString();
}

const SITE_HOSTS = new Set(SITE_ORIGINS.map((o) => new URL(o).hostname));

/**
 * This project's OWN Vercel hosts, and nothing else on vercel.app (L1, pre-launch security pass, 9 Nov 2026).
 * The old rule accepted any *.vercel.app host, and anyone can deploy one, so a Stripe success_url could
 * send a paying customer, with {CHECKOUT_SESSION_ID} in the query, to an attacker's site. Project
 * `quotesdone-next` in team `quotes-done` (docs/reports/.../vercel_snapshot_2026-10-12.json) serves:
 *   quotesdone-next.vercel.app                        the project's production alias
 *   quotesdone-next-<9 hex/alnum>-quotes-done.vercel.app   one deployment (a preview)
 * The deployment hash is exactly 9 characters, so a host cannot be padded through the project or team
 * part. Branch hosts (quotesdone-next-git-<branch>-quotes-done) are NOT accepted: a branch name is free
 * text, so a foreign team ending in -quotes-done could imitate one. Previews are not where a customer
 * pays; the site origins above are.
 */
const PROJECT_VERCEL_HOST = /^quotesdone-next(\.vercel\.app|-[a-z0-9]{9}-quotes-done\.vercel\.app)$/;

/** An https URL on one of the site hosts, or on this project's own Vercel hosts. Anything else is refused. */
function allowed(raw: unknown): URL | null {
  try {
    const u = new URL(String(raw));
    if (u.protocol !== 'https:') return null;
    const h = u.hostname.toLowerCase();
    return SITE_HOSTS.has(h) || PROJECT_VERCEL_HOST.test(h) ? u : null;
  } catch { return null; }
}

/**
 * The base a browser should be returned to (origin + path, no trailing slash).
 *
 * 1. the body's return_url, when it is on an allowed host (keeps the /ar or /me path it carries);
 * 2. else the request's Origin header, when it is one of the site origins;
 * 3. else the canonical site.
 *
 * Step 1's host check is the open-redirect guard: a crafted return_url cannot send a paying
 * customer, with the Checkout Session id in the query string, to another domain.
 */
export function siteReturnBase(req: Request, returnUrl?: unknown): string {
  const u = returnUrl ? allowed(returnUrl) : null;
  if (u) return (u.origin + u.pathname).replace(/\/+$/, '');
  const origin = req.headers.get('origin') || '';
  if (SITE_ORIGINS.includes(origin)) return origin;
  return CANONICAL_ORIGIN;
}

// CORS FOR ENDPOINTS THAT RETURN PERSONAL DATA (pre-launch security pass, 6 Oct 2026, L6).
// Measured: 44 edge functions answered Access-Control-Allow-Origin '*'. They take a Bearer token,
// not a cookie, so '*' did not hand a session to another site, but it let any page that held a token
// (an injected script, a phishing copy of the portal) read the answer cross-origin. A browser is only
// allowed to read these answers from the four site origins and a localhost dev server; a request with
// no Origin header (curl, a server, a webhook) is untouched because CORS never applies to it.
// Vercel preview hosts are deliberately NOT allowed: a preview is not where a customer signs in.
const DEV_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
export function corsOriginAllowed(origin: string | null): boolean {
  return !!origin && (SITE_ORIGINS.includes(origin) || DEV_ORIGIN.test(origin));
}
/**
 * Wraps a handler so its Access-Control-Allow-Origin names the caller's origin when that origin is a
 * site origin, and is ABSENT otherwise (the browser then refuses to hand the body to the page). The
 * handler keeps building its own CORS headers; this rewrites the one header after it answers, so a
 * function cannot forget it on one branch.
 */
export function siteCors(handler: (req: Request) => Response | Promise<Response>): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    const res = await handler(req);
    const origin = req.headers.get('origin');
    const headers = new Headers(res.headers);
    if (corsOriginAllowed(origin)) headers.set('Access-Control-Allow-Origin', origin!);
    else headers.delete('Access-Control-Allow-Origin');
    const vary = headers.get('Vary');
    if (!vary || !/\borigin\b/i.test(vary)) headers.set('Vary', vary ? vary + ', Origin' : 'Origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  };
}
