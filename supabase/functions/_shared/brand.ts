// QuotesDone brand tokens for edge code (rewritten 3 Dec 2026, owner's order: the new brand everywhere a person sees).
//
// TWO colours only: ink #10151C and paper #F4F6F8 (ground paper, text ink). Status hues (green, amber, red) are
// for status and nowhere else, and are not brand colours. Typeface Montserrat; HTML pages and emails name a system
// sans after it because web fonts rarely load there. The logo is the WORD "QuotesDone" and nothing else:
// "Quotes" bold, "Done" light. No ring, no check mark, no Q monogram, no image.
// The retired palette (teal, gold, navy) is gone from this file; public.company_brand still holds its rows until the
// brand seed is re-issued (scripts/sql/the_company_knows_its_own_brand.sql), so do not read colours back from there.
export const BRAND = {
  ink: '#10151C', paper: '#F4F6F8',
  fontStack: "Montserrat,-apple-system,'Segoe UI',Roboto,Arial,Helvetica,sans-serif",
  // The wordmark weights: 'Quotes' bold, 'Done' light.
  weightBold: 700, weightLight: 300,
  tagline: 'UAE Sourcing Marketplace',
  fontDisplay: 'Montserrat',
  publicEmail: 'info@quotesdone.com',
} as const;

/**
 * The logo as table-safe inline-styled text. Colour defaults to ink; pass BRAND.paper on an ink ground. Font size is
 * the only free choice. The two words are one inline run so a mail client that strips <span> still reads "QuotesDone".
 */
export function wordmarkHtml(opts: { color?: string; size?: number } = {}): string {
  const c = opts.color ?? BRAND.ink, sz = opts.size ?? 24;
  return `<span style="font-family:${BRAND.fontStack};font-size:${sz}px;line-height:1.2;color:${c};letter-spacing:-.01em">`
    + `<span style="font-weight:${BRAND.weightBold}">Quotes</span><span style="font-weight:${BRAND.weightLight}">Done</span></span>`;
}

/** '#RRGGBB' -> [r, g, b] in 0..1, the form pdf-lib's rgb() takes. */
export function hex01(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
