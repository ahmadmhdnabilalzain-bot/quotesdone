// The one-main-address rule (src/lib/domains.ts) and the edge functions' return-URL builder
// (supabase/functions/_shared/site_origins.ts). Pure functions; no network, no filesystem.
//
// OWNER, 3 Dec 2026: https://quotesdone.ae is the ONE canonical address; quotesdone.com,
// www.quotesdone.com and www.quotesdone.ae redirect to it for every visitor, bots included.
// (Until then the rule ran the other way: UAE visitors on .com were sent to .ae and everyone else
// stayed on .com; this file asserted that direction.)
import { canonicalRedirectTarget, CANONICAL_ORIGIN, SITE_ORIGINS, type CanonicalRequest } from '../../src/lib/domains.ts';
import { siteReturnBase } from '../../supabase/functions/_shared/site_origins.ts';

const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };

const base: CanonicalRequest = { host: 'quotesdone.com', method: 'GET', pathname: '/ar/services/x', search: '?a=1' };
const go = (o: Partial<CanonicalRequest>) => canonicalRedirectTarget({ ...base, ...o });

Deno.test('the canonical origin is quotesdone.ae', () => eq(CANONICAL_ORIGIN, 'https://quotesdone.ae'));

Deno.test('the three redirected hosts go to .ae with path and query, whoever the visitor is', () => {
  for (const host of ['quotesdone.com', 'www.quotesdone.com', 'www.quotesdone.ae']) {
    eq(go({ host }), 'https://quotesdone.ae/ar/services/x?a=1');
    eq(go({ host, pathname: '/', search: '' }), 'https://quotesdone.ae/');
    eq(go({ host, method: 'HEAD' }), 'https://quotesdone.ae/ar/services/x?a=1');
  }
  eq(go({ host: 'QuotesDone.com:443' }), 'https://quotesdone.ae/ar/services/x?a=1');
});

Deno.test('portal and supplier links keep their query: invitations, claims and sign-in links already sent', () => {
  const q = '?request=8d3f&quote=77aa&t=abc%20def';
  eq(go({ pathname: '/me', search: q }), 'https://quotesdone.ae/me' + q);
  eq(go({ pathname: '/ar/me', search: q }), 'https://quotesdone.ae/ar/me' + q);
  eq(go({ pathname: '/portal', search: '?claim=1' }), 'https://quotesdone.ae/portal?claim=1');
  eq(go({ pathname: '/claim', search: '?t=00000000-0000-0000-0000-000000000000' }), 'https://quotesdone.ae/claim?t=00000000-0000-0000-0000-000000000000');
});

Deno.test('the host the app is served on, previews and localhost: no redirect', () => {
  for (const host of ['quotesdone.ae', 'QUOTESDONE.AE:443', 'qd-git-x.vercel.app', 'quotesdone-next.vercel.app', 'localhost:3000', '', null]) eq(go({ host }), null);
});

Deno.test('machinery paths on every redirected host: no redirect', () => {
  const paths = ['/api/x', '/api', '/u/unsubscribe', '/u/o/abc', '/u', '/m/brand/logo.png', '/m/brand', '/m', '/_next/static/a.js', '/_vercel/insights/script.js',
    '/icon.png', '/favicon.ico', '/robots.txt', '/sitemap.xml', '/en/opengraph-image', '/ar/opengraph-image', '/en/twitter-image', '/brand/pwa-512.png'];
  for (const host of ['quotesdone.com', 'www.quotesdone.com', 'www.quotesdone.ae']) for (const pathname of paths) eq(go({ host, pathname }), null);
});

Deno.test('a path that only starts like a protected one is still a page', () => {
  for (const pathname of ['/universal', '/media', '/apiary', '/mentors', '/ar/u/x', '/ar/m/x']) eq(go({ pathname, search: '' }), 'https://quotesdone.ae' + pathname);
});

Deno.test('a dotted last segment is a page unless it is a real static-file extension (versioned legal pages)', () => {
  for (const pathname of ['/privacy/v1.6', '/cookie-policy/v1.5', '/ar/privacy/v1.10', '/services/x.y']) eq(go({ pathname, search: '' }), 'https://quotesdone.ae' + pathname);
});

