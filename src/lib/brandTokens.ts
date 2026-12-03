// Sealed brand tokens as data: the colour list the /brand page renders and the text/ground pairs
// whose WCAG contrast both the page and scripts/brand_contrast.mjs compute. The values mirror the
// CSS variables in src/app/globals.css — change a colour there and here together.

export type Swatch = { name: string; token: string; hex: string; role: string };
export const SWATCHES: { group: string; items: Swatch[] }[] = [
  { group: 'The two brand colours', items: [
    { name: 'Paper', token: '--navy', hex: '#f4f6f8', role: 'Page ground' },
    { name: 'Ink', token: '--paper', hex: '#10151c', role: 'Text, primary action, the logo' },
  ] },
  { group: 'Surfaces on paper', items: [
    { name: 'Card', token: '--surf', hex: '#ffffff', role: 'Cards, panels, fields' },
    { name: 'Step', token: '--surf-hi', hex: '#eef1f4', role: 'Raised step, hover, selected row' },
    { name: 'Redact', token: '--redact', hex: '#d5dae0', role: 'The seal: withheld identity, loading' },
  ] },
  { group: 'Text on paper', items: [
    { name: 'Ink', token: '--paper', hex: '#10151c', role: 'Primary text' },
    { name: 'Muted', token: '--muted', hex: '#4a5563', role: 'Secondary text' },
    { name: 'Faint', token: '--faint', hex: '#5f6b7a', role: 'Labels, metadata' },
  ] },
  { group: 'Ink ground (product moments only)', items: [
    { name: 'Ink', token: '--navy', hex: '#10151c', role: 'The sample job, the closing ask' },
    { name: 'Ink surface', token: '--surf', hex: '#171d26', role: 'Panels on ink' },
    { name: 'Muted on ink', token: '--muted', hex: '#aab2bc', role: 'Secondary text on ink' },
  ] },
  { group: 'Status (status only)', items: [
    { name: 'Done', token: '--ok', hex: '#1f7048', role: 'Verified, unlocked, paid' },
    { name: 'Attention', token: '--warn', hex: '#8f5e11', role: 'Needs a decision, expiring' },
    { name: 'Notice', token: '--info', hex: '#1d63a3', role: 'Information' },
    { name: 'Problem', token: '--danger', hex: '#b73a2a', role: 'Error, expired, refused' },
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

const PAPER = '#f4f6f8', INK = '#10151c', CARD = '#ffffff', STEP = '#eef1f4', INKSURF = '#171d26';
/** min: 4.5 body text, 3 large text (>=24px or >=18.66px bold) and UI glyphs. */
export const PAIRS: { fg: string; bg: string; use: string; min: 4.5 | 3 }[] = [
  { fg: INK, bg: PAPER, use: 'ink on paper', min: 4.5 },
  { fg: INK, bg: CARD, use: 'ink on card', min: 4.5 },
  { fg: INK, bg: STEP, use: 'ink on step', min: 4.5 },
  { fg: '#4a5563', bg: PAPER, use: 'muted on paper', min: 4.5 },
  { fg: '#4a5563', bg: CARD, use: 'muted on card', min: 4.5 },
  { fg: '#4a5563', bg: STEP, use: 'muted on step', min: 4.5 },
  { fg: '#5f6b7a', bg: PAPER, use: 'faint on paper', min: 4.5 },
  { fg: '#5f6b7a', bg: CARD, use: 'faint on card', min: 4.5 },
  { fg: PAPER, bg: INK, use: 'paper text on the primary button (ink)', min: 4.5 },
  { fg: PAPER, bg: INK, use: 'paper on ink ground', min: 4.5 },
  { fg: PAPER, bg: INKSURF, use: 'paper on ink surface', min: 4.5 },
  { fg: '#aab2bc', bg: INK, use: 'muted on ink ground', min: 4.5 },
  { fg: '#aab2bc', bg: INKSURF, use: 'muted on ink surface', min: 4.5 },
  { fg: '#1f7048', bg: PAPER, use: 'done status text on paper', min: 4.5 },
  { fg: '#8f5e11', bg: PAPER, use: 'attention status text on paper', min: 4.5 },
  { fg: '#1d63a3', bg: PAPER, use: 'notice status text on paper', min: 4.5 },
  { fg: '#b73a2a', bg: PAPER, use: 'problem status text on paper', min: 4.5 },
  { fg: '#ffffff', bg: '#b73a2a', use: 'destructive button text', min: 4.5 },
];
