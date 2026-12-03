// No imports, so scripts/checks can load it directly (src/app/sitemap.xml/route.ts uses it).

/** The namespace of the sitemap's <xhtml:link> alternates (Google's "localized versions" sitemap format). */
export const XHTML_NS = 'http://www.w3.org/1999/xhtml';

/**
 * The alternates of a page that exists in English and Arabic: both languages and x-default (the English page), the same set
 * buildMeta (src/lib/seo.ts) declares in <head>. Every <url> of the pair carries all three, so each page names the other.
 */
export function alternateLinks(en: string, ar: string): string {
  const link = (hreflang: string, href: string) => `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`;
  return link('en', en) + link('ar', ar) + link('x-default', en);
}