Deno.test('static files on every redirected host: no redirect', () => {
  for (const host of ['quotesdone.com', 'www.quotesdone.com', 'www.quotesdone.ae'])
    for (const pathname of ['/robots.txt', '/sitemap.xml', '/favicon.ico', '/llms.txt', '/brand/pwa-512.png', '/brand/founder.jpg', '/manifest.webmanifest', '/fonts/montserrat-latin.woff2', '/ocr/worker.min.js', '/ocr/lang/eng.traineddata.gz', '/docs/a.pdf']) eq(go({ host, pathname }), null);
});

Deno.test('a POST, PUT or DELETE is never redirected (the body would be dropped)', () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'post']) eq(go({ method }), null);
});

Deno.test('no redirect loop: following the answer once always ends on a host that answers null', () => {
  const hosts = ['quotesdone.ae', 'www.quotesdone.ae', 'quotesdone.com', 'www.quotesdone.com'];
  const paths = ['/', '/en', '/ar', '/me', '/ar/me', '/portal', '/ar/portal', '/supplier', '/terms', '/ar/terms/v9', '/services/solar', '/blog/x',
    '/claim', '/admin', '/api/x', '/u/unsubscribe', '/m/brand/a.png', '/robots.txt', '/sitemap.xml', '/_next/a.js', '/zz-nope'];
  const searches = ['', '?a=1', '?request=1&quote=2'];
  const methods = ['GET', 'HEAD', 'POST'];
  let rows = 0;
  for (const host of hosts) for (const pathname of paths) for (const search of searches) for (const method of methods) {
    rows++;
    const to = canonicalRedirectTarget({ host, method, pathname, search });
    if (to === null) continue;
    const u = new URL(to);
    eq(u.origin, CANONICAL_ORIGIN);
    eq(u.pathname + u.search, pathname + search);
    eq(canonicalRedirectTarget({ host: u.host, method, pathname: u.pathname, search: u.search }), null); // the hop's own answer: serve
    eq(host === 'quotesdone.ae', false); // the canonical host never produces a redirect
  }
  eq(rows, hosts.length * paths.length * searches.length * methods.length);
});

Deno.test('SITE_ORIGINS keeps all four hosts, canonical first', () => {
  eq(SITE_ORIGINS.join(' '), 'https://quotesdone.ae https://www.quotesdone.ae https://quotesdone.com https://www.quotesdone.com');
});

const req = (origin?: string) => new Request('https://x.supabase.co/functions/v1/f', { headers: origin ? { origin } : {} });
Deno.test('return base: allowed return_url kept, path included', () => {
  eq(siteReturnBase(req(), 'https://quotesdone.ae/ar/me/'), 'https://quotesdone.ae/ar/me');
  eq(siteReturnBase(req(), 'https://www.quotesdone.com'), 'https://www.quotesdone.com');
  eq(siteReturnBase(req(), 'https://quotesdone-next-8iestfg14-quotes-done.vercel.app/me'), 'https://quotesdone-next-8iestfg14-quotes-done.vercel.app/me');
  eq(siteReturnBase(req(), 'https://quotesdone-next.vercel.app/me'), 'https://quotesdone-next.vercel.app/me');
});
Deno.test('return base: a foreign vercel.app host is refused (L1)', () => {
  for (const u of ['https://evil.vercel.app/me', 'https://qd-git-x.vercel.app/me', 'https://quotesdone-next.evil.vercel.app/me',
    'https://quotesdone-next-8iestfg14-evil-quotes-done.vercel.app/me', 'https://x-quotesdone-next-8iestfg14-quotes-done.vercel.app/me',
    'https://quotesdone-next-git-main-quotes-done.vercel.app/me', 'https://quotesdone-next-8iestfg14-quotes-done.vercel.app.evil.example/me',
    'http://quotesdone-next.vercel.app/me']) eq(siteReturnBase(req(), u), 'https://quotesdone.ae');
});
Deno.test('return base: production origins stay allowed', () => {
  for (const o of ['https://quotesdone.com', 'https://www.quotesdone.com', 'https://quotesdone.ae', 'https://www.quotesdone.ae']) eq(siteReturnBase(req(), o + '/me'), o + '/me');
});
Deno.test('return base: foreign or non-https return_url falls to Origin, then .ae', () => {
  eq(siteReturnBase(req('https://quotesdone.ae'), 'https://evil.example/me'), 'https://quotesdone.ae');
  eq(siteReturnBase(req('https://evil.example'), 'http://quotesdone.com'), 'https://quotesdone.ae');
  eq(siteReturnBase(req(), 'https://quotesdone.ae.evil.example'), 'https://quotesdone.ae');
  eq(siteReturnBase(req()), 'https://quotesdone.ae');
});
