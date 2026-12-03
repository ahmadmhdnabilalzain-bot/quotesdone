// Sealed brand tokens as data: the colour list the /brand page renders and the text/ground pairs
// whose WCAG contrast both the page and scripts/brand_contrast.mjs compute. The values mirror the
// CSS variables in src/app/globals.css — change a colour there and here together.

export type Swatch = { name: string; token: string; hex: string; role: string };
export const SWATCHES: { group: string; items: Swatch[] }[] = [
  { group: 'Ground', items: [
    { name: 'Navy deep', token: '--navy-deep', hex: '#0a0e13', role: 'Deepest ground, overlays' },
    { name: 'Navy', token: '--navy', hex: '#10151c', role: 'Page ground' },
    { name: 'Surface', token: '--surf', hex: '#171d26', role: 'Panels, cards' },
    { name: 'Navy hi', token: '--navy-hi', hex: '#1c232d', role: 'Raised plane, key-lit edge' },
    { name: 'Redact', token: '--redact', hex: '#262e3a', role: 'The seal: withheld identity, loading' },
  ] },
  { group: 'The one light', items: [
    { name: 'Teal deep', token: '--teal-deep', hex: '#c5ccd4', role: 'Gradient foot, pressed' },
    { name: 'Teal', token: '--teal', hex: '#f4f6f8', role: 'Primary action, key light' },
    { name: 'Teal light', token: '--teal-light', hex: '#ffffff', role: 'Links, active state, figures' },
  ] },
  { group: 'The reveal (only)', items: [
    { name: 'Gold deep', token: '--gold-deep', hex: '#aab2bc', role: 'Reveal gradient foot' },
    { name: 'Gold', token: '--gold', hex: '#dfe4ea', role: 'Unsealed identity, done' },
    { name: 'Gold light', token: '--gold-light', hex: '#f4f6f8', role: 'The unseal edge light' },
  ] },
  { group: 'Text', items: [
    { name: 'Paper', token: '--paper', hex: '#f4f6f8', role: 'Primary text' },
    { name: 'Muted', token: '--muted', hex: '#aab2bc', role: 'Secondary text' },
    { name: 'Faint', token: '--faint', hex: '#8791a0', role: 'Labels, metadata' },
  ] },
];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h: string) => {
  const [r, g, b] = hex(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG 2.x contrast ratio between two opaque hex colours. */
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** `fg` at `alpha` over `bg`, flattened to an opaque hex (for tinted badge grounds). */
export function blend(fg: string, bg: string, alpha: number) {
  const f = hex(fg), g = hex(bg);
  return '#' + f.map((v, i) => Math.round(v * alpha + g[i] * (1 - alpha)).toString(16).padStart(2, '0')).join('');
}

const NAVY = '#10151c', SURF = '#171d26', DEEP = '#0a0e13', POP = '#0C1C28';
/** min: 4.5 body text, 3 large text (>=24px or >=18.66px bold) and UI glyphs. */
export const PAIRS: { fg: string; bg: string; use: string; min: 4.5 | 3 }[] = [
  { fg: '#f4f6f8', bg: NAVY, use: 'paper on navy', min: 4.5 },
  { fg: '#f4f6f8', bg: SURF, use: 'paper on surface', min: 4.5 },
  { fg: '#aab2bc', bg: NAVY, use: 'muted on navy', min: 4.5 },
  { fg: '#aab2bc', bg: SURF, use: 'muted on surface', min: 4.5 },
  { fg: '#aab2bc', bg: '#212936', use: 'muted on raised surface', min: 4.5 },
  { fg: '#8791a0', bg: NAVY, use: 'faint on navy', min: 4.5 },
  { fg: '#8791a0', bg: SURF, use: 'faint on surface', min: 4.5 },
  { fg: '#8791a0', bg: DEEP, use: 'faint on navy deep', min: 4.5 },
  { fg: '#ffffff', bg: NAVY, use: 'teal light (links) on navy', min: 4.5 },
  { fg: '#ffffff', bg: SURF, use: 'teal light on surface', min: 4.5 },
  { fg: '#f4f6f8', bg: NAVY, use: 'teal on navy (UI, large)', min: 3 },
  { fg: '#10151c', bg: '#f4f6f8', use: 'on-teal text on primary button', min: 4.5 },
  { fg: '#10151c', bg: '#dfe4ea', use: 'reveal button text on gold', min: 4.5 },
  { fg: '#f4f6f8', bg: NAVY, use: 'gold light (revealed name) on navy', min: 4.5 },
  { fg: '#dfe4ea', bg: SURF, use: 'gold on surface', min: 4.5 },
  { fg: '#f4f6f8', bg: POP, use: 'paper on popover', min: 4.5 },
  { fg: '#aab2bc', bg: '#262e3a', use: 'muted on redact (sealed badge)', min: 4.5 },
  { fg: '#7DEBD9', bg: blend('#2BC4AE', SURF, 0.12), use: 'ok badge', min: 4.5 },
  { fg: '#F3D98E', bg: blend('#dfe4ea', SURF, 0.12), use: 'warn badge', min: 4.5 },
  { fg: '#9ACDF0', bg: blend('#5AA9DD', SURF, 0.12), use: 'info badge', min: 4.5 },
  { fg: '#F8A89C', bg: blend('#EE6E5E', SURF, 0.12), use: 'danger badge', min: 4.5 },
  { fg: '#10151c', bg: '#EE6E5E', use: 'destructive button text', min: 4.5 },
  // the light portal theme
  { fg: '#10151c', bg: '#F4F7F7', use: 'light: foreground on background', min: 4.5 },
  { fg: '#4A5E65', bg: '#FFFFFF', use: 'light: muted on card', min: 4.5 },
  { fg: '#FFFFFF', bg: '#0B7A6E', use: 'light: primary button text', min: 4.5 },
];
