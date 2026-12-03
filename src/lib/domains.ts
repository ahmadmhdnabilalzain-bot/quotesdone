// The site's domains and the one redirect rule. One home for both, so the middleware and its test
// read the same list. No imports on purpose: scripts/checks/uae_domain.test.ts runs this file under
// Deno. The edge functions' copy of the constants is supabase/functions/_shared/site_origins.ts;
// scripts/checks/the_two_origin_files_agree.test.mjs fails if the two differ.
//
// OWNER, 3 Dec 2026: https://quotesdone.ae is the ONE main (canonical) address. quotesdone.com,
// www.quotesdone.com and www.quotesdone.ae redirect to it permanently, for every visitor. This
// replaces the 14 Sep 2026 rule (UAE visitors on .com sent to .ae, everyone else left on .com), which
// was made for the TDRA approval and left .com the address search engines indexed.
// Mail addresses (@quotesdone.com, @hello.quotesdone.com) are NOT web addresses and do not change.

/** The one main site. Search engines are pointed here (see SITE in seo.ts); mail and WhatsApp links use it. */
export const CANONICAL_ORIGIN = 'https://quotesdone.ae';

/** The earlier main site. It still answers, but only to send visitors to CANONICAL_ORIGIN. */
export const LEGACY_ORIGIN = 'https://quotesdone.com';

/** Every origin that serves the site. Keep in step with supabase/functions/_shared/site_origins.ts. */
export const SITE_ORIGINS = [
  'https://quotesdone.ae',
  'https://www.quotesdone.ae',
  'https://quotesdone.com',
  'https://www.quotesdone.com',
] as const;

/** The three hosts that exist only to send the visitor to CANONICAL_ORIGIN. */
const REDIRECTED_HOSTS = new Set(['quotesdone.com', 'www.quotesdone.com', 'www.quotesdone.ae']);

// Paths that are machinery, not pages, on a redirected host:
//   /api, /_next, /_vercel   the app's own endpoints and build assets
//   /u                       unsubscribe and open-tracking links already sent in mail (kept on .com for good)
//   /m                       brand and PDF assets that mail and documents already sent point at
//   a file extension         files in public/, robots.txt, sitemap.xml, favicon.ico
//   opengraph/twitter-image  the social cards
// Every one of these is also outside the middleware matcher in src/middleware.ts; this list is the
// second lock, so a matcher edit cannot start redirecting a link someone already holds.
const NEVER_REDIRECT = /^\/(api|_next|_vercel|u|m)(\/|$)|\.[a-z0-9]+$|\/(opengraph|twitter)-image(\/|$)/i;

export type CanonicalRequest = {
  host: string | null;
  method: string;
  pathname: string;
  search: string;
};

/**
 * Where a request must be sent so the visitor lands on CANONICAL_ORIGIN, or null to serve it as it is.
 * Same path and query; the #fragment never reaches a server and a browser keeps it across the 308.
 * Never for a request that is not a GET or HEAD (a POST body would be dropped), never for the
 * machinery paths above, never on CANONICAL_ORIGIN's own host, a preview host or localhost.
 */
export function canonicalRedirectTarget(r: CanonicalRequest): string | null {
  const host = (r.host || '').toLowerCase().split(':')[0];
  if (!REDIRECTED_HOSTS.has(host)) return null;
  const method = (r.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return null;
  if (NEVER_REDIRECT.test(r.pathname)) return null;
  return CANONICAL_ORIGIN + r.pathname + (r.search || '');
}
